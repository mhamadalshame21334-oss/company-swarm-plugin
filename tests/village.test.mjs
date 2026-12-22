import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { riskOf } from '../server/village/risk.mjs';
import { openVillage } from '../server/village/server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const soon = (ms = 60) => new Promise((r) => { setTimeout(r, ms); });

const PLAN = {
  projectName: 'Tea shop', mission: 'A page for my tea shop', departments: [],
  agents: [{ id: 'pm', name: 'Elena' }, { id: 'frontend-dev', name: 'Leo', rolePreset: 'frontend' }, { id: 'qa-verifier', name: 'Nora' }],
  stories: [{ id: 'S1', title: 'Make the page', owner: 'frontend-dev', acceptance: ['It opens'] }],
};

/** A village with a running project, and Claude Code played by this test. */
async function village(t, extra = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'village-')); const logs = path.join(root, '.logs'); fs.mkdirSync(path.join(logs, 's', 'subagents'), { recursive: true });
  const v = await openVillage({ root, port: 0 }); t.after(() => { v.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const main = path.join(logs, 's.jsonl'); fs.writeFileSync(main, '');
  const base = { session_id: 's', transcript_path: main, cwd: root };
  const hook = (hook_event_name, more = {}) => v.desk.handle({ ...base, hook_event_name, ...more });
  await hook('PreToolUse', { tool_name: 'mcp__plugin_company_village__village_wait' });
  v.store.start(PLAN, extra); v.desk.newProject(); v.store.state.phase = 'running';
  const worker = async (id, run) => {
    const file = path.join(logs, 's', 'subagents', `agent-${run}.jsonl`);
    fs.writeFileSync(file, `${JSON.stringify({ type: 'user', message: { role: 'user', content: `Worker: ${id}\nDo it` } })}\n`);
    await hook('SubagentStart', { agent_id: run });
    return {
      use: (tool_name, tool_input) => hook('PreToolUse', { agent_id: run, tool_name, tool_input }),
      after: (tool_name, tool_input, tool_response = {}) => hook('PostToolUse', { agent_id: run, tool_name, tool_input, tool_response }),
      stop: (last_assistant_message = 'Done') => hook('SubagentStop', { agent_id: run, last_assistant_message }),
      spend: (n) => fs.appendFileSync(file, `${JSON.stringify({ type: 'assistant', requestId: `r${Math.random()}`, message: { id: `m${Math.random()}`, role: 'assistant', model: 'claude-sonnet-5-6', content: [], usage: { input_tokens: n, output_tokens: 0 } } })}\n`),
    };
  };
  return { ...v, root, hook, worker, card: () => v.store.state.questions[0] };
}
const decision = (r) => r.hookSpecificOutput?.permissionDecision;

test('ask me first: only the risky steps wait for a yes', async (t) => {
  assert.equal(riskOf('Bash', { command: 'rm -rf old' }), 'delete');
  assert.equal(riskOf('Bash', { command: 'npm install three' }), 'install');
  assert.equal(riskOf('Bash', { command: 'git push origin main' }), 'online');
  assert.equal(riskOf('Write', { file_path: '/etc/hosts' }, '/home/me/shop'), 'outside');
  assert.equal(riskOf('Write', { file_path: '/home/me/shop/a.html' }, '/home/me/shop'), null);
  assert.equal(riskOf('Bash', { command: 'npm test' }), null);

  const v = await village(t); const leo = await v.worker('frontend-dev', 'a1');
  assert.deepEqual(await leo.use('Write', { file_path: path.join(v.root, 'index.html'), content: '<h1>Tea</h1>' }), {});
  assert.equal(v.store.state.agents['frontend-dev'].act.k, 'write');
  assert.deepEqual(v.store.state.agents['frontend-dev'].screenLines, ['<h1>Tea</h1>']);

  for (const [say, want] of [['yes', 'allow'], ['no', 'deny']]) {
    const wait = leo.use('Bash', { command: 'rm old.html', description: 'Delete the old page' }); await soon();
    assert.equal(v.card().risk, 'delete'); v.store.answer(v.card().id, say); assert.equal(decision(await wait), want); assert.equal(v.store.state.questions.length, 0);
  }
  v.store.setRules({ ask: { delete: false } });
  assert.deepEqual(await leo.use('Bash', { command: 'rm old.html' }), {});
});

test('a permission question of Claude Code itself is answered in the village', async (t) => {
  const v = await village(t); await v.worker('frontend-dev', 'a1');
  const wait = v.hook('PermissionRequest', { agent_id: 'a1', tool_name: 'Bash', tool_input: { command: 'node build.js' } }); await soon();
  assert.equal(v.card().risk, 'claude'); assert.equal(v.card().worker, 'frontend-dev'); v.store.answer(v.card().id, 'yes');
  assert.equal((await wait).hookSpecificOutput.decision.behavior, 'allow');
});

test('spending limit: real tokens are counted, one card for everybody, then go on or stop', async (t) => {
  const v = await village(t, { limit: { tokens: 100000 } }); const leo = await v.worker('frontend-dev', 'a1'); const nora = await v.worker('qa-verifier', 'a2');
  leo.spend(60000); await leo.after('Read', { file_path: 'a' });
  assert.equal(v.store.state.agents['frontend-dev'].usage.totalTokens, 60000); assert.deepEqual(await leo.use('Read', { file_path: 'a' }), {});
  leo.spend(50000); await leo.after('Read', { file_path: 'a' });
  const both = [leo.use('Read', { file_path: 'a' }), nora.use('Read', { file_path: 'b' })]; await soon();
  assert.equal(v.store.state.questions.length, 1); assert.equal(v.card().kind, 'limit'); v.store.answer(v.card().id, 'more');
  assert.deepEqual(await Promise.all(both), [{}, {}]); assert.equal(v.store.state.limit.tokens, 160000);
  leo.spend(90000); await leo.after('Read', { file_path: 'a' });
  const last = leo.use('Read', { file_path: 'a' }); await soon(); v.store.answer(v.card().id, 'stop');
  assert.equal(decision(await last), 'deny');
});

test('take a break, write to a worker, let a worker go', async (t) => {
  const v = await village(t); const leo = await v.worker('frontend-dev', 'a1');
  v.store.pause('frontend-dev', true); let free = false; const wait = leo.use('Read', { file_path: 'a' }).then((r) => { free = true; return r; });
  await soon(); assert.equal(free, false); v.store.pause('frontend-dev', false); assert.deepEqual(await wait, {});

  v.store.tell('frontend-dev', 'Make it green');
  assert.match((await leo.after('Read', { file_path: 'a' })).hookSpecificOutput.additionalContext, /Make it green/);
  v.store.tell('frontend-dev', 'And add a map');
  const kept = await leo.stop(); assert.equal(kept.decision, 'block'); assert.match(kept.reason, /And add a map/);
  assert.deepEqual(await leo.stop('The page is ready'), {});

  const nora = await v.worker('qa-verifier', 'a2'); await nora.use('Read', { file_path: 'a' }); v.store.letGo('qa-verifier');
  assert.equal(decision(await nora.use('Read', { file_path: 'a' })), 'deny');
  assert.match((await v.hook('PostToolUse', { tool_name: 'Read', tool_input: {}, tool_response: {} })).hookSpecificOutput.additionalContext, /let Nora .* go/);
});

test('the village page answers only with its key, and shows no hidden files', async (t) => {
  const v = await village(t); const at = `http://127.0.0.1:${v.port}`;
  const post = (key, m) => fetch(`${at}/api/do`, { method: 'POST', headers: { 'x-village-key': key }, body: JSON.stringify(m) }).then((r) => r.status);
  assert.equal(await post('wrong', { rpc: 'lighting', lighting: 'night' }), 401); assert.equal(await post(v.key, { rpc: 'lighting', lighting: 'night' }), 200);
  assert.equal(v.store.state.lighting, 'night'); assert.equal(await post(v.key, { rpc: 'constructor' }), 400);
  assert.equal((await fetch(`${at}/village/`)).status, 200);
  assert.equal((await fetch(`${v.store.snapshot().resultUrl || (await fetch(`${at}/api/live?key=${v.key}`).then(async (r) => { const { value } = await r.body.getReader().read(); return JSON.parse(new TextDecoder().decode(value).slice(6).split('\n')[0]).snapshot.resultUrl; }))}.company/village.json`)).status, 403);
});

test('memory and state survive a restart', async (t) => {
  const v = await village(t); v.store.remember('Likes green'); v.store.close();
  const again = await openVillage({ root: v.root, port: 0 }); t.after(() => again.close());
  assert.deepEqual(again.store.memory(), ['Likes green']); assert.equal(again.store.state.project.name, 'Tea shop'); assert.equal(again.store.state.connected, false);
});

test('the plugin: every file it names exists, and the tools answer', async () => {
  const plugin = JSON.parse(read('.claude-plugin/plugin.json')); const market = JSON.parse(read('.claude-plugin/marketplace.json'));
  assert.equal(plugin.name, 'company'); assert.equal(market.name, 'company-village'); assert.equal(market.plugins[0].name, 'company');
  assert.equal(JSON.parse(read('package.json')).version, plugin.version);
  for (const f of ['.mcp.json', 'hooks/hooks.json']) for (const [, file] of read(f).matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'village-')); const p = spawn(process.execPath, [path.join(ROOT, 'mcp/village-mcp.mjs')], { env: { ...process.env, CLAUDE_PROJECT_DIR: root }, stdio: ['pipe', 'pipe', 'inherit'] });
  try {
    p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })}\n`);
    const line = await new Promise((r) => { p.stdout.once('data', (d) => r(String(d))); }); const names = JSON.parse(line).result.tools.map((x) => x.name);
    for (const [, name] of read('skills/company/SKILL.md').matchAll(/`(village_\w+)`/g)) assert.ok(names.includes(name), name);
  } finally { p.kill(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('English and Arabic say the same things', async () => {
  const src = read('public/village/words.js'); assert.ok(!/[—]/.test(src));
  const { WORDS } = await import('../public/village/words.js'); const shape = (o, at = '') => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, x]) => shape(x, `${at}.${k}`)) : [`${at}:${typeof o}`]);
  assert.deepEqual(shape(WORDS.ar).sort(), shape(WORDS.en).sort());
});
