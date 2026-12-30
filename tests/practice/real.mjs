// One real project from start to end, with the person's own Claude Code and plan, on a small practice game.
// It uses real plan usage, so it is not part of "npm test".   node tests/practice/real.mjs <new empty folder>
// With --stand-in after the folder, a script answers instead of the model and nobody's plan is used.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { floorsOf, peopleFor, person, simplePlan } from '../../public/village/structure.js';
import { standIn } from './stand-in.mjs';

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.resolve(process.argv[2] || 'practice-game'); const windows = process.platform === 'win32';
if (fs.existsSync(root) && fs.readdirSync(root).length) { console.error(`${root} is not empty. Give the name of a new folder.`); process.exit(1); }
const FILES = {
  'project.godot': 'config_version=5\n[application]\nconfig/name="Medal practice"\nrun/main_scene="res://scenes/battle.tscn"\nconfig/features=PackedStringArray("4.4")\n',
  'scripts/hero.gd': 'class_name Hero\nextends RefCounted\nvar hero_name: String\nvar hp: int\nvar power: int\nfunc _init(n: String, h: int, p: int) -> void:\n\thero_name = n\n\thp = h\n\tpower = p\nfunc hit(other: Hero) -> int:\n\tother.hp = max(0, other.hp - power)\n\treturn other.hp\n',
  'scripts/battle.gd': 'extends Node2D\nvar left := Hero.new("Rami", 30, 7)\nvar right := Hero.new("Golem", 40, 5)\n',
  'scenes/battle.tscn': '[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://scripts/battle.gd" id="1"]\n[node name="Battle" type="Node2D"]\nscript = ExtResource("1")\n',
  'art/old_hero.txt': 'the old picture of the hero, not used in any scene\n', 'ملاحظات.md': '# ملاحظات اللعبة\nالمكافأة اليومية: اليوم الأول 10 ذهب، ويزيد 10 كل يوم حتى اليوم السابع.\n',
};
for (const [name, text] of Object.entries(FILES)) { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), text); }
const files = (dir = root) => fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !['.company', '.git', '.godot'].includes(e.name)).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.relative(root, path.join(dir, e.name))])).sort();
const old = files();

const started = Date.now(); const log = []; const say = (...a) => { const line = `[${Math.round((Date.now() - started) / 1000)}s] ${a.join(' ')}`; log.push(line); console.log(line); };
const checks = []; const check = (text, ok) => { checks.push({ text, ok: Boolean(ok) }); say(ok ? 'PASS' : 'FAIL', text); };
// The person's own sign in is used. A key, or the settings of a Claude Code window this script runs in, must not reach the test
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDECODE$|CLAUDE_CODE_(?!GIT_BASH_PATH))/.test(k)));
if (process.argv.includes('--stand-in')) Object.assign(env, { ANTHROPIC_BASE_URL: `http://127.0.0.1:${await standIn(root)}`, ANTHROPIC_API_KEY: 'stand-in', CLAUDE_CONFIG_DIR: `${root}-settings`, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' });
let exe = 'claude'; try { const all = execFileSync(windows ? 'where' : 'which', ['claude']).toString().trim().split(/\r?\n/); exe = all.find((x) => /\.exe$/i.test(x)) || all.find((x) => /\.cmd$/i.test(x)) || all[0]; } catch { console.error('Claude Code (the "claude" command) is not on this computer.'); process.exit(2); }
const shell = /\.cmd$/i.test(exe); const quote = (x) => (shell && /\s/.test(x) ? `"${x}"` : x);
const cli = spawn(quote(exe), ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--model', 'sonnet', '--plugin-dir', quote(PLUGIN), '--allowedTools', 'mcp__plugin_company_village,Read,Write,Edit,Glob,Grep,Bash,PowerShell,Agent,SendMessage,ToolSearch'], { cwd: root, env: { ...env, COMPANY_NO_BROWSER: '1' }, shell, stdio: ['pipe', 'pipe', 'pipe'] });
const stop = () => { try { if (windows) execFileSync('taskkill', ['/pid', String(cli.pid), '/t', '/f'], { stdio: 'ignore' }); else cli.kill(); } catch { /* it has stopped */ } };
const used = { tools: {}, errors: [], denied: [], results: [] }; let rest = ''; let closed = false; cli.on('exit', () => { closed = true; });
cli.stderr.on('data', (d) => say('stderr:', String(d).trim().slice(0, 400)));
cli.stdout.on('data', (d) => { rest += d; const lines = rest.split('\n'); rest = lines.pop(); for (const line of lines) { let m; try { m = JSON.parse(line); } catch { continue; }
  if (m.type === 'system' && m.subtype === 'init') say('Claude Code', m.claude_code_version || '', 'key:', m.apiKeySource, 'plugins:', (m.plugins || []).map((p) => p.name).join());
  for (const c of m.message?.content || []) { const who = m.parent_tool_use_id ? '  worker' : 'Elena';
    if (c.type === 'tool_use') { used.tools[c.name] = (used.tools[c.name] || 0) + 1; say(who, c.name.replace('mcp__plugin_company_village__', ''), JSON.stringify(c.input).slice(0, 220)); }
    if (c.type === 'text' && m.type === 'assistant') say(who, 'says:', c.text.slice(0, 220).replace(/\n/g, ' '));
    if (c.type === 'tool_result' && c.is_error) { const text = JSON.stringify(c.content).slice(0, 400); used.errors.push(text); say(who, 'ERROR', text); } }
  if (m.type === 'result') { used.results.push({ turns: m.num_turns, usage: m.modelUsage, subtype: m.subtype }); used.denied.push(...(m.permission_denials || []).map((x) => `${x.tool_name} ${JSON.stringify(x.tool_input).slice(0, 160)}`)); } } });
const type = (content) => cli.stdin.write(`${JSON.stringify({ type: 'user', message: { role: 'user', content } })}\n`);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, what, minutes = 3) { const end = Date.now() + minutes * 60000; for (;;) { const x = test(); if (x) return x; if (closed) throw new Error(`Claude Code closed while waiting for: ${what}`); if (Date.now() > end) throw new Error(`Too long: ${what}`); await wait(300); } }
let snap = null; let deleting = false; const cards = [];
try {
  type('/company:company');
  const door = await until(() => { try { return JSON.parse(fs.readFileSync(path.join(root, '.company', 'village.json'), 'utf8')); } catch { return null; } }, 'the village opens');
  const url = `http://127.0.0.1:${door.port}`;
  const act = async (rpc, more = {}) => { const r = await fetch(`${url}/api/do`, { method: 'POST', headers: { 'x-village-key': door.key }, body: JSON.stringify({ rpc, ...more }) }); if (!r.ok) say('village says', (await r.text()).slice(0, 200)); return r.ok; };
  (async () => { const r = await fetch(`${url}/api/live?key=${door.key}`); let text = ''; for await (const part of r.body) { text += Buffer.from(part).toString(); let i; while ((i = text.indexOf('\n\n')) >= 0) { const block = text.slice(0, i); text = text.slice(i + 2); if (block.startsWith('data: ')) snap = JSON.parse(block.slice(6)).snapshot || snap; }
    for (const q of snap?.questions || []) if (!cards.some((c) => c.id === q.id)) { const answer = q.kind === 'question' ? ((q.options || []).find((o) => deleting && /delete|remove/i.test(o.label || o.text || o.id))?.id || q.options?.[0]?.id || 'yes') : q.kind === 'limit' ? 'stop' : q.risk === 'delete' ? 'no' : 'yes'; cards.push({ id: q.id, kind: q.kind, risk: q.risk, detail: String(q.detail || q.text || '').slice(0, 200), answer }); say('CARD', JSON.stringify(cards.at(-1))); await act('answer', { id: q.id, answer }); } } })().catch(() => {});
  await until(() => snap?.waiting, 'Claude waits for the idea');
  const goal = 'Add a daily reward to my game: the rules in one script and a simple screen that shows today\'s reward and a claim button. The amounts are in my notes file.'; const answers = { type: 'game', structure: 'line', saving: 'balanced', grill: 'normal', goal };
  const crew = ['pm', ...peopleFor('game', 'line')].map((x) => person(x, 'balanced')); const plan = { projectName: 'Daily reward', mission: goal, structure: 'line', agents: crew, departments: floorsOf(crew), stories: simplePlan(crew) };
  const extra = { goal, answers, atOnce: 2, lang: 'en', limit: { tokens: 1000000, five: 25 }, ask: { delete: true, install: true, online: true, outside: true } };
  await act('ask_plan', { payload: plan, extra }); const draft = await until(() => snap.draft?.status === 'ready' && snap.draft, 'Claude writes the plan', 8);
  const people = draft.payload.agents.filter((a) => a.enabled); say('PLAN', draft.size, draft.why, JSON.stringify(people.map((a) => [a.id, a.llmModel || a.model])), JSON.stringify(draft.payload.stories));
  check('Nothing was made before Start', files().join() === old.join()); check('The plan uses exactly the people the user picked', people.map((a) => a.id).sort().join() === crew.map((a) => a.id).sort().join()); check('It asked questions before the plan', cards.some((c) => c.kind === 'question')); check('Each person keeps the AI the user picked', people.every((a) => a.llmModel === person(a.id, 'balanced').llmModel));
  await act('apply_staffing', { payload: { ...draft.payload, agents: people }, extra });
  await until(() => snap.phase === 'finished', 'the result', 20); let s = snap; check('Everybody the user picked did real work', crew.every((a) => a.id === 'pm' || s.agents[a.id]?.usage?.starts)); check('The cables show who hands work to whom', s.links.some((l) => l.k === 'pass')); if (process.argv.includes('--stand-in')) for (const [what, text] of [['A wasteful plan was refused', /would waste|picked .* too/], ['The wrong AI was refused', /works with opus/], ['A file of somebody else was refused', /belongs to/]]) check(what, used.errors.some((x) => text.test(x))); const made = files().filter((f) => !old.includes(f));
  check(`Files were made: ${made.join(', ')}`, made.length); check('Every step is done', s.plan.stories.every((x) => x.status === 'done')); check('The real use was counted', s.receipt.tokens > 0); say('RECEIPT', JSON.stringify(s.receipt)); say('PEOPLE', JSON.stringify(Object.values(s.agents).map((a) => [a.id, a.llmModel, a.usage?.totalTokens])));
  await until(() => snap.waiting, 'the team waits for a change', 4);
  deleting = true; await act('chat', { agentId: 'pm', message: 'Please delete the file art/old_hero.txt, I think we do not need it.' });
  await until(() => cards.some((c) => c.risk === 'delete'), 'the delete card', 3).catch((e) => check(e.message, false)); await until(() => snap.waiting, 'the team waits again', 5); check('It asked before it deleted, and No was kept', fs.existsSync(path.join(root, 'art', 'old_hero.txt')));
  s = snap; const first = s.savesOff ? null : s.points[0]?.step; await until(() => snap.quiet, 'nobody is working', 3);
  if (first && await act('undo', { id: first })) { await until(() => snap.undone, 'undo'); check('Undo took the new files away and kept the old ones', made.every((f) => !fs.existsSync(path.join(root, f))) && old.every((f) => fs.existsSync(path.join(root, f)))); await act('redo'); await wait(3000); check('Bring back returned them', made.every((f) => fs.existsSync(path.join(root, f)))); } else check(`Undo works (${s.savesOff || 'the village refused'})`, false);
} catch (e) { check(e.message, false); }
stop(); const report = { platform: `${process.platform} node ${process.version}`, minutes: Math.round((Date.now() - started) / 6000) / 10, passed: checks.filter((c) => c.ok).length, of: checks.length, checks, cards, used, receipt: snap?.receipt, log };
const out = `${root}-report.json`; fs.writeFileSync(out, JSON.stringify(report, null, 1)); console.log(`${report.passed} of ${report.of} checks passed. Full report: ${out}`); process.exit(report.passed === report.of ? 0 : 1);
