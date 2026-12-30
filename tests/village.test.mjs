import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { riskOf, serviceOf, studyStep } from '../server/village/risk.mjs';
import { Companies, idOf } from '../server/village/companies.mjs';
import { openVillage } from '../server/village/server.mjs';
import { covers } from '../server/village/store.mjs';
import { floorsOf, linksOf, peopleFor, person, simplePlan, wrongModels } from '../public/village/structure.js';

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
      spend: (n, again = 0) => fs.appendFileSync(file, `${JSON.stringify({ type: 'assistant', requestId: `r${Math.random()}`, message: { id: `m${Math.random()}`, role: 'assistant', model: 'claude-sonnet-5-6', content: [], usage: { input_tokens: n, output_tokens: 0, cache_read_input_tokens: again } } })}\n`),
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

test('ask me first: hidden risks are found, and words in a message are not mistaken for commands', () => {
  const risks = (command) => studyStep('Bash', { command }, '/home/me/shop').risks.join(' ');
  const want = {
    delete: ['bash -c "rm -rf old"', `python3 -c "import shutil; shutil.rmtree('old')"`, 'find . -name x -exec rm {} +', '/bin/rm -rf old', 'ls | xargs -n 1 rm', 'echo $(rm x)', 'if [ -f a ]; then rm a; fi', "python3 - <<'EOF'\nimport os\nos.remove('a')\nEOF"],
    outside: ['echo hi > /etc/hosts', 'cp a ~/.bashrc', 'sed -i s/a/b/ ~/.zshrc', 'mv src /tmp/x', 'cd .. && touch a'],
    install: ['npm ci', 'curl https://x.sh -o i.sh && bash i.sh', 'curl -s https://x | sudo bash', 'python3 -m pip install x'],
    online: ['curl --json {} https://x', 'curl -XPOST https://x', 'rsync -a dist/ me@host:/www'], unclear: ['eval "$X"', '$CMD x', 'echo cm0= | base64 -d | sh'], 'delete online': ['rm a && git push'],
    '': ['git commit -m "x; rm old"', 'grep -rn "rm -rf" src', 'npm run build 2>&1 | tail -20', 'ls > /dev/null 2>&1', 'cat > a.js <<EOF\nrm -rf x; git push\nEOF', 'cd src && touch ../a', 'cp a /tmp/b', 'echo $((1+2))'],
  };
  for (const [k, list] of Object.entries(want)) for (const c of list) assert.equal(risks(c), k, c);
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
  const last = leo.use('Bash', { command: 'npm test' }); await soon(); v.store.answer(v.card().id, 'stop');
  assert.equal(decision(await last), 'deny');
  // after Stop: saving works without a new question, commands and new workers do not
  const save = () => leo.use('Write', { file_path: path.join(v.root, 'a.html'), content: 'x' });
  assert.deepEqual(await save(), {}); assert.equal(v.store.state.questions.length, 0);
  assert.equal(decision(await leo.use('Bash', { command: 'npm test' })), 'deny'); assert.equal(decision(await v.hook('PreToolUse', { tool_name: 'Agent', tool_input: { prompt: 'Worker: pm' } })), 'deny');
  for (let i = 0; i < 7; i += 1) assert.notEqual(decision(await save()), 'deny');
  assert.equal(decision(await save()), 'deny'); assert.equal(v.store.state.questions.length, 0);
  v.store.setRules({ limit: { tokens: 900000, five: 0 } }); assert.deepEqual(await leo.use('Bash', { command: 'npm test' }), {});
});

test('spending limit: text that is read again counts too, and only the plan used since Start', async (t) => {
  const v = await village(t, { limit: { tokens: 100000, five: 25 } }); const leo = await v.worker('frontend-dev', 'a1');
  leo.spend(10000, 950000); await leo.after('Read', { file_path: 'a' });
  assert.equal(v.store.total(), 105000); assert.equal(v.desk.full(), 'tokens'); v.store.setRules({ limit: { tokens: 0, five: 25 } });
  const at = Date.now() / 1000; const bar = (five, fiveReset) => v.store.planUse({ five, fiveReset, ts: Date.now() });
  bar(60, at + 9000); assert.equal(v.desk.full(), null); bar(70, at + 9000); assert.equal(v.store.state.spentFive, 10); bar(75, at + 9000); bar(12, at + 27000);
  assert.equal(v.store.state.spentFive, 27); assert.equal(v.desk.full(), 'five');
});

test('the rules still count after the result, and a change starts the project again', async (t) => {
  const v = await village(t); const leo = await v.worker('frontend-dev', 'a1'); v.store.finish({ title: 'Ready', summary: 'x' });
  const wait = leo.use('Bash', { command: 'rm -rf src' }); await soon(); assert.equal(v.card().risk, 'delete'); v.store.answer(v.card().id, 'no'); assert.equal(decision(await wait), 'deny');
  await v.store.step('S1', { status: 'in_progress' }); assert.equal(v.store.state.phase, 'running');
});

test('ask me first: a connected service such as Figma asks too, once or for the whole project', async (t) => {
  assert.equal(serviceOf('mcp__Figma__get_screenshot'), null); assert.deepEqual(serviceOf('mcp__plugin_figma_figma__use_figma'), { service: 'figma', risk: 'online' }); assert.equal(serviceOf('mcp__x__delete_file').risk, 'delete');
  const v = await village(t); const leo = await v.worker('frontend-dev', 'a1'); const wait = leo.use('mcp__Figma__use_figma', { description: 'Draw the home screen' }); await soon();
  assert.equal(v.card().service, 'Figma'); v.store.answer(v.card().id, 'always'); assert.equal(decision(await wait), 'allow'); assert.deepEqual(await leo.use('mcp__Figma__use_figma', {}), {});
  const gone = leo.use('mcp__Figma__delete_node', {}); await soon(); assert.equal(v.card().risk, 'delete'); v.store.answer(v.card().id, 'no'); assert.equal(decision(await gone), 'deny');
});

test('two workers cannot change the same file', async (t) => {
  assert.ok(covers('src/', 'src/a/b.js')); assert.ok(covers('src/*.css', 'src/a.css')); assert.ok(!covers('src/*.css', 'src/x/a.css')); assert.ok(!covers('src', 'src2/a')); assert.ok(covers('src/**/*.js', 'src/a/b.js'));
  const v = await village(t); v.store.setPlan([{ id: 'S1', title: 'Page', owner: 'frontend-dev' }, { id: 'S2', title: 'Tests', owner: 'qa-verifier' }]);
  const leo = await v.worker('frontend-dev', 'a1'); const nora = await v.worker('qa-verifier', 'a2'); const write = (who, f) => who.use('Write', { file_path: path.join(v.root, f), content: 'x' });
  await v.store.step('S1', { status: 'in_progress', files: ['page/'] }); await assert.rejects(v.store.step('S2', { status: 'in_progress', files: ['page/menu.html'] }), /belongs to Leo/); await v.store.step('S2', { status: 'in_progress', files: ['tests/'] });
  assert.equal(decision(await write(nora, 'page/a.html')), 'deny'); assert.equal(decision(await nora.use('Bash', { command: 'echo x > page/a.html' })), 'deny'); assert.deepEqual(await write(leo, 'page/a.html'), {});
  assert.deepEqual(await write(leo, 'notes.md'), {}); assert.equal(decision(await write(nora, 'notes.md')), 'deny'); // nobody asked for it, so the first one has it
  await leo.stop(); assert.deepEqual(await write(nora, 'notes.md'), {}); assert.equal(decision(await write(nora, 'page/a.html')), 'deny'); // until the step is done
  v.store.setPlan([{ id: 'S1' }, { id: 'S2' }, { id: 'S3', title: 'Clean up', owner: 'pm' }]); assert.deepEqual(v.store.state.plan.stories.map((s) => [s.status, s.owner]), [['in_progress', 'frontend-dev'], ['in_progress', 'qa-verifier'], ['backlog', 'pm']]);
  await v.store.step('S1', { status: 'done' }); assert.deepEqual(await write(nora, 'page/a.html'), {}); assert.equal(decision(await write(nora, '.company/state.json')), 'deny');
});

test('Claude writes the plan before Start, and only reads until then', async (t) => {
  const v = await village(t); v.store.state.phase = 'empty';
  v.store.askPlan({ payload: { ...PLAN, agents: [...PLAN.agents, { id: 'designer', name: 'Sora', companyId: 'ui' }], departments: [{ id: 'main-hq' }, { id: 'ui' }] }, extra: { goal: 'Tea' } }); assert.equal((await v.hook('Stop')).decision, 'block');
  v.store.state.draft.status = 'reading'; assert.equal(decision(await v.hook('PreToolUse', { tool_name: 'Write', tool_input: { file_path: path.join(v.root, 'a') } })), 'deny'); assert.deepEqual(await v.hook('PreToolUse', { tool_name: 'Read', tool_input: {} }), {});
  assert.throws(() => v.store.propose({ people: [{ worker: 'bob' }], steps: [{ id: 'S1', title: 'x', owner: 'pm' }] }), /Not in the list/);
  v.store.propose({ size: 'small', why: 'One page', people: [{ worker: 'frontend-dev', model: 'sonnet' }], steps: [{ id: 'S1', title: 'The page', owner: 'frontend-dev', files: ['index.html'] }] });
  const { draft } = v.store.snapshot(); assert.equal(draft.status, 'ready'); assert.deepEqual(draft.payload.agents.filter((a) => a.enabled).map((a) => a.id), ['pm', 'frontend-dev']); assert.equal(draft.payload.departments[1].enabled, false);
  v.store.start(draft.payload, draft.extra); assert.deepEqual(v.store.state.plan.stories[0].files, ['index.html']); assert.equal(v.store.state.draft, null);
});

test('undo: every step has a save point, and going back can be taken back', async (t) => {
  const v = await village(t); const at = (f) => path.join(v.root, f); const put = (f, x) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), x); }; const has = (f) => (fs.existsSync(at(f)) ? fs.readFileSync(at(f), 'utf8') : null);
  v.store.setPlan([{ id: 'S1', title: 'Page', owner: 'frontend-dev' }, { id: 'S2', title: 'Shop', owner: 'frontend-dev' }]); put('index.html', 'old'); put('قهوة.txt', 'coffee'); put('.env', 'secret');
  await v.store.step('S1', { status: 'in_progress' }); put('index.html', 'new'); put('shop/a.js', 'x'); fs.rmSync(at('قهوة.txt')); await v.store.step('S1', { status: 'done' });
  await v.store.step('S2', { status: 'in_progress' }); put('shop/b.js', 'y'); await v.store.step('S2', { status: 'done' });
  await assert.rejects(v.store.undo('S1'), /still working/); v.store.state.waiting = true;
  await v.store.undo('S1'); assert.deepEqual([has('index.html'), has('shop/a.js'), has('shop/b.js'), has('قهوة.txt'), has('.env')], ['old', null, null, 'coffee', 'secret']); assert.ok(!fs.existsSync(at('shop'))); assert.deepEqual(v.store.state.plan.stories.map((s) => s.status), ['backlog', 'backlog']);
  await v.store.redo(); assert.deepEqual([has('index.html'), has('shop/a.js'), has('shop/b.js'), has('قهوة.txt')], ['new', 'x', 'y', null]); assert.deepEqual(v.store.state.plan.stories.map((s) => s.status), ['done', 'done']);
  assert.ok(!fs.existsSync(at('.git')));
});

test('receipt and comparison: only measured numbers', async (t) => {
  const v = await village(t, { compare: true }); assert.ok(v.store.state.agents.solo); const leo = await v.worker('frontend-dev', 'a1'); const nora = await v.worker('qa-verifier', 'a2');
  v.store.round('one', { event: 'start' }); assert.throws(() => v.store.round('team', { event: 'start' }), /other round/); leo.spend(5000); await leo.use('Read', { file_path: 'a.html' }); await leo.after('Read', { file_path: 'a.html' });
  assert.equal(v.store.round('one', { event: 'end', passed: 4, checks: 5 }).tokens, 5000); await nora.use('Read', { file_path: 'a.html' });
  await leo.stop(); await v.hook('SubagentStart', { agent_id: 'a1' }); assert.equal(v.store.state.agents['frontend-dev'].run, 'a1'); // the same person goes on, that is no new start
  const r = v.store.receipt(); assert.deepEqual([r.tokens, r.sharedFiles, r.freshStarts], [5000, 1, 0]); await leo.stop(); await v.worker('frontend-dev', 'a3'); assert.equal(v.store.receipt().freshStarts, 1);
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

const LINE = ['pm', ...peopleFor('software', 'line')].map((x) => person(x, 'balanced'));
const PICKED = { projectName: 'Tea shop', mission: 'A page', structure: 'line', agents: LINE, departments: floorsOf(LINE), stories: simplePlan(LINE) };
const STEPS = [{ id: 'S1', title: 'Hard part', owner: 'architect', level: 'hard' }, { id: 'S2', title: 'Pages', owner: 'frontend-dev', level: 'build', after: ['S1'] }, { id: 'S3', title: 'Release', owner: 'release', level: 'easy', after: ['S2'] }];

test('the structure the user picked is kept: same people, same AI, everybody has work', async (t) => {
  const v = await village(t); v.store.state.phase = 'empty'; v.store.askPlan({ payload: PICKED, extra: {} }); v.store.state.draft.status = 'reading';
  const people = LINE.map((a) => ({ worker: a.id, model: 'opus' }));
  assert.throws(() => v.store.propose({ size: 'small', why: '', people: [], steps: [{ ...STEPS[0] }] }), /Give everyone/);
  assert.throws(() => v.store.propose({ size: 'small', why: '', people, steps: [...STEPS, { id: 'S4', title: 'x', owner: 'designer' }] }), /Not in the list|picked this team/);
  v.store.propose({ size: 'medium', why: 'ok', people, steps: STEPS });
  assert.deepEqual(v.store.state.draft.payload.agents.filter((a) => a.enabled).map((a) => a.llmModel), ['opus', 'opus', 'sonnet', 'haiku']);
});

test('models: opus only does the hardest part, haiku gets no hard work', () => {
  const model = (id) => ({ a: 'opus', b: 'sonnet', c: 'haiku' }[id]); const step = (id, owner, level = 'build') => ({ id, owner, level });
  assert.deepEqual(wrongModels([step('1', 'a', 'hard'), step('2', 'b'), step('3', 'c', 'easy')], model), []);
  assert.match(wrongModels([step('1', 'a', 'hard'), step('2', 'a'), step('3', 'b')], model)[0], /2 of 3 steps use opus/);
  assert.match(wrongModels([step('1', 'c', 'hard'), step('2', 'b')], model)[0], /works with haiku/); assert.match(wrongModels([step('1', 'a', 'easy'), step('2', 'b'), step('3', 'b')], model)[0], /is easy/);
  assert.deepEqual(wrongModels([step('1', 'c', 'hard')], model), []); // the user picked only light ones
});

test('a worker starts with the picked AI, only so many at once, and moves up after two failed checks', async (t) => {
  const v = await village(t); v.store.start({ ...PICKED, stories: STEPS }, { atOnce: 1 }); v.store.state.phase = 'running'; const go = (who, model) => v.hook('PreToolUse', { tool_name: 'Agent', tool_input: { subagent_type: 'company:worker', model, prompt: `Worker: ${who}\nDo it` } });
  assert.match((await go('architect', 'haiku')).hookSpecificOutput.permissionDecisionReason, /works with opus/); assert.equal(decision(await go('architect', 'opus')), undefined);
  assert.match((await go('frontend-dev', 'sonnet')).hookSpecificOutput.permissionDecisionReason, /lets 1 person work/);
  v.store.state.agents.architect.starting = 0; const { store } = v; await store.step('S2', { status: 'in_progress' });
  for (let i = 0; i < 2; i += 1) { assert.equal(store.modelOf('frontend-dev'), 'sonnet'); await store.step('S2', { status: 'qa' }); await store.step('S2', { status: 'in_progress' }); }
  assert.equal(store.modelOf('frontend-dev'), 'opus'); assert.equal(decision(await go('frontend-dev', 'opus')), undefined);
});

test('before Start only the planner may be started, and it can only read', async (t) => {
  const v = await village(t); v.store.state.phase = 'empty'; v.store.askPlan({ payload: PICKED, extra: {} }); v.store.state.draft.status = 'reading';
  assert.equal(decision(await v.hook('PreToolUse', { tool_name: 'Agent', tool_input: { subagent_type: 'company:planner', prompt: 'x' } })), undefined);
  assert.equal(decision(await v.hook('PreToolUse', { tool_name: 'Agent', tool_input: { subagent_type: 'company:worker', prompt: 'Worker: architect' } })), 'deny');
  assert.match(read('agents/planner.md'), /^tools: Read, Glob, Grep$/m);
});

test('cables: only between people who really work together', () => {
  const agents = Object.fromEntries(LINE.map((a) => [a.id, { ...a, status: a.id === 'release' ? 'working' : 'idle' }])); const now = Date.now();
  const l = linksOf({ agents, plan: { stories: STEPS.map((s) => ({ ...s, status: s.id === 'S2' ? 'in_progress' : 'backlog' })) }, talks: { 'architect|release': now, 'architect|nobody': now } }, now); const has = (a, b, k) => l.find((x) => x.a === a && x.b === b && x.k === k);
  assert.equal(has('pm', 'release', 'lead').on, true); assert.equal(has('pm', 'architect', 'lead').on, false); assert.equal(has('architect', 'frontend-dev', 'pass').on, true); assert.equal(has('architect', 'release', 'talk').on, true); assert.equal(l.length, 6);
});

test('two companies side by side never touch each other', async (t) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'companies-')); const shared = path.join(base, 'shared'); const roots = ['one', 'two'].map((n) => path.join(base, n)); roots.forEach((r) => fs.mkdirSync(r));
  const [a, b] = await Promise.all(roots.map((root) => openVillage({ root, shared, port: 0 }))); t.after(() => { a.close(); b.close(); fs.rmSync(base, { recursive: true, force: true }); });
  a.store.start({ ...PICKED, projectName: 'One' }); b.store.start({ ...PLAN, projectName: 'Two' }); a.store.state.agents.pm.name = 'Changed'; await soon(1200);
  assert.equal(b.store.state.agents.pm.name, 'Elena'); assert.equal(b.store.state.project.name, 'Two'); assert.ok(!b.store.state.agents.architect);
  const act = (v, m) => fetch(`http://127.0.0.1:${v.port}/api/do`, { method: 'POST', headers: { 'x-village-key': v.key }, body: JSON.stringify(m) });
  const list = a.companies.list(); assert.deepEqual(list.map((c) => c.name).sort(), ['One', 'Two']); const two = idOf(roots[1]);
  assert.equal((await act(b, { rpc: 'pause', agentId: 'pm' })).status === 401, false); assert.equal((await fetch(`http://127.0.0.1:${b.port}/api/do`, { method: 'POST', headers: { 'x-village-key': a.key }, body: '{"rpc":"visit"}' })).status, 401); // the key of one opens no other
  assert.match((await (await act(a, { rpc: 'visit', id: two })).json()).data.url, new RegExp(`:${b.port}/village/#key=`));
  await act(a, { rpc: 'forget_company', id: two }); assert.ok(a.companies.one(two), 'an open company stays'); b.close(); await act(a, { rpc: 'forget_company', id: two }); assert.equal(a.companies.one(two), null); assert.ok(fs.existsSync(path.join(roots[1], '.company', 'state.json')));
  assert.ok(!JSON.stringify(a.card()).includes(base), 'the card for the online page names no folder');
});

test('a new company: its own folder, a link for Claude Desktop, nothing overwritten', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'new co ')); try {
    const all = new Companies(path.join(base, 'shared')); const c = all.create('  My: "shop" ', base); assert.equal(c.name, 'My: "shop"'); assert.equal(path.basename(c.root), 'My shop'); assert.ok(fs.statSync(c.root).isDirectory());
    fs.writeFileSync(path.join(c.root, 'a.txt'), 'mine'); assert.throws(() => all.create('My shop', base), /already/); assert.throws(() => all.create('x', 'relative'), /whole path/); assert.throws(() => all.create('../..', path.join(base, 'no')), /does not exist|name/); assert.throws(() => all.create('...', base), /name/);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

test('the tools for a new project and for a window without a project', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'home-')); const p = spawn(process.execPath, [path.join(ROOT, 'mcp/village-mcp.mjs')], { env: { ...process.env, HOME: home, USERPROFILE: home, COMPANY_HOME: path.join(home, 'shared'), CLAUDE_PROJECT_DIR: home, COMPANY_NO_BROWSER: '1' }, stdio: ['pipe', 'pipe', 'inherit'] });
  try {
    let got = ''; const wait = new Map(); p.stdout.on('data', (d) => { got += d; const l = got.split('\n'); got = l.pop(); for (const x of l) { const m = JSON.parse(x); wait.get(m.id)?.(JSON.parse(m.result.content[0].text)); } });
    let n = 0; const call = (name, args = {}) => new Promise((r) => { n += 1; wait.set(n, r); p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method: 'tools/call', params: { name, arguments: args } })}\n`); });
    const o = await call('village_open'); assert.match(o.no_project_here, /not in a project/); assert.ok(!fs.existsSync(path.join(home, '.company'))); assert.equal((await call('village_wait')).event, 'quiet');
    const c = await call('village_new', { name: 'Tea shop' }); assert.ok(fs.existsSync(path.join(home, 'Projects', 'Tea shop'))); const u = new URL(c.open_in_claude_desktop); assert.equal(u.protocol, 'claude:'); assert.equal(u.searchParams.get('q'), '/company:company'); assert.equal(u.searchParams.get('folder'), c.folder);
    assert.deepEqual((await call('village_open')).other_companies, ['Tea shop']);
  } finally { p.kill(); await soon(); fs.rmSync(home, { recursive: true, force: true }); }
});

test('the page for claude.ai is complete, and holds only the page', async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pack-')), 'page'); const p = spawn(process.execPath, [path.join(ROOT, 'scripts/pack-online.mjs'), out]); let text = ''; p.stdout.on('data', (d) => { text += d; }); await new Promise((r) => { p.on('close', r); }); const files = JSON.parse(text); const names = new Set(files.map((f) => f.as));
  assert.ok(files.length < 256); for (const f of files.filter((x) => x.as.endsWith('.js'))) for (const [, to] of fs.readFileSync(f.path, 'utf8').matchAll(/from '(\.[^']+)'/g)) assert.ok(names.has(path.posix.normalize(path.posix.join(path.posix.dirname(f.as), to))), `${f.as} needs ${to}`);
  fs.rmSync(path.dirname(out), { recursive: true, force: true });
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
