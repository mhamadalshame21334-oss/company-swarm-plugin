#!/usr/bin/env node
// Claude Code runs this on its events. It keeps one small note per Claude: who it is and what it is doing.
// No model is involved, so it uses nothing from the plan. The one exception is a short hint to Claude when it repeats a command for nothing.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const HOME = process.env.PIXELS_HOME || path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'pixels');
const SHARED = process.env.PIXELS_SHARED || '/mnt/project-files'; // the folder that every thread of a Claude project shares
const CODE = /\.(m?[jt]sx?|cjs|py|gd|cs|java|kt|swift|go|rs|rb|php|c|cc|cpp|h|hpp|html?|css|scss|vue|svelte|sh|ps1|lua|dart|sql|tscn|shader|gdshader)$/i;
const LOOKING = /^\s*(cd|ls|dir|cat|type|head|tail|echo|pwd|grep|rg|find|wc|sed -n|git|gh|mkdir|cp|mv|rm|which|sleep|Get-\w+|Set-Location|Test-Path)\b/i;
const cut = (text, n = 90) => { const s = String(text ?? '').replace(/\s+/g, ' ').trim(); return [...s].length > n ? `${[...s].slice(0, n - 1).join('')}…` : s; };
const mark = (text) => crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 12);
const base = (file) => cut(String(file || '').split(/[\\/]/).pop(), 50);

// What a tool call means, in one kind and a few words. Commands themselves are never kept, because they can hold secrets.
export function meaning(tool, input = {}) {
  const t = String(tool); const short = t.replace(/^mcp__.*?__/, '');
  if (/^(Write|Edit|NotebookEdit)$/.test(t)) return ['write', base(input.file_path || input.notebook_path)];
  if (t === 'Read') return ['read', base(input.file_path)];
  if (/^(Bash|PowerShell)$/.test(t)) return ['run', cut(input.description, 70)];
  if (/^(Grep|Glob|ToolSearch)$/.test(t)) return ['search', ''];
  if (/^(WebSearch|WebFetch)$/.test(t)) { let host = ''; try { host = new URL(input.url).hostname; } catch { /* a search has no address */ } return ['web', host || cut(input.query, 60)]; }
  if (/^(Agent|Task)$/.test(t)) return ['helper', cut(input.description, 60)];
  if (t.startsWith('mcp__')) { const server = cut(t.split('__')[1].replace(/^plugin_/, '').replace(/_/g, ' '), 30); return [/chrome|browser|playwright/i.test(server) ? 'web' : /^(read|get|list|search|find)/.test(short) ? 'read' : 'talk', server === 'hearthbot' ? '' : server]; }
  return ['think', ''];
}
// The checklist of a project thread: a header, then lines that start with ✓ (done), ✱ (now) or ○ (next).
export function checklist(text) {
  const steps = []; for (const line of String(text || '').split('\n')) { const m = /^\s*([✓✔✱○])\s*(.+)$/u.exec(line); if (m) steps.push({ s: m[1] === '✱' ? 'now' : m[1] === '○' ? 'next' : 'done', t: cut(m[2], 110) }); }
  return steps.slice(0, 20);
}
function carried(file) { // how much this Claude reads again with every message: the last count in its own log
  try { const fd = fs.openSync(file, 'r'); const { size } = fs.fstatSync(fd); const n = Math.min(size, 400000); const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, size - n); fs.closeSync(fd);
    for (const line of b.toString('utf8').split('\n').reverse()) { if (!line.includes('"usage"')) continue; try { const j = JSON.parse(line); const u = !j.isSidechain && j.message?.usage; if (u) return (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0); } catch { /* half a line */ } } } catch { /* no log */ }
  return 0;
}

// Takes the note and one event, changes the note, and returns a hint for Claude or nothing.
export function apply(me, e, now) {
  const kind = e.hook_event_name; const tool = String(e.tool_name || ''); const input = e.tool_input || {}; const small = tool.replace(/^mcp__.*?__/, ''); const busy = () => { if (me.state !== 'working') { me.state = 'working'; me.since = now; } };
  me.seen = now; me.helpers ||= []; me.runs ||= {};
  if (e.agent_id && !/^Subagent/.test(kind)) { const h = me.helpers.find((x) => x.id === e.agent_id); if (h && kind === 'PreToolUse') { [h.act, h.what] = meaning(tool, input); h.seen = now; } if (kind !== 'PermissionRequest') return null; }
  if (kind === 'UserPromptSubmit') {
    const text = String(e.prompt || ''); const about = /<session-context[\s\S]*?<\/session-context/.exec(text)?.[0] || ''; const project = /Project: "([^"\n]+)" \(id: `(chan_\w+)`\)/.exec(about); const title = /Thread title: "([^\n]+)"/.exec(about)?.[1]; const thread = /<thread ts="(cmsg_\w+)"/.exec(text)?.[1];
    if (project) me.place = { id: project[2], name: cut(project[1], 60) };
    if (title) { me.title = cut(title); me.kind = 'thread'; if (thread) me.thread = thread; }
    if (!me.title && !text.startsWith('<')) me.title = cut(text.replace(/^\/\S+\s*/, '') || text, 60);
    busy(); me.act = 'think'; me.what = ''; me.lately = {}; if (!text.startsWith('<') || /from="human"/.test(text)) me.ask = null; return null;
  }
  if (kind === 'PreToolUse') {
    busy(); if (me.ask?.now) me.ask = null; [me.act, me.what] = meaning(tool, input);
    if (/^(Agent|Task)$/.test(tool)) me.called = [...(me.called || []), cut(input.description, 60)].slice(-10);
    if (tool === 'AskUserQuestion') me.ask = { t: cut(input.questions?.[0]?.question, 140), now: 1 };
    if (tool === 'TodoWrite') me.steps = (input.todos || []).slice(0, 20).map((x) => ({ s: x.status === 'completed' ? 'done' : x.status === 'in_progress' ? 'now' : 'next', t: cut(x.content, 110) }));
    if (tool === 'TaskCreate') me.steps = [...(me.steps || []), { s: 'next', t: cut(input.subject, 110) }].slice(-20);
    if (tool.startsWith('mcp__hearthbot__')) {
      if (small === 'update_progress_checklist') { me.steps = checklist(input.text); me.kind ||= 'thread'; }
      if (small === 'rename_thread') me.title = cut(input.title);
      if (small === 'request_decision') me.ask = { t: cut(input.question, 140) };
      if (small === 'post_message' && /^(needs_you|ready)$/.test(input.update_type)) me.ask = { t: cut(String(input.text).split('\n')[0].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#]/g, ''), 140) };
      if (small === 'set_thread_resolved') me.resolved = input.resolved === true;
    }
    return null;
  }
  if (kind === 'PostToolUse' && /^(Write|Edit|NotebookEdit)$/.test(tool)) { me.runs = {}; me.loop = 0; if (CODE.test(input.file_path || '')) me.unchecked = [...new Set([...(me.unchecked || []), base(input.file_path)])].slice(-20); return null; }
  if (/^PostToolUse/.test(kind) && /^(Bash|PowerShell)$/.test(tool)) {
    const failed = kind === 'PostToolUseFailure'; if (e.is_interrupt) return null; if (!LOOKING.test(input.command || '') || /&&|;|\n|\|/.test(input.command || '')) me.unchecked = [];
    const answer = failed ? e.error : `${e.tool_response?.stdout ?? ''}${e.tool_response?.stderr ?? ''}`; if (!failed && !String(answer).trim()) return null; // nothing came back, so there is nothing to compare
    const key = mark(input.command); const same = me.runs[key]?.[0] === mark(`${failed}${answer}`); const n = same ? me.runs[key][1] + 1 : 1; me.runs = Object.fromEntries([...Object.entries(me.runs).filter(([k]) => k !== key), [key, [mark(`${failed}${answer}`), n]]].slice(-12));
    me.loop = n >= 3 ? n : 0; if (n < 3 || n % 3) return null; me.hints = (me.hints || 0) + 1;
    return failed ? `This exact command has now failed ${n} times with the same message. Running it again will not help. Read the message, find the cause, and change something first. If you cannot, tell the user what blocks you.` : `This exact command has now given the same answer ${n} times and no file was edited in between. If you are waiting for something, do other work or end your turn. Otherwise use the answer you already have.`;
  }
  if (kind === 'PermissionRequest') { me.ask = { t: cut(input.description || tool.replace(/^mcp__/, '').replace(/_+/g, ' '), 140), now: 1 }; return null; }
  if (kind === 'SubagentStart') { me.helpers = [...me.helpers.filter((h) => h.id !== e.agent_id), { id: e.agent_id, name: me.called?.shift() || cut(e.agent_type, 40), at: now, seen: now }].slice(-12); return null; }
  if (kind === 'SubagentStop') { me.helpers = me.helpers.filter((h) => h.id !== e.agent_id); return null; }
  if (kind === 'Stop' || kind === 'StopFailure') { me.state = kind === 'Stop' ? 'resting' : 'stopped'; me.why = kind === 'Stop' ? '' : cut(e.error, 40); me.since = now; me.act = ''; me.what = ''; me.loop = 0; if (me.ask?.now) me.ask = null; me.carries = carried(e.transcript_path) || me.carries || 0; return null; }
  if (kind === 'SessionEnd') { me.state = 'resting'; me.act = ''; me.gone = now; me.helpers = []; } return null;
}

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
export function save(file, data) { fs.mkdirSync(path.dirname(file), { recursive: true }); const next = `${file}.${process.pid}.new`; fs.writeFileSync(next, JSON.stringify(data)); try { fs.renameSync(next, file); } catch { fs.copyFileSync(next, file); fs.rmSync(next, { force: true }); } }
const forPage = ({ runs, called, sent, sentAs, ...rest }) => rest;
export const inProject = () => process.env.CLAUDE_CODE_PROJECTS_SESSION === '1' && fs.existsSync(SHARED);

async function change(session, cwd, fn) {
  const id = (process.env.CLAUDE_CODE_REMOTE_SESSION_ID || session || 'unknown').replace(/[^\w-]/g, ''); const file = path.join(HOME, 'live', `${id}.json`); const lock = `${file}.lock`; const started = Date.now(); fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let i = 0; i < 60; i += 1) { try { fs.mkdirSync(lock); break; } catch { try { if (Date.now() - fs.statSync(lock).mtimeMs > 3000) fs.rmSync(lock, { recursive: true, force: true }); } catch { /* the other one just finished */ } await new Promise((r) => setTimeout(r, 15)); } }
  try {
    const me = readJson(file) || { v: 1, id, state: 'resting', since: started }; const cloud = inProject(); me.kind ||= cloud ? 'thread' : 'local'; me.place ||= cloud ? { id: 'project', name: '' } : { id: mark(cwd), name: base(cwd) };
    const hint = fn(me, started); const as = `${me.state}${me.ask?.t}${me.resolved}${me.title}${me.kind}${me.helpers?.length}${(me.steps || []).map((x) => x.s).join('')}`;
    if (cloud && (as !== me.sentAs || started - (me.sent || 0) > 5000)) { me.sentAs = as; me.sent = started; try { save(path.join(SHARED, 'pixels', 'live', `${id}.json`), forPage(me)); } catch { /* the shared folder is not there right now */ } }
    save(file, me); return hint;
  } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}

async function main() {
  if (process.argv[2] === '--me') { await change(process.env.CLAUDE_CODE_SESSION_ID, process.cwd(), (me, now) => { me.kind = 'coordinator'; me.title = 'coordinator'; me.seen = now; if (process.argv[3]) me.place = { id: me.place.id, name: cut(process.argv[3], 60) }; }); return; }
  const parts = []; for await (const c of process.stdin) parts.push(c); const e = JSON.parse(Buffer.concat(parts));
  const late = Date.now(); const hint = await change(e.session_id, e.cwd || process.cwd(), (me, now) => (e.hook_event_name === 'PreToolUse' && !e.agent_id && me.state !== 'working' && me.since > late - 400 ? null : apply(me, e, now))); // a slow note must not wake somebody who has just stopped
  if (hint) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: e.hook_event_name, additionalContext: hint } }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main().catch(() => {}); // never stand in Claude's way
