// What the village knows about one project. Everything here comes from the person or from Claude Code, never made up.
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { inside } from './risk.mjs';
import { SavePoints } from './saves.mjs';
import { DEPARTMENTS, MAX_FLOORS, linksOf, stronger, wrongModels } from '../../public/village/structure.js';
import { CORE_ROLES, HIRE_ROLE_PRESETS } from '../roles.mjs';

export const MAX_PEOPLE = 20;
const TIER = (m = '') => (/carbon|opus|strong/i.test(m) ? 'opus' : /neon|sonnet|balanced/i.test(m) ? 'sonnet' : 'haiku');
const now = () => new Date().toISOString();
const id = (p) => `${p}-${randomUUID().slice(0, 8)}`;
const cut = (s, n) => String(s ?? '').slice(0, n);
const slug = (s) => cut(String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), 24);
const zero = () => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0, toolCalls: 0, starts: 0 });
const RESERVE = { steps: 8, ms: 5 * 60 * 1000 }; // what a person may still do after Stop, to save their work
const tidy = (f) => { const t = path.posix.normalize(String(f).replace(/\\/g, '/')).replace(/^\.\//, ''); return process.platform === 'win32' ? t.toLowerCase() : t; };
/** Does this file belong to "src/", "index.html" or "src/*.css"? */
export function covers(pattern, file) {
  const p = tidy(pattern).replace(/\/(\*\*)?$/, '').replace(/\/\*\*\/\*$/, ''); const f = tidy(file); if (!p || p === '.' || p === '**') return true;
  if (!p.includes('*')) return f === p || f.startsWith(`${p}/`);
  return new RegExp(`^${p.split(/(\*\*\/?|\*)/).map((x) => (x === '*' ? '[^/]*' : x.startsWith('**') ? '.*' : x.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))).join('')}(/|$)`).test(f);
}
const LEVELS = ['hard', 'build', 'easy'];
const STATUSES = ['backlog', 'in_progress', 'qa', 'done'];

function hq() {
  return { id: 'main-hq', name: DEPARTMENTS.product_hq.label, purpose: '', template: 'product_hq', plotIndex: 0 };
}

export class VillageStore extends EventEmitter {
  constructor(root, shared) {
    super(); this.setMaxListeners(0);
    this.root = root; this.dir = path.join(root, '.company'); this.shared = shared || this.dir;
    this.file = path.join(this.dir, 'state.json');
    this.state = { ...this.fresh(), ...this.load() }; this.saves = new SavePoints(root, this.dir); this.locks = new Map();
    Object.assign(this.state, { connected: false, waiting: false }); this.state.questions = [];
    if (this.state.draft?.status === 'reading') this.state.draft.status = 'asked';
    for (const a of this.people()) { a.run = null; a.last = null; a.starting = 0; if (a.status !== 'waiting') a.status = 'idle'; }
    for (const m of this.state.inbox) if (m.delivered) m.old = true;
  }

  fresh(keep = {}) {
    return { version: 1, mode: 'live', phase: 'empty', lighting: 'day', maxWorkers: MAX_PEOPLE, project: { name: path.basename(this.root), idea: '', lang: 'en' },
      companies: { 'main-hq': hq() }, agents: {}, plan: { stories: [] }, archivedUsage: [], directChats: {}, boardMessages: [], inbox: [], questions: [], files: {}, result: null,
      limit: { tokens: 0, five: 0 }, allowed: [], spentFive: 0, stopped: null, reads: {}, sentBack: 0, points: [], undone: null, compare: null, draft: null, talks: {}, structure: '', atOnce: 1, since: now(), ask: { delete: true, install: true, online: true, outside: true }, planUsage: null, trouble: null, ...keep };
  }

  load() { try { const s = JSON.parse(fs.readFileSync(this.file, 'utf8')); return s.version === 1 ? s : null; } catch { return null; } }

  save() {
    fs.mkdirSync(this.dir, { recursive: true });
    const ignore = path.join(this.dir, '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '# The team notes in memory.md can be shared. The rest stays on this computer.\nstate.json\nstate.json.tmp\nvillage.json\nsaves/\n.gitignore\n');
    else if (!this.checked) { const had = fs.readFileSync(ignore, 'utf8'); if (!/^saves\/$/m.test(had)) fs.appendFileSync(ignore, `${had.endsWith('\n') ? '' : '\n'}saves/\n`); } this.checked = true;
    fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.state)); fs.renameSync(`${this.file}.tmp`, this.file);
  }

  changed(type, payload = {}) {
    this.emit('event', { type, payload });
    this.saving ||= setTimeout(() => { this.saving = null; try { this.save(); } catch { /* read only folder */ } }, 300);
    this.saving.unref?.();
  }

  close() { clearTimeout(this.saving); try { this.save(); } catch { /* read only folder */ } }

  snapshot() {
    const { inbox, reads, ...rest } = this.state;
    return { ...rest, receipt: this.receipt(), savesOff: this.saves.off, quiet: this.quiet(), waitingWords: inbox.filter((m) => !m.delivered).length, memory: this.memory(), teams: this.teams(), companyTemplates: DEPARTMENTS, rolePresets: HIRE_ROLE_PRESETS, buildingSlots: MAX_FLOORS, links: linksOf(this.state) };
  }

  people() { return Object.values(this.state.agents); }
  person(who) { const a = this.state.agents[who]; if (!a) throw new Error(`Nobody called "${who}" works here. People: ${Object.keys(this.state.agents).join(', ') || 'none yet'}`); return a; }
  /** The person who speaks for Claude Code itself. */
  lead() { return this.state.agents.pm || this.people()[0] || null; }
  total() { return [...this.people().map((a) => a.usage), ...this.state.archivedUsage].reduce((n, u) => n + (u.totalTokens || 0), 0); }

  news(from, k, more = {}) {
    const m = { id: id('n'), from: from || this.lead()?.id || 'pm', k, ts: now(), ...more };
    this.state.boardMessages.unshift(m); this.state.boardMessages.length = Math.min(this.state.boardMessages.length, 200);
    this.changed('board:post', { message: m }); return m;
  }

  // ---------- people and buildings ----------
  makePerson(p) {
    const preset = HIRE_ROLE_PRESETS[p.rolePreset]; const core = CORE_ROLES.find?.((r) => r.id === p.id);
    const title = cut(p.title || core?.title || preset?.label || 'Helper', 60);
    return { id: p.id, name: cut(p.name || core?.name || title, 24), title, rolePreset: preset ? p.rolePreset : 'specialist', companyId: this.state.companies[p.companyId] ? p.companyId : 'main-hq',
      llmModel: TIER(p.llmModel), pick: TIER(p.llmModel), brief: cut(p.brief, 300), last: null, starting: 0, status: 'idle', act: null, currentActivity: '', activeFile: '', screenTitle: '', screenLines: [], paused: false, run: null, usage: zero() };
  }

  /** Opens a floor for a department. */
  openHouse({ template, name, id: want } = {}) {
    const t = Object.hasOwn(DEPARTMENTS, template) && DEPARTMENTS[template]; if (!t) throw new Error('No such department');
    const used = new Set(Object.values(this.state.companies).map((c) => c.plotIndex)); const floor = Array.from({ length: MAX_FLOORS }, (_, i) => i).find((i) => !used.has(i));
    if (floor === undefined) throw new Error(`A company has room for ${MAX_FLOORS} floors`);
    let key = want || slug(name || t.label) || id('house'); while (this.state.companies[key]) key = id('house');
    this.state.companies[key] = { id: key, name: cut(name || t.label, 60), purpose: '', template, plotIndex: floor };
    this.changed('company:created', { company: this.state.companies[key] }); return key;
  }

  closeHouse(key) {
    if (key === 'main-hq' || !this.state.companies[key]) return;
    for (const a of this.people()) if (a.companyId === key) this.letGo(a.id);
    delete this.state.companies[key]; this.changed('company:removed', { companyId: key });
  }

  hire(p, tell = true) {
    if (this.people().length >= MAX_PEOPLE) throw new Error('The team is full');
    let key = p.id || slug(p.name) || id('p'); while (this.state.agents[key]) key = `${slug(p.name) || 'p'}-${randomUUID().slice(0, 4)}`;
    const a = this.makePerson({ ...p, id: key }); this.state.agents[key] = a;
    if (tell) { this.news(key, 'joined'); if (this.running()) this.write(null, `The user hired a new worker: ${a.name} (id ${a.id}), ${a.title}. First job: ${a.brief || 'you decide'}. Start this worker when their job is useful.`); }
    this.changed('agent:spawn', { agent: a }); return a;
  }

  letGo(who) {
    const a = this.state.agents[who]; if (!a) return;
    if (a.usage.totalTokens) this.state.archivedUsage.push({ agentId: a.id, name: a.name, llmModel: a.llmModel, companyId: a.companyId, ...a.usage });
    delete this.state.agents[who]; (this.gone ||= new Map()).set(a.run, a.name);
    if (this.running()) this.write(null, `The user let ${a.name} (id ${who}) go. Do not give them more work. Move their open steps to someone else.`);
    this.changed('agent:remove', { agentId: who });
  }

  move(who, where) { const a = this.person(who); if (this.state.companies[where]) a.companyId = where; this.changed('agent:update', { agent: a }); }

  touch(who, patch) {
    const a = this.state.agents[who]; if (!a) return; Object.assign(a, patch); this.changed('agent:update', { agent: a });
  }

  pause(who, on) {
    const a = this.person(who); a.paused = on; a.status = on ? 'waiting' : a.run ? 'working' : 'idle';
    this.changed('agent:update', { agent: a });
  }

  // ---------- project ----------
  running() { return this.state.phase === 'ready' || this.state.phase === 'running'; }

  /** The person wants a plan. Claude reads the project first and writes the real steps. */
  askPlan({ payload, extra } = {}) {
    if (this.people().some((a) => a.run)) throw new Error('The team is still working');
    this.state.draft = { status: 'asked', payload, extra, ts: now() }; this.changed('draft');
  }

  dropPlan() { this.state.draft = null; this.changed('draft'); }

  /** Claude's plan: who is needed, and real steps. The person can still change all of it. */
  propose({ size, why, people = [], steps = [] }) {
    const d = this.state.draft; if (!d) throw new Error('The user is not waiting for a plan any more. Call village_wait.');
    const all = d.payload.agents || []; const known = new Map(all.map((a) => [a.id, a])); const bad = [...people.map((p) => p.worker), ...steps.map((s) => s.owner)].filter((x) => !known.has(x));
    if (bad.length) throw new Error(`Not in the list of people: ${[...new Set(bad)].join(', ')}. You can choose from: ${[...known.keys()].join(', ')}.`);
    if (!steps.length) throw new Error('The plan needs at least one step');
    const mine = all.filter((a) => a.enabled !== false).map((a) => a.id); const picked = d.payload.structure && new Set(['pm', ...mine]); // the person chose exactly these people
    const extra = picked && [...new Set([...people.map((p) => p.worker), ...steps.map((s) => s.owner)])].filter((x) => !picked.has(x)); if (extra?.length) throw new Error(`The user picked this team: ${mine.join(', ')}. Do not add ${extra.join(', ')}. If the team does not fit, say so in "why", and the user can change it.`);
    const idle = picked && mine.filter((x) => x !== 'pm' && !steps.some((s) => s.owner === x)); if (idle?.length) throw new Error(`The user picked ${idle.join(', ')} too. Give everyone at least one step.`);
    const model = (id) => id !== 'pm' && ((!picked && TIER(people.find((p) => p.worker === id)?.model || known.get(id).llmModel)) || TIER(known.get(id).llmModel)); const wrong = wrongModels(steps, model); if (wrong.length && !this.told) { this.told = true; throw new Error(`This plan would waste usage: ${wrong.join(' ')}`); } this.told = false;
    const on = new Map(people.map((p) => [p.worker, p])); for (const s of steps) if (!on.has(s.owner)) on.set(s.owner, {});
    const agents = all.map((a) => { const p = on.get(a.id); return { ...a, enabled: a.id === 'pm' || !!p, ...(p?.job ? { brief: cut(p.job, 300) } : {}), ...(p?.model && !picked ? { llmModel: TIER(p.model) } : {}) }; });
    const ids = steps.map((s, i) => cut(s.id || `S${i + 1}`, 20)); const open = new Set(agents.filter((a) => a.enabled).map((a) => a.companyId));
    d.payload = { ...d.payload, agents, departments: (d.payload.departments || []).map((x) => ({ ...x, enabled: x.id === 'main-hq' || open.has(x.id) })), stories: steps.slice(0, 40).map((s, i) => ({ id: cut(s.id || `S${i + 1}`, 20), title: cut(s.title, 160), owner: s.owner, level: LEVELS.includes(s.level) ? s.level : 'build', after: (s.after || []).filter((x) => ids.includes(x)).slice(0, 6), status: 'backlog', acceptance: (s.acceptance || []).slice(0, 6).map((t) => cut(t, 160)), files: (s.files || []).slice(0, 30).map((f) => cut(f, 200)) })) };
    Object.assign(d, { status: 'ready', size: cut(size, 20), why: cut(why, 400) }); this.changed('draft'); return on.size;
  }

  start(plan, extra = {}) {
    const s = this.fresh({ connected: this.state.connected, waiting: this.state.waiting, resting: this.state.resting, planUsage: this.state.planUsage, lighting: this.state.lighting, since: this.state.since || now(), structure: cut(plan.structure, 20), atOnce: Math.max(1, Math.min(3, Number(extra.atOnce) || 1)) });
    s.project = { name: cut(plan.projectName, 60), idea: cut(plan.mission || extra.goal, 2000), lang: extra.lang === 'ar' ? 'ar' : 'en', answers: extra.answers || {}, startedAt: now() };
    s.limit = this.cleanLimit(extra.limit); s.ask = { ...s.ask, ...this.cleanAsk(extra.ask) };
    this.state = s; this.locks.clear();
    if (extra.compare) s.compare = { rounds: {} };
    for (const d of plan.departments || []) if (d.enabled !== false && d.id !== 'main-hq') this.openHouse({ template: d.template, name: d.name, id: d.id });
    for (const a of (plan.agents || []).filter((x) => x.enabled !== false).slice(0, MAX_PEOPLE)) s.agents[a.id] = this.makePerson(a);
    if (!this.people().length) throw new Error('A team needs at least one person');
    s.plan.stories = (plan.stories || []).slice(0, 40).map((x, i) => this.cleanStep(x, i));
    if (s.compare) { const best = ['opus', 'sonnet', 'haiku'].find((m) => this.people().some((a) => a.id !== 'pm' && a.llmModel === m)) || 'sonnet'; s.agents.solo = this.makePerson({ id: 'solo', name: 'Sam', title: 'One agent', rolePreset: 'worker', companyId: 'main-hq', llmModel: best, brief: 'Builds the whole idea alone, for the comparison' }); }
    s.phase = 'ready'; this.news(null, 'started');
    this.changed('project:start');
  }

  cleanStep(x, i) {
    return { id: cut(x.id || `S${i + 1}`, 20), title: cut(x.title, 160), status: STATUSES.includes(x.status) ? x.status : 'backlog', owner: this.state.agents[x.owner] ? x.owner : this.lead()?.id, companyId: 'main-hq', level: LEVELS.includes(x.level) ? x.level : 'build', after: (Array.isArray(x.after) ? x.after : []).slice(0, 6).map((t) => cut(t, 20)), back: Number(x.back) || 0, up: x.up || null, files: (x.files || []).slice(0, 30).map((t) => cut(t, 200)), acceptance: (x.acceptance || []).slice(0, 6).map((t) => cut(t, 160)) };
  }

  cleanLimit(l = {}) { const n = (v, max) => Math.max(0, Math.min(max, Number(v) || 0)); return { tokens: n(l.tokens, 1e9), five: n(l.five, 1000) }; }
  cleanAsk(a = {}) { return Object.fromEntries(['delete', 'install', 'online', 'outside'].filter((k) => typeof a[k] === 'boolean').map((k) => [k, a[k]])); }

  setRules({ limit, ask }) {
    if (limit) { this.state.limit = this.cleanLimit(limit); this.state.stopped = null; } if (ask) Object.assign(this.state.ask, this.cleanAsk(ask)); this.changed('rules');
  }

  /** Steps that stay keep what they were, also when only their id is given. */
  setPlan(steps) {
    const old = new Map(this.state.plan.stories.map((s) => [s.id, s])); this.state.plan.stories = steps.slice(0, 40).map((x, i) => this.cleanStep({ ...old.get(x.id), ...x }, i)); this.changed('plan:update'); return this.state.plan.stories;
  }

  async step(key, { status, worker, files }) {
    const s = this.state.plan.stories.find((x) => x.id === key); if (!s) throw new Error(`No step ${key}. Steps: ${this.state.plan.stories.map((x) => x.id).join(', ')}`);
    const owner = worker && this.state.agents[worker] ? worker : s.owner; const own = files ? files.slice(0, 30).map((t) => cut(t, 200)) : s.files || [];
    if (status === 'in_progress') {
      for (const o of this.state.plan.stories) if (o !== s && o.status === 'in_progress' && o.owner !== owner && this.busy(o.owner)) { const both = own.find((f) => (o.files || []).some((g) => covers(g, f) || covers(f, g))); if (both) throw new Error(`${both} belongs to ${this.state.agents[o.owner].name} until step ${o.id} is done. Give this step other files, or start it later.`); }
      if (s.status === 'backlog') {
        const sha = await this.saves.save(`before ${s.id}: ${s.title}`);
        if (sha) { this.state.points = [...this.state.points.filter((p) => p.step !== s.id), { step: s.id, sha, ts: now() }].slice(-60); this.state.undone = null; }
      } else if (s.status !== 'in_progress') { this.state.sentBack += 1; s.back = (s.back || 0) + 1; const m = this.state.agents[owner]; if (s.back >= 2 && m && owner !== this.lead()?.id) s.up = stronger(m.llmModel); }
      this.resume();
    }
    s.owner = owner; s.files = own;
    if (STATUSES.includes(status) && status !== s.status) {
      s.status = status; if (status !== 'backlog') { const k = { in_progress: 'start', qa: 'check', done: 'done' }[status]; this.news(s.owner, 'step', { step: k, storyId: s.id }); this.changed('agent:handoff', { from: s.owner, to: s.owner, storyId: s.id, step: k }); }
    }
    this.changed('plan:update'); return s;
  }

  /** The AI this person works with. A step that failed its check twice may use the next stronger one. */
  modelOf(who) { const a = this.person(who); return this.state.plan.stories.find((s) => s.owner === who && s.status === 'in_progress' && s.up)?.up || a.pick || a.llmModel; }
  working() { return this.people().filter((a) => a.id !== this.lead()?.id && this.busy(a.id)); }

  /** The person asked for a change after the result: the project is running again, with all its rules. */
  resume() { if (this.state.phase === 'finished') { this.state.phase = 'running'; this.changed('plan:update'); } }
  /** The rules count from Start until the next project, also after the result was shown. */
  active() { return this.state.phase === 'running' || this.state.phase === 'finished'; }

  // ---------- who may change which file ----------
  busy(who) { const a = this.state.agents[who]; return !!a && (!!a.run || Date.now() - (a.starting || 0) < 120000); }
  /** Returns the person this file belongs to right now, or null after giving it to `who`. */
  claim(who, file) {
    const f = tidy(path.relative(this.root, file)); const lead = this.lead()?.id;
    // The lead may repair a waiting step. Another worker may not, until it is done
    const step = this.state.plan.stories.find((s) => ['in_progress', 'qa'].includes(s.status) && s.owner !== who && (this.busy(s.owner) || (who && who !== lead)) && (s.files || []).some((p) => covers(p, f)));
    const mine = this.state.plan.stories.some((s) => s.status === 'in_progress' && s.owner === who && (s.files || []).some((p) => covers(p, f)));
    if (step && !mine) return this.state.agents[step.owner];
    const has = this.locks.get(f); if (has && has !== who && this.busy(has)) return this.state.agents[has];
    if (who && who !== lead) this.locks.set(f, who); return null;
  }

  release(who) { for (const [f, w] of this.locks) if (w === who) this.locks.delete(f); }

  // ---------- the limit ----------
  /** The plan bar moved. Only what was used since Start counts for this project. */
  planUse(next) {
    const last = this.state.planUsage; this.state.planUsage = next;
    if (this.active() && next.five != null) {
      const same = last && last.five != null && Math.abs(last.fiveReset - next.fiveReset) < 120;
      if (same) this.state.spentFive += Math.max(0, next.five - last.five); else if (last && last.fiveReset < next.fiveReset && Date.parse(this.state.project.startedAt) / 1000 < last.fiveReset) this.state.spentFive += next.five;
    }
    this.changed('usage:plan');
  }

  stop() { this.state.stopped = { ts: Date.now(), used: {} }; this.changed('rules'); }
  go() { if (this.state.stopped) { this.state.stopped = null; this.changed('rules'); } }
  /** After Stop, everybody may still save what they have. Returns how many saves are left. */
  reserve(who) { const s = this.state.stopped; if (!s || Date.now() - s.ts > RESERVE.ms) return 0; const n = s.used[who] || 0; if (n >= RESERVE.steps) return 0; s.used[who] = n + 1; return RESERVE.steps - n; }

  // ---------- receipt ----------
  read(who, file) { if (!who || !inside(this.root, file)) return; const f = path.relative(this.root, path.resolve(this.root, file)); const r = this.state.reads; if (!r[f] && Object.keys(r).length > 2000) return; (r[f] ||= {})[who] = (r[f][who] || 0) + 1; }

  receipt() {
    const s = this.state; const all = [...this.people().map((a) => ({ id: a.id, name: a.name, model: a.llmModel, ...a.usage })), ...s.archivedUsage.map((a) => ({ id: a.agentId, name: a.name, model: a.llmModel, left: true, ...a }))].filter((a) => a.totalTokens);
    const sum = (k) => all.reduce((n, a) => n + (a[k] || 0), 0); const end = s.phase === 'finished' && s.result ? Date.parse(s.result.ts) : Date.now(); const lead = this.lead()?.id;
    return { tokens: sum('totalTokens'), again: sum('cacheReadTokens'), five: s.planUsage ? Math.round(s.spentFive * 10) / 10 : null, minutes: s.project.startedAt ? Math.max(1, Math.round((end - Date.parse(s.project.startedAt)) / 60000)) : 0,
      leading: all.filter((a) => a.id === lead).reduce((n, a) => n + a.totalTokens, 0), sharedFiles: Object.values(s.reads).filter((r) => Object.keys(r).length > 1).length, sentBack: s.sentBack, freshStarts: all.reduce((n, a) => n + Math.max(0, (a.starts || 0) - 1), 0),
      people: all.map(({ id: who, name, model, totalTokens, starts, left }) => ({ id: who, name, model, tokens: totalTokens, starts: starts || 0, left })).sort((a, b) => b.tokens - a.tokens) };
  }

  // ---------- one agent or the team ----------
  round(which, { event, open, passed, checks, note }) {
    const c = this.state.compare; if (!c) throw new Error('This project has no comparison'); if (!['one', 'team'].includes(which)) throw new Error('round is "one" or "team"');
    if (event === 'start') { if (Object.entries(c.rounds).some(([k, r]) => k !== which && !r.done)) throw new Error('End the other round first'); c.rounds[which] = { from: this.total(), fiveFrom: this.state.spentFive, startedAt: Date.now(), done: false }; } else {
      const r = c.rounds[which]; if (!r) throw new Error('This round was not started');
      Object.assign(r, { done: true, tokens: this.total() - r.from, five: this.state.planUsage ? Math.round((this.state.spentFive - r.fiveFrom) * 10) / 10 : null, minutes: Math.max(1, Math.round((Date.now() - r.startedAt) / 60000)), open: cut(open, 500), passed: Math.max(0, Number(passed) || 0), checks: Math.max(0, Number(checks) || 0), note: cut(note, 600) });
    }
    this.changed('compare'); return c.rounds[which];
  }

  // ---------- take a step back ----------
  /** Nobody is working, so files can be put back safely. */
  quiet() { return !this.people().some((a) => a.run || this.busy(a.id)) && (!this.state.connected || !!this.state.waiting || !!this.state.resting); }

  async undo(key) {
    if (!this.quiet()) throw new Error('The team is still working'); const i = this.state.points.findIndex((p) => p.step === key); if (i < 0) throw new Error('No save point for this step');
    const point = this.state.points[i]; const gone = this.state.points.slice(i); const names = gone.map((p) => this.state.plan.stories.find((s) => s.id === p.step)).filter(Boolean);
    const { now: before, files } = await this.saves.back(point.sha);
    this.state.undone = { sha: before, points: this.state.points, steps: names.map((s) => ({ id: s.id, status: s.status })), ts: now() }; this.state.points = this.state.points.slice(0, i);
    for (const s of names) s.status = 'backlog'; for (const f of Object.keys(this.state.files)) if (!fs.existsSync(path.join(this.root, f))) delete this.state.files[f];
    this.news(null, 'undone', { text: names.map((s) => s.title).join(', ') });
    this.write(null, `The user took back these steps: ${names.map((s) => `${s.id} (${s.title})`).join(', ')}. The files are as they were before. Do not do them again by yourself. Ask with village_ask what they want instead.`); this.changed('plan:update'); return files;
  }

  async redo() {
    const u = this.state.undone; if (!u) throw new Error('Nothing to bring back'); if (!this.quiet()) throw new Error('The team is still working');
    await this.saves.back(u.sha); this.state.undone = null; this.state.points = u.points; for (const x of u.steps) { const s = this.state.plan.stories.find((y) => y.id === x.id); if (s) s.status = x.status; }
    this.news(null, 'redone'); this.write(null, 'The user brought the steps back that they had taken back. The files are as they were after those steps.'); this.changed('plan:update');
  }

  finish({ title, summary, open }) {
    this.state.result = { title: cut(title, 80), summary: cut(summary, 3000), open: cut(open, 500), ts: now() };
    this.state.phase = 'finished'; for (const a of this.people()) if (!a.run) a.status = 'waiting';
    this.news(null, 'finished'); this.changed('plan:update', { finished: true });
  }

  // ---------- talking ----------
  /** Leave a message for Claude Code. `to` is a person, or null for the one leading the team. */
  write(to, text, more = {}) { const m = { id: id('m'), to, text: cut(text, 2000), ts: now(), delivered: false, ...more }; this.state.inbox.push(m); this.state.inbox = this.state.inbox.filter((x) => !x.delivered || !x.old).slice(-200); this.changed('inbox'); return m; }

  take(match) {
    const list = this.state.inbox.filter((m) => !m.delivered && match(m));
    for (const m of list) { m.delivered = true; const c = (this.state.directChats[m.to] || []).find((x) => x.inbox === m.id); if (c) c.deliveryStatus = 'read'; }
    if (list.length) this.changed('inbox'); return list;
  }

  chat(who, sender, text, more = {}) {
    const a = this.person(who); const m = { id: id('c'), sender, text: cut(text, 4000), ts: now(), ...more };
    const list = (this.state.directChats[a.id] ||= []); list.push(m); if (list.length > 100) list.shift();
    this.changed('chat:message', { agentId: a.id, message: m }); return m;
  }

  tell(who, text) { const a = this.person(who); this.go(); const m = this.write(a.id, text, { chat: true }); this.chat(a.id, 'user', text, { deliveryStatus: 'sent', inbox: m.id }); }

  say(who, text, to) {
    const a = this.person(who);
    if (to && to !== 'user' && this.state.agents[to]) { this.state.talks[`${a.id}|${to}`] = Date.now(); this.news(a.id, 'say', { text: cut(text, 400), to }); this.changed('agent:handoff', { from: a.id, to, text: cut(text, 120) }); } else { this.chat(a.id, 'agent', text); this.news(a.id, 'say', { text: cut(text, 400) }); this.changed('speak', { agentId: a.id, text: cut(text, 120) }); }
  }

  // ---------- questions for the person ----------
  /** Puts a card in the village and waits. Gives back the chosen id, or null when nobody answered in time. */
  ask(q, ms, signal) {
    const card = { id: id('q'), ts: now(), ...q }; this.state.questions.push(card);
    this.news(card.worker, 'asked', { text: cut(card.text, 200), kind: card.kind }); this.changed('question', { question: card });
    return new Promise((resolve) => {
      const done = (answer) => {
        clearTimeout(timer); this.off(card.id, done); signal?.removeEventListener('abort', gone);
        this.state.questions = this.state.questions.filter((x) => x !== card); this.changed('question:closed', { id: card.id, answer }); resolve(answer);
      };
      const gone = () => done(null); const timer = setTimeout(gone, ms);
      this.on(card.id, done); if (signal?.aborted) gone(); else signal?.addEventListener('abort', gone);
    });
  }

  answer(key, answer) { if (!this.state.questions.some((q) => q.id === key)) return false; this.emit(key, cut(answer, 2000)); return true; }

  /** Waits until `ready()` gives something, looking again after every change. */
  until(ready, ms, signal) {
    return new Promise((resolve) => {
      const look = () => { const v = ready(); if (v) end(v); }; const end = (v) => { clearTimeout(timer); this.off('event', look); signal?.removeEventListener('abort', stop); resolve(v); };
      const stop = () => end(null); const timer = setTimeout(stop, ms);
      this.on('event', look); signal?.addEventListener('abort', stop); if (signal?.aborted) stop(); else look();
    });
  }

  // ---------- memory and ready made teams ----------
  memory() { try { return fs.readFileSync(path.join(this.dir, 'memory.md'), 'utf8').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)); } catch { return []; } }

  setMemory(list) {
    const notes = [...new Set(list.map((t) => cut(String(t).replace(/\s+/g, ' ').trim(), 400)).filter(Boolean))].slice(-60);
    fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, 'memory.md'), `# What the team remembers about this project\n\n${notes.map((t) => `- ${t}\n`).join('')}`);
    this.changed('memory'); return notes;
  }

  remember(text) { this.news(null, 'learned', { text: cut(text, 400) }); return this.setMemory([...this.memory(), text]); }
  teams() { try { return JSON.parse(fs.readFileSync(path.join(this.shared, 'teams.json'), 'utf8')); } catch { return []; } }
  setTeams(list) { fs.mkdirSync(this.shared, { recursive: true }); fs.writeFileSync(path.join(this.shared, 'teams.json'), JSON.stringify(list.slice(0, 20))); this.changed('teams'); }
}
