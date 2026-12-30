#!/usr/bin/env node
// The tools that connect Claude Code to the village. The village page lives as long as this Claude Code window.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Companies, linksTo } from '../server/village/companies.mjs';
import { words } from '../server/village/hooks.mjs';
import { openVillage } from '../server/village/server.mjs';

const ROOT = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const SHARED = process.env.COMPANY_HOME || process.env.CLAUDE_PLUGIN_DATA || path.join(os.homedir(), '.company-village');
// Opened in the home folder, or in no folder at all: there is no project here, so only the square with all companies is shown
const LOBBY = [os.homedir(), path.parse(ROOT).root].some((d) => path.resolve(d) === path.resolve(ROOT)); const HERE = LOBBY ? path.join(SHARED, 'lobby') : ROOT;
const LINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'village-statusline.mjs');
const WAIT = 20 * 60 * 1000;
const text = { type: 'string' };
const tool = (name, description, properties = {}, required = []) => ({ name, description, inputSchema: { type: 'object', properties, required } });
const STEP = { type: 'object', properties: { id: text, title: { ...text, description: 'Short and simple, in the user\'s language' }, owner: { ...text, description: 'worker id' }, status: { enum: ['backlog', 'in_progress', 'qa', 'done'] }, acceptance: { type: 'array', items: text, description: 'How we know it is done' }, level: { enum: ['hard', 'build', 'easy'], description: 'hard: the most difficult part, small. build: the main work. easy: release, texts, small fixes' }, after: { type: 'array', items: text, description: 'Ids of the steps whose result this step needs. The village draws a cable from their owners to this one.' }, files: { type: 'array', items: text, description: 'Files and folders only this owner changes, such as src/menu/ or index.html' } }, required: ['id', 'title', 'owner'] };
const TOOLS = [
  tool('village_open', 'Open the village for this project in the browser. Call it first.', { browser: { type: 'boolean', description: 'false when the user does not want a new browser tab' } }),
  tool('village_new', 'Make a new, empty project with its own company building, next to the user\'s other companies. Use it when they want to add a project. Returns the links that open Claude Code in its folder.', { name: text, where: { ...text, description: 'Whole path of the folder it goes in. Leave out for the Projects folder in the home folder.' } }, ['name']),
  tool('village_card', 'This company as one small JSON card (floors, people, cables, progress; no file contents, no folder path), for the online square.'),
  tool('village_wait', 'Wait until the user does something in the village: starts a project or writes a message. Returns what they want. If it returns "quiet", nothing happened yet.'),
  tool('village_propose', 'Only after village_wait returned "plan": send the plan you wrote. The user sees it, can change it, and then presses Start.', { size: { enum: ['small', 'medium', 'large'], description: 'How big the work is' }, why: { ...text, description: 'One or two simple sentences for the user: why these steps' }, people: { type: 'array', items: { type: 'object', properties: { worker: { ...text, description: 'id from the list of people' }, job: { ...text, description: 'What this person does here, short' }, model: { enum: ['haiku', 'sonnet', 'opus'] } }, required: ['worker'] } }, steps: { type: 'array', items: STEP } }, ['size', 'why', 'people', 'steps']),
  tool('village_plan', 'Replace the list of steps, for example to add one. Give the ids of steps that stay: they keep their state.', { steps: { type: 'array', items: { ...STEP, required: ['id'] } } }, ['steps']),
  tool('village_step', 'Move one step. in_progress when work starts, qa while it is checked, done only after the check passed.', { id: text, status: { enum: ['backlog', 'in_progress', 'qa', 'done'] }, worker: { ...text, description: 'New owner, when it changes' }, files: { type: 'array', items: text, description: 'Files and folders only this owner may change while the step runs. Others are blocked.' } }, ['id', 'status']),
  tool('village_ask', 'Ask the user a question on a card in the village, and wait for the answer. Use it when a choice is theirs to make.', { worker: { ...text, description: 'Who asks (worker id)' }, question: text, options: { type: 'array', items: text, maxItems: 4, description: 'Up to four short answers. The user can also write their own.' } }, ['worker', 'question']),
  tool('village_say', 'Speak in the name of a worker: to the user, or to another worker.', { worker: text, text, to: { ...text, description: '"user" or a worker id' } }, ['worker', 'text']),
  tool('village_round', 'Only for a comparison: marks the start and the end of a round, so that the village can measure it.', { round: { enum: ['one', 'team'] }, event: { enum: ['start', 'end'] }, open: { ...text, description: 'At the end: the file or address to look at' }, passed: { type: 'number', description: 'At the end: how many checks passed' }, checks: { type: 'number', description: 'At the end: how many checks there were, the same for both rounds' }, note: { ...text, description: 'At the end: one or two simple, honest sentences about the result' } }, ['round', 'event']),
  tool('village_remember', 'Save one lasting fact about this project or how the user likes things. The team reads it at the start of every project.', { text }, ['text']),
  tool('village_result', 'Show the finished work to the user. Call it once, after the checks passed.', { title: text, summary: { ...text, description: 'What was made and how to use it, in simple words. Say honestly what was not tested or is missing.' }, open: { ...text, description: 'What to show: a file in the project such as index.html, or an address such as http://localhost:3000. Leave out when there is nothing to look at.' } }, ['title', 'summary']),
];

let village = null;
async function open() {
  if (village) return village;
  const door = path.join(HERE, '.company', 'village.json');
  try { const old = JSON.parse(fs.readFileSync(door, 'utf8')); process.kill(old.pid, 0); if (old.pid !== process.pid && (await fetch(`http://127.0.0.1:${old.port}/village/`, { signal: AbortSignal.timeout(1500) })).ok) throw new Error('OPEN'); } catch (e) { if (e.message === 'OPEN') throw new Error('The village of this project is already open in another Claude Code window. Tell the user to use that window, or to close it first.'); }
  if (LOBBY) fs.mkdirSync(HERE, { recursive: true });
  village = await openVillage({ root: HERE, shared: SHARED, lobby: LOBBY });
  return village;
}
function browse(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

const MODEL = { haiku: 'haiku', sonnet: 'sonnet', opus: 'opus' };
function job(store) {
  const s = store.state; const rules = [];
  if (s.limit.tokens) rules.push(`Stop limit for the whole team: ${s.limit.tokens.toLocaleString('en')} tokens. Plan for less than that.`);
  if (s.limit.five) rules.push(`Stop limit: this project may use ${s.limit.five}% of the user's 5 hour plan window.`);
  const compare = s.compare ? { compare: 'The user wants a comparison. Follow "Compare" in the /company skill.' } : {};
  return { event: 'start', ...compare, project: s.project.name, idea: s.project.idea, answers: s.project.answers, language: s.project.lang === 'ar' ? 'Arabic. Write everything the user reads in simple Arabic.' : 'English. Write everything the user reads in simple English.',
    team: store.people().map((a) => ({ worker: a.id, name: a.name, job: a.title, building: s.companies[a.companyId]?.name, brief: a.brief, model: MODEL[store.modelOf(a.id)] })), at_the_same_time: s.atOnce, steps: s.plan.stories.map(({ id, title, owner, level, after, acceptance, files }) => ({ id, title, owner, level, after, acceptance, files })), rules, team_memory: store.memory(),
    next: 'Follow "Run the project" in the /company skill.' };
}

/** What Claude needs to write the plan before Start. */
function brief(store) {
  const { payload, extra = {} } = store.state.draft; const all = payload.agents || []; const mine = all.filter((a) => a.enabled !== false);
  return { event: 'plan', idea: extra.goal, answers: extra.answers, language: extra.lang === 'ar' ? 'Arabic' : 'English', grill: { quick: 'At most 2 questions', normal: 'At most 5 questions', deep: 'At most 10 questions', none: 'No questions, decide yourself' }[extra.answers?.grill] || 'At most 5 questions', structure: payload.structure || 'your choice', team: (payload.structure ? mine : all).map((a) => ({ worker: a.id, name: a.name, job: a.title, model: MODEL[a.llmModel] })), team_is: payload.structure ? 'picked by the user, do not add or swap anybody' : 'a list to choose from', team_memory: store.memory(), next: 'Follow "Write the plan" in the /company skill.' };
}

const RUN = {
  async village_open(a) {
    const v = await open(); const s = v.store.state; if (a.browser !== false && !process.env.COMPANY_NO_BROWSER) browse(v.url);
    return { url: v.url, tell_the_user: 'Give them this full link, in case the page did not open by itself.', ...(LOBBY ? { no_project_here: 'This window is not in a project folder. The page shows all companies. The user opens or adds one there, and it starts in its own Claude Code. Do not call village_wait here.' } : {}), project_open: s.phase, plan_usage: s.planUsage ? 'connected' : 'not connected', other_companies: s && v.companies.list().filter((c) => c.root !== ROOT).map((c) => c.name).slice(0, 20), status_line_command: `node "${LINE}"`, unfinished: s.phase === 'running' ? { project: s.project.name, steps: s.plan.stories.map((x) => `${x.id} ${x.status}: ${x.title}`) } : undefined, next: LOBBY ? 'End your turn.' : 'Call village_wait.' };
  },
  async village_new(a) { const c = new Companies(SHARED).create(a.name, a.where); return { name: c.name, folder: c.root, open_in_claude_desktop: linksTo(c.root).desktop, open_in_terminal: linksTo(c.root).terminal, tell_the_user: 'The company is on the square. Give them the Claude Desktop link. It opens a new session in the folder with the command typed in, and they press Enter.' }; },
  async village_card() { const v = await open(); return v.card(); },
  async village_wait(a, signal) {
    if (LOBBY) return { event: 'quiet', next: 'There is no project in this folder. End your turn.' };
    const { store } = await open(); store.state.waiting = true; store.state.resting = false; store.changed('connection');
    const got = await store.until(() => { if (store.state.phase === 'ready') return 'start'; if (store.state.draft?.status === 'asked') return 'plan'; return store.state.inbox.some((m) => !m.delivered && !store.state.agents[m.to]?.run) && 'mail'; }, WAIT, signal);
    store.state.waiting = false;
    if (got === 'plan') { store.state.draft.status = 'reading'; store.changed('draft'); return brief(store); }
    if (got === 'start') { store.state.phase = 'running'; store.changed('plan:update'); return job(store); }
    if (got) return { event: 'message', text: words(store.take((m) => !store.state.agents[m.to]?.run), store) };
    store.changed('connection'); return { event: 'quiet', next: 'Nothing yet. Call village_wait again, at most twice in a row. After that, end your turn and tell the user to write "continue" here when they are ready.' };
  },
  async village_propose(a) { const v = await open(); return { ok: true, people: v.store.propose(a), next: 'Call village_wait. The user looks at the plan now.' }; },
  async village_plan(a) { const v = await open(); return { steps: v.store.setPlan(a.steps || []).map((s) => `${s.id} (${s.owner}): ${s.title}`) }; },
  async village_step(a) { const v = await open(); const s = await v.store.step(a.id, a); const o = v.store.state.agents[s.owner]; return { ok: true, ...(s.up && a.status === 'in_progress' ? { move_up: `This step failed its check ${s.back} times. Start ${o.name} again as a new Agent with model "${v.store.modelOf(o.id)}", and tell them what was tried and what went wrong.` } : a.status === 'in_progress' && o?.last && !o.run ? { same_worker: `${o.name} already knows this project. Continue with them: SendMessage to "${o.last}". Do not start a new Agent.` } : {}), left: v.store.state.plan.stories.filter((x) => x.status !== 'done').map((x) => x.id), step: s.id }; },
  async village_ask(a, signal) {
    const { store } = await open(); const w = store.state.agents[a.worker] || store.lead(); const before = w?.status; if (w) store.touch(w.id, { status: 'blocked' });
    const answer = await store.ask({ kind: 'question', worker: w?.id, text: String(a.question).slice(0, 1000), options: (a.options || []).slice(0, 4).map((o) => ({ id: String(o).slice(0, 200), label: String(o).slice(0, 200) })) }, WAIT, signal);
    if (w) store.touch(w.id, { status: before }); return answer === null ? { answer: null, next: 'The user is away. Choose the safest option that can be changed later, go on, and tell them what you chose with village_say.' } : { answer };
  },
  async village_say(a) { const v = await open(); v.store.say(a.worker, a.text, a.to); return { ok: true }; },
  async village_round(a) { const v = await open(); return { ok: true, round: v.store.round(a.round, a) }; },
  async village_remember(a) { const v = await open(); return { notes: v.store.remember(a.text).length }; },
  async village_result(a) { const v = await open(); v.store.finish(a); return { ok: true, next: 'Tell the user in one or two sentences that it is ready, then call village_wait so they can ask for changes.' }; },
};

const send = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
const calls = new Map();
async function take(m) {
  const { id, method, params = {} } = m;
  if (method === 'initialize') return send({ id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'village', version: '3.1.0' } } });
  if (method === 'tools/list') return send({ id, result: { tools: TOOLS } });
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'notifications/cancelled') return calls.get(params.requestId)?.abort();
  if (method !== 'tools/call') return id === undefined ? undefined : send({ id, error: { code: -32601, message: 'Not here' } });
  const stop = new AbortController(); calls.set(id, stop); const token = params._meta?.progressToken; let n = 0;
  const beat = token === undefined ? null : setInterval(() => send({ method: 'notifications/progress', params: { progressToken: token, progress: n += 1 } }), 30000);
  try {
    if (!Object.hasOwn(RUN, params.name)) throw new Error(`Unknown tool ${params.name}`);
    const out = await RUN[params.name](params.arguments || {}, stop.signal); send({ id, result: { content: [{ type: 'text', text: JSON.stringify(out, null, 1) }] } });
  } catch (e) { send({ id, result: { isError: true, content: [{ type: 'text', text: e.message }] } }); } finally { clearInterval(beat); calls.delete(id); }
  return undefined;
}
const close = () => { village?.close(); process.exit(0); };
readline.createInterface({ input: process.stdin }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch { return; } take(m); }).on('close', close);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, close);
