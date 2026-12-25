import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { apply, checklist, meaning } from '../pixels/hooks/watch.mjs';
import { building, people } from '../pixels/page/people.js';
import { WORDS } from '../pixels/page/words.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const WATCH = path.join(ROOT, 'pixels/hooks/watch.mjs');
const bash = (command, stdout) => ({ hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command }, tool_response: { stdout } });
const fail = (command, error) => ({ hook_event_name: 'PostToolUseFailure', tool_name: 'Bash', tool_input: { command }, error });
const run = (events, me = { id: 'a', state: 'resting' }) => { const hints = events.map((e, i) => apply(me, e, 1000 + i)); return { me, hints }; };

test('a note never holds a command, only its description', () => {
  assert.deepEqual(meaning('Bash', { command: 'curl -H "key: SECRET"', description: 'Get the page' }), ['run', 'Get the page']);
  assert.deepEqual(meaning('Bash', { command: 'SECRET' }), ['run', '']); assert.deepEqual(meaning('Write', { file_path: 'C:\\game\\hero.gd', content: 'x' }), ['write', 'hero.gd']);
  const { me } = run([{ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'x SECRET' } }, fail('x SECRET', 'SECRET no')]); assert.ok(!JSON.stringify(me).includes('SECRET'));
});
test('the same failing command gets one hint at the third time, and a change starts the count again', () => {
  assert.deepEqual(run([fail('npm test', 'E1'), fail('npm test', 'E1'), fail('npm test', 'E1'), fail('npm test', 'E1')]).hints.map(Boolean), [false, false, true, false]);
  assert.ok(!run([fail('npm test', 'E1'), fail('npm test', 'E1'), { hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: 'a.js' } }, fail('npm test', 'E1')]).hints.some(Boolean));
  assert.ok(!run([fail('npm test', 'E1'), fail('npm test', 'E2'), fail('npm test', 'E3')]).hints.some(Boolean)); assert.ok(run([bash('gh run view', 'wait'), bash('gh run view', 'wait'), bash('gh run view', 'wait')]).hints[2]);
  assert.ok(!run([bash('mkdir a', ''), bash('mkdir a', ''), bash('mkdir a', '')]).hints.some(Boolean));
});
test('changed code counts as unchecked until something is run', () => {
  const edit = { hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: '/p/a.js' } }; assert.deepEqual(run([edit, edit, bash('git status', 'x')]).me.unchecked, ['a.js']); assert.deepEqual(run([edit, bash('npm test', 'ok')]).me.unchecked, []);
  assert.equal(run([{ ...edit, tool_input: { file_path: 'notes.md' } }]).me.unchecked, undefined);
});
test('a project thread shows its title, its step and its question', () => {
  const prompt = '<session-context nonce="1">\nThread title: "Fix the door"\nProject: "My game" (id: `chan_1`)\n</session-context nonce="1"><wake><thread ts="cmsg_9"><message from="human">hi</message>';
  const { me } = run([{ hook_event_name: 'UserPromptSubmit', prompt }, { hook_event_name: 'PreToolUse', tool_name: 'mcp__hearthbot__update_progress_checklist', tool_input: { text: 'Door\n\n✓ Look\n✱ Fix it\n○ Test' } }]);
  assert.equal(me.title, 'Fix the door'); assert.deepEqual(me.place, { id: 'chan_1', name: 'My game' }); assert.equal(me.thread, 'cmsg_9'); assert.deepEqual(me.steps.map((x) => x.s), ['done', 'now', 'next']);
  run([{ hook_event_name: 'PreToolUse', tool_name: 'mcp__hearthbot__request_decision', tool_input: { question: 'Red or blue?' } }, { hook_event_name: 'Stop' }], me); const [room] = people([me], null, 2000); assert.equal(room.people[0].state, 'waiting'); assert.equal(room.people[0].ask, 'Red or blue?');
  run([{ hook_event_name: 'UserPromptSubmit', prompt: '<wake><message from="human">red</message>' }], me); assert.equal(people([me], null, 2000)[0].people[0].state, 'working'); assert.deepEqual(checklist('nothing here'), []);
});
test('helpers come and go with the name of their task', () => {
  const { me } = run([{ hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { description: 'Find pictures' } }, { hook_event_name: 'SubagentStart', agent_id: 'h', agent_type: 'Explore' }, { hook_event_name: 'PreToolUse', agent_id: 'h', tool_name: 'Read', tool_input: { file_path: 'x.png' } }]);
  assert.equal(me.helpers[0].name, 'Find pictures'); assert.equal(me.helpers[0].what, 'x.png'); assert.equal(me.act, 'helper'); run([{ hook_event_name: 'Stop' }], me); assert.equal(people([me], null, 2000)[0].people[0].state, 'working'); run([{ hook_event_name: 'SubagentStop', agent_id: 'h' }], me); assert.equal(me.helpers.length, 0);
});
test('people never claim more than is known', () => {
  const now = 1e12; const list = { at: new Date(now).toISOString(), project: { id: 'chan_1', name: 'G' }, threads: [{ id: 'cse_1', title: 'A', state: 'working', seen: new Date(now).toISOString() }, { id: 'cse_2', title: 'B', state: 'review_ready' }, { id: 'cse_3', title: 'C', state: 'done' }] };
  const at = (t, notes = []) => Object.fromEntries(people(notes, list, t)[0].people.map((p) => [p.id, p.state])); assert.deepEqual(at(now), { cse_1: 'working', cse_2: 'waiting', cse_3: 'done' }); assert.equal(at(now + 3600000).cse_1, 'quiet');
  assert.equal(at(now + 60000, [{ id: 'cse_1', state: 'resting', seen: now + 50000, place: { id: 'project', name: '' } }]).cse_1, 'resting'); assert.equal(people([{ id: 'x', state: 'working', seen: now - 3600000 }], null, now)[0].people[0].state, 'quiet');
});
test('several projects share one page, the one that needs an answer first', () => {
  const now = 1e12; const at = new Date(now).toISOString(); const list = (id, state, more) => ({ at, project: { id: `chan_${id}`, name: id }, threads: [{ id: `cse_${id}`, title: 't', state, seen: at }, ...(more || [])] });
  const rooms = building([list('a', 'done'), list('b', 'blocked', [{ id: 'boss_b', boss: true, state: 'resting', seen: at }]), {}], now); assert.deepEqual(rooms.map((r) => r.name), ['b', 'a']); assert.equal(rooms[0].people[0].boss, true); assert.equal(rooms[0].at, now);
});
test('the watcher works as a program, survives nonsense and shares notes only inside a project', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixels-')); const shared = path.join(dir, 'shared'); fs.mkdirSync(shared); const env = { ...process.env, PIXELS_HOME: path.join(dir, 'home'), PIXELS_SHARED: shared, CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_7', CLAUDE_CODE_PROJECTS_SESSION: '' };
  const send = (e, more) => spawnSync(process.execPath, [WATCH], { input: typeof e === 'string' ? e : JSON.stringify(e), env: { ...env, ...more }, encoding: 'utf8' }); assert.equal(send('not json').status, 0);
  send({ session_id: 's', cwd: '/x/my-game', hook_event_name: 'UserPromptSubmit', prompt: 'make a door' }); assert.equal(fs.existsSync(path.join(shared, 'pixels')), false); const note = () => JSON.parse(fs.readFileSync(path.join(dir, 'home/live/cse_7.json'))); assert.equal(note().place.name, 'my-game'); assert.equal(note().title, 'make a door');
  let last; for (let i = 0; i < 3; i += 1) last = send({ session_id: 's', cwd: '/x', ...fail('npm test', 'E') }, { CLAUDE_CODE_PROJECTS_SESSION: '1' }); assert.match(JSON.parse(last.stdout).hookSpecificOutput.additionalContext, /failed 3 times/);
  const out = JSON.parse(fs.readFileSync(path.join(shared, 'pixels/live/cse_7.json'))); assert.equal(out.runs, undefined);
  execFileSync(process.execPath, [WATCH, '--me', 'My game'], { env }); assert.equal(note().kind, 'coordinator'); fs.rmSync(dir, { recursive: true });
});
test('both languages say the same things, and the plugin is in the marketplace', () => {
  assert.deepEqual(Object.keys(WORDS.ar).sort(), Object.keys(WORDS.en).sort()); for (const k of Object.keys(WORDS.en)) assert.equal(typeof WORDS.ar[k], typeof WORDS.en[k]);
  const market = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin/marketplace.json'))); assert.equal(market.plugins[1].source, './pixels'); assert.match(fs.readFileSync(path.join(ROOT, 'pixels/skills/pixels/SKILL.md'), 'utf8'), /^---\nname: pixels\n/);
});
