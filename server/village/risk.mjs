// Which steps are worth a question before they happen. Claude Code's own permission rules still apply on top.
// A command is taken apart the way a shell would do it, so words inside a message are not mistaken for commands.
import os from 'node:os';
import path from 'node:path';

export const WRITERS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
export const RISKS = ['delete', 'online', 'install', 'outside', 'unclear'];
export const fileOf = (input = {}) => input.file_path || input.notebook_path || input.path || '';

export function inside(root, file) {
  const rel = path.relative(path.resolve(root), path.resolve(root, file));
  return rel === '' || (!/^\.\.([\\/]|$)/.test(rel) && !path.isAbsolute(rel));
}

// ---------- reading a command ----------
/** Splits a command into its parts: [{ words, into, piped, code }]. `inner` collects commands inside $( ) and backticks. */
function parse(text, inner = []) {
  const parts = []; let words = []; let into = []; let word = null; let target = false; let piped = false; let waiting = []; let last = null; let i = 0;
  const flush = () => { if (word === null) return; if (target === 'here') waiting.push(word); else if (target) into.push(word); else words.push(word); target = false; word = null; };
  const end = (pipe) => { flush(); target = false; if (words.length || into.length) { last = { words, into, piped, code: '' }; parts.push(last); } words = []; into = []; piped = pipe; };
  const until = (from) => { // the end of $( ... ), with brackets inside it
    let depth = 1; let quote = '';
    for (let k = from; k < text.length; k += 1) { const c = text[k]; if (c === '\\') k += 1; else if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '(') depth += 1; else if (c === ')' && (depth -= 1) === 0) return k; }
    return text.length;
  };
  const inserted = () => { // $( ) or ` ` at this place
    if (text.startsWith('$((', i)) return false;
    if (text.startsWith('$(', i)) { const e = until(i + 2); inner.push(text.slice(i + 2, e)); word = `${word ?? ''}$()`; i = e; return true; }
    if (text[i] === '`') { let e = text.indexOf('`', i + 1); if (e < 0) e = text.length; inner.push(text.slice(i + 1, e)); word = `${word ?? ''}$()`; i = e; return true; }
    return false;
  };
  for (; i < text.length; i += 1) {
    const c = text[i];
    if (c === "'") { let e = text.indexOf("'", i + 1); if (e < 0) e = text.length; word = (word ?? '') + text.slice(i + 1, e); i = e; } else if (c === '"') {
      word ??= '';
      for (i += 1; i < text.length && text[i] !== '"'; i += 1) { if (text[i] === '\\' && /["\\$`\n]/.test(text[i + 1] || '')) { i += 1; if (text[i] !== '\n') word += text[i]; } else if (!inserted()) word += text[i]; }
    } else if (c === '\\') { i += 1; if (text[i] !== '\n') word = (word ?? '') + (text[i] ?? ''); } else if (inserted()) { /* read above */ } else if (c === '#' && word === null) { while (i + 1 < text.length && text[i + 1] !== '\n') i += 1; } else if (c === '\n') {
      end(false);
      for (const mark of waiting) { const lines = text.slice(i + 1).split('\n'); const n = lines.findIndex((l) => l.trim() === mark); const body = lines.slice(0, n < 0 ? lines.length : n); if (last) last.code += body.join('\n'); i += [...body, n < 0 ? '' : lines[n]].join('\n').length + (n < 0 ? 0 : 1); }
      waiting = [];
    } else if (/\s/.test(c)) flush(); else if (c === '<' && text[i + 1] === '<') {
      flush(); if (text[i + 2] === '<') { i += 2; target = false; } else { i += text[i + 2] === '-' ? 2 : 1; target = 'here'; }
    } else if (c === '<' && text[i + 1] === '(') { const e = until(i + 2); inner.push(text.slice(i + 2, e)); word = `${word ?? ''}$()`; i = e; } else if (c === '<') { flush(); i += text[i + 1] === '&' ? 1 : 0; words.push('<'); } else if (c === '>' || (c === '&' && text[i + 1] === '>')) {
      if (/^\d$/.test(word || '')) word = null; flush(); if (c === '&') i += 1; if (/[>|]/.test(text[i + 1] || '')) i += 1; if (text[i + 1] === '&') { i += 1; while (/[\d-]/.test(text[i + 1] || '')) i += 1; } else target = true;
    } else if (/[;&|()]/.test(c)) { const pipe = c === '|' && text[i + 1] !== '|'; if (text[i + 1] === c || (pipe && text[i + 1] === '&')) i += 1; end(pipe); } else word = (word ?? '') + c;
  }
  end(false); return parts;
}

// ---------- what the parts do ----------
const SHELLS = /^(ba|z|da|k|fi)?sh$/; const CODE = /^(python[\d.]*|py|node|nodejs|deno|bun|ruby|perl|php)$/;
const BEFORE = new Set(['sudo', 'doas', 'env', 'nohup', 'nice', 'time', 'command', 'builtin', 'exec', 'stdbuf', 'timeout', 'xargs', 'then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', '{']);
const TAKES = { sudo: /^-[ugpC]$/, env: /^-[uS]$/, nice: /^-n$/, timeout: /^-[ks]$/, xargs: /^-[IndPLsEa]$/, stdbuf: /^$/ };
const DELETES = /^(rm|rmdir|unlink|shred|trash|srm|del|erase|rd|ri|remove-item|clear-content)$/i;
const INSTALLERS = { npm: /^(i|install|add|ci|create|init|exec|x|update)$/, pnpm: /^(i|install|add|create|dlx|update)$/, yarn: /^(install|add|create|dlx|global)$/, bun: /^(i|install|add|create|x)$/, uv: /^(add|sync|pip|tool)$/, poetry: /^(add|install)$/, conda: /^(install|create)$/, cargo: /^(install|add)$/, go: /^(install|get)$/, gem: /^install$/, bundle: /^install$/, composer: /^(require|install)$/, deno: /^(install|add)$/, claude: /^(plugin|mcp)$/ };
const SYSTEM = /^(brew|apt|apt-get|dnf|yum|zypper|apk|choco|winget|scoop|snap|pip[\d.]*|pipx|port)$/;
const CLOUD = /^(vercel|netlify|firebase|flyctl|fly|heroku|wrangler|surge|railway|aws|gcloud|az|kubectl|terraform|supabase|ssh|scp|sftp|ftp|nc|ncat|telnet|sendmail|mail|twine)$/;
const DATABASE = /^(psql|mysql|mariadb|sqlite3?|mongo|mongosh|redis-cli)$/;
const MACHINE = /^(crontab|launchctl|systemctl|service|defaults|reg|setx|chsh|visudo|mkfs.*|fdisk|diskutil|shutdown|reboot)$/;
const NOWHERE = /^(\/dev\/(null|stdout|stderr|tty|fd\/\d+)|nul|-)$/i;
const words = (list) => list.filter((x) => !x.startsWith('-') && x !== '<');

function home(file) {
  const h = os.homedir().replace(/\\/g, '/'); const f = file.replace(/^~(?=$|\/)/, h).replace(/^\$(HOME|\{HOME\})(?=$|\/)/, h);
  return process.platform === 'win32' ? f.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:') : f;
}
const temporary = (file) => [os.tmpdir(), '/tmp', '/var/tmp', '/private/tmp'].some((t) => file !== path.resolve(t) && inside(t, file));

function look(text, at) {
  const inner = []; const parts = parse(text, inner); let fetched = false; let before = '';
  for (const p of parts) { before = one(p, at, before, fetched); if (/^(curl|wget)$/.test(before)) fetched = true; }
  for (const t of inner) look(t, { ...at, cwd: at.cwd });
}

/** One simple command. Returns its name, because `curl … | sh` depends on what came before. */
function one({ words: all, into, piped, code }, at, before, fetched) {
  const { found, writes } = at; let list = [...all];
  const to = (file, moved) => { // a file that will be written
    if (!file || NOWHERE.test(file)) return; const f = home(file);
    if (/\$|^%/.test(f) || (at.cwd === null && !path.isAbsolute(f))) { found.add('unclear'); return; }
    const full = path.resolve(at.cwd || at.root, f); if (inside(at.root, full)) writes.push(full); else if (moved || !temporary(full)) found.add('outside');
  };
  into.forEach((f) => to(f));
  for (;;) { // sudo, env A=b, xargs -n 1 …
    while (/^\w+=/.test(list[0] || '')) list.shift();
    const w = path.basename(list[0] || ''); if (!BEFORE.has(w)) break; list.shift();
    while (/^-/.test(list[0] || '')) { const f = list.shift(); if (TAKES[w]?.test(f)) list.shift(); } if (w === 'timeout') list.shift();
  }
  if (!list.length) return '';
  if (list[0].includes('$')) { found.add('unclear'); return ''; }
  const name = list[0].replace(/^.*[\\/]/, '').replace(/\.(exe|cmd|bat)$/i, ''); const args = list.slice(1); const plain = words(args); const sub = plain[0] || ''; const has = (r) => args.some((x) => r.test(x)); const after = (r) => { const i = args.findIndex((x) => r.test(x)); return i < 0 ? undefined : args[i + 1]; };

  if (DELETES.test(name)) found.add('delete');
  else if (name === 'cd' || name === 'pushd') { const f = home(sub || '~'); at.cwd = /\$/.test(f) || f === '-' ? null : path.resolve(at.cwd || at.root, f); } else if (name === 'eval') { const t = args.join(' '); if (t.includes('$')) found.add('unclear'); look(t, at); } else if (SHELLS.test(name)) {
    const c = args.findIndex((x) => /^-\w*c$/.test(x));
    if (c >= 0) { const t = args[c + 1] || ''; if (/^\s*"?\$/.test(t)) found.add('unclear'); look(t, at); } else if (code) look(code, at); else if (piped && !plain.length) found.add(/^(curl|wget)$/.test(before) ? 'install' : 'unclear'); else if (fetched) found.add('install'); else if (has(/\$\(\)/)) found.add('install');
  } else if (name === 'source' || name === '.') { if (fetched || has(/\$/)) found.add('unclear'); } else if (CODE.test(name)) {
    const m = args.indexOf('-m'); if (m >= 0) { one({ words: args.slice(m + 1), into: [], code: '' }, at, before, fetched); return name; }
    if (name === 'deno' || name === 'bun') { if (INSTALLERS[name].test(sub)) found.add('install'); if (sub === 'publish') found.add('online'); }
    const e = args.findIndex((x) => /^(-\w*[cerp]|--eval|--print|eval)$/.test(x)); const t = [e >= 0 ? args[e + 1] || '' : '', code].join('\n'); if (t.trim()) script(t, at); else if (piped && !plain.length) found.add('unclear');
  } else if (name === 'find' || name === 'fd') {
    if (has(/^-delete$/)) found.add('delete');
    args.forEach((x, i) => { if (/^-(exec|execdir|ok|okdir|x|X)$/.test(x)) { const rest = args.slice(i + 1); const stop = rest.findIndex((y) => y === ';' || y === '+'); one({ words: stop < 0 ? rest : rest.slice(0, stop), into: [], code: '' }, at, '', fetched); } });
  } else if (name === 'git') git(args, found, to); else if (name === 'gh') { if (!/^(auth|status|help|version|search)$/.test(sub)) found.add('online'); } else if (DATABASE.test(name)) {
    if (/\b(drop|truncate)\b|\bdelete\s+from\b|\b(flushall|flushdb|del)\b/i.test(`${args.join(' ')} ${code}`)) found.add('delete');
  } else if (MACHINE.test(name)) { if (!has(/^(-l|status|list|read|query)$/)) found.add('outside'); } else if (CLOUD.test(name)) found.add('online');
  else if (SYSTEM.test(name)) { if (/^(install|add|upgrade|reinstall|inject)$/.test(sub) || (name === 'pipx' && sub === 'run')) found.add('install'); if (/^(uninstall|remove|purge)$/.test(sub)) found.add('delete'); } else if (/^(npx|bunx|pnpx|uvx|pacman)$/.test(name)) found.add('install');
  else if (INSTALLERS[name]) {
    if (INSTALLERS[name].test(sub) || (name === 'yarn' && !sub)) found.add('install'); if (/^(publish|unpublish|deploy|login)$/.test(sub)) found.add('online');
    if (/^(uninstall|remove|rm|un)$/.test(sub)) found.add('delete');
  } else if (name === 'docker' || name === 'podman') { if (sub === 'push') found.add('online'); if (/^(rm|rmi|prune)$/.test(sub) || args.includes('prune') || has(/^(-v|--volumes)$/) && args.includes('down')) found.add('delete'); if (sub === 'pull') found.add('install'); } else if (name === 'curl' || name === 'wget') {
    const verb = after(/^(-X|--request|--method)$/) || args.map((x) => /^(?:-X|--request=|--method=)(\w+)$/.exec(x)?.[1]).find(Boolean) || 'GET';
    if (!/^(GET|HEAD|OPTIONS)$/i.test(verb) || has(/^(-d.*|--data.*|--json.*|-F.*|--form.*|-T.*|--upload-file.*|--post-.*|--body-.*)$/)) found.add('online');
    to(after(name === 'curl' ? /^(-\w*o|--output)$/ : /^(-O|--output-document)$/)); if (name === 'wget') to(after(/^(-P|--directory-prefix)$/));
  } else if (name === 'rsync') { if (has(/^--(delete|remove-source).*/)) found.add('delete'); if (plain.some((x) => /^[^/\\]+:/.test(x) && !/^[a-z]:[\\/]/i.test(x))) found.add('online'); else to(plain[plain.length - 1]); } else if (name === 'mv' || /^(move|move-item|ren|rename-item)$/i.test(name)) { const t = after(/^(-t|--target-directory)$/); if (t) to(t, true); else plain.forEach((f) => to(f, true)); } else if (/^(cp|install|ln|copy|copy-item|xcopy|robocopy)$/i.test(name)) { const t = after(/^(-t|--target-directory)$/); to(t || (plain.length > 1 ? plain[plain.length - 1] : '')); } else if (name === 'truncate') { found.add('delete'); } else if (/^(tee|touch|mkdir|out-file|set-content|add-content|new-item)$/i.test(name)) plain.forEach((f) => to(f)); else if (/^(chmod|chown|chgrp)$/.test(name)) plain.slice(1).forEach((f) => to(f)); else if (name === 'sed' || name === 'perl') { if (has(/^(-\w*i.*|--in-place.*)$/)) plain.slice(has(/^(-e|-f|--expression.*)$/) ? 0 : 1).filter((f) => !/^s([^\w\s]).*\1/.test(f)).forEach((f) => to(f)); } else if (name === 'dd') args.forEach((x) => { if (x.startsWith('of=')) to(x.slice(3)); }); else if (/^(tar|bsdtar)$/.test(name)) to(after(/^(-C|--directory)$/)); else if (name === 'unzip') to(after(/^-d$/)); else if (/^(invoke-expression|iex|start-process)$/i.test(name)) found.add('unclear');
  return name;
}

function git(args, found, to) {
  const list = [...args]; while (/^-/.test(list[0] || '')) { const f = list.shift(); if (/^(-C|-c|--git-dir|--work-tree)$/.test(f)) { const v = list.shift(); if (f === '-C') to(v); } }
  const [sub, ...rest] = list; const has = (r) => rest.some((x) => r.test(x));
  if (sub === 'push' || sub === 'send-email') found.add('online');
  if (sub === 'clean' || sub === 'restore' || sub === 'rm' || sub === 'filter-branch' || (sub === 'reset' && has(/^--(hard|merge|keep)$/)) || (sub === 'checkout' && has(/^(--|\.|-f|--force)$/)) || (sub === 'switch' && has(/^(-f|--force|--discard-changes)$/)) || (sub === 'branch' && has(/^(-D|-d|--delete)$/)) || (sub === 'stash' && has(/^(drop|clear)$/)) || (sub === 'worktree' && has(/^remove$/))) found.add('delete');
  if (sub === 'config' && has(/^--(global|system)$/)) found.add('outside');
}

/** Code written straight into a command, such as python -c "…". */
function script(code, { found, root }) {
  if (/\b(rmtree|unlink(Sync)?|rmdir(Sync)?|rmSync|removedirs|remove(Sync)?|FileUtils\.rm\w*)\s*\(|\bfs(\.promises)?\.rm\s*\(|\bos\.remove\b|\bFile\.delete\b|\brm\s+-/.test(code)) found.add('delete');
  if (/\brequests\.(post|put|patch|delete)\b|method\s*[:=]\s*['"](POST|PUT|PATCH|DELETE)|\burlopen\([^)]*data=|\bsmtplib\b|\bNet::HTTP\.post/i.test(code)) found.add('online');
  if (/\b(subprocess|child_process|os\.system|os\.popen|execSync|spawnSync|shell_exec|eval|exec)\b/.test(code)) found.add('unclear');
  if (/\b(write|writeFile(Sync)?|write_text|appendFile(Sync)?|copy\w*|move|rename(Sync)?|open|mkdir\w*|symlink\w*)\s*\(/.test(code)) for (const [, f] of code.matchAll(/['"`]((?:~|\/|[A-Za-z]:[\\/]|\.\.\/)[^'"`\n]*)['"`]/g)) { const full = path.resolve(root, home(f)); if (f.length > 1 && !inside(root, full) && !temporary(full) && !NOWHERE.test(f)) found.add('outside'); }
}

const POWERSHELL = { delete: /\b(Remove-Item|Clear-Content|ri|del|erase|rd|rmdir|rm)\b|\[IO\.File\]::Delete/i, online: /-Method\s+['"]?(Post|Put|Patch|Delete)\b|\bSend-MailMessage\b/i, install: /\bInstall-(Module|Package|Script)\b|\b(iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b.*\|\s*(iex|Invoke-Expression)\b/i, outside: /\$env:(USERPROFILE|APPDATA|LOCALAPPDATA|ProgramFiles)\b.*(Set-Content|Out-File|Copy-Item|Move-Item|New-Item|>)|(Set-Content|Out-File|Copy-Item|Move-Item|New-Item|>).*\$env:(USERPROFILE|APPDATA|LOCALAPPDATA|ProgramFiles)\b|\bSet-ExecutionPolicy\b|\bHK(CU|LM):/i, unclear: /\b(iex|Invoke-Expression|-EncodedCommand)\b/i };

/** A connected service such as Figma or Gmail: { service, risk } when the tool changes something there, or null. */
export function serviceOf(tool = '') {
  const m = /^mcp__(.+?)__(.+)$/.exec(tool); if (!m) return null; const service = m[1].replace(/^(plugin|claude_ai)_/i, '').split('_').filter((x, i, l) => l.indexOf(x) === i).join(' '); const parts = m[2].toLowerCase().split(/[_-]/);
  if (parts.some((x) => /^(delete|remove|trash|archive|cancel|clear|drop)$/.test(x))) return { service, risk: 'delete' };
  if (/^(get|list|read|search|find|fetch|query|whoami|view|describe|check|download|export|preview|screenshot|guide|help)/.test(parts[0])) return null;
  return parts.some((x) => /^(create|update|add|set|send|post|publish|upload|write|edit|insert|append|replace|move|copy|rename|share|reply|comment|merge|push|deploy|apply|use|execute|run|generate|save|import|schedule|submit|resolve|invite|duplicate)$/.test(x)) ? { service, risk: 'online' } : null;
}

/** Everything worth a question in this step, and the files in the project that it writes. */
export function studyStep(tool, input = {}, root = process.cwd(), cwd = root) {
  const found = new Set(); const writes = []; const there = serviceOf(tool); if (there) found.add(there.risk);
  if (WRITERS.has(tool)) { const f = fileOf(input); if (f) { if (inside(root, f)) writes.push(path.resolve(root, f)); else found.add('outside'); } } else if (tool === 'Bash' || tool === 'PowerShell') {
    const command = String(input.command || '');
    if (tool === 'PowerShell') for (const [k, r] of Object.entries(POWERSHELL)) if (r.test(command)) found.add(k);
    look(tool === 'PowerShell' ? command.replace(/\\/g, '/') : command, { root, cwd, found, writes });
  }
  return { risks: RISKS.filter((k) => found.has(k)), writes };
}
/** The most important risk, or null. */
export const riskOf = (tool, input, root, cwd) => studyStep(tool, input, root, cwd).risks[0] || null;
