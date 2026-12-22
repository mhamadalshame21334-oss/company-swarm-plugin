// What the village knows about one project. Everything here comes from the person or from Claude Code, never made up.
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { BUILDING_SLOTS, COMPANY_TEMPLATES, CORE_ROLES, HIRE_ROLE_PRESETS } from '../roles.mjs';

export const MAX_PEOPLE = 20;
const TIER = (m = '') => (/carbon|opus|strong/i.test(m) ? 'opus' : /neon|sonnet|balanced/i.test(m) ? 'sonnet' : 'haiku');
const now = () => new Date().toISOString();
const id = (p) => `${p}-${randomUUID().slice(0, 8)}`;
const cut = (s, n) => String(s ?? '').slice(0, n);
const slug = (s) => cut(String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), 24);
const zero = () => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0, toolCalls: 0 });
const STATUSES = ['backlog', 'in_progress', 'qa', 'done'];

function hq() {
  const t = COMPANY_TEMPLATES.product_hq;
  return { id: 'main-hq', name: t.label, purpose: t.defaultPurpose, template: 'product_hq', archStyle: t.archStyle, plotIndex: 0 };
}

export class VillageStore extends EventEmitter {
  constructor(root, shared) {
    super(); this.setMaxListeners(0);
    this.root = root; this.dir = path.join(root, '.company'); this.shared = shared || this.dir;
    this.file = path.join(this.dir, 'state.json');
    this.state = this.load() || this.fresh();
    Object.assign(this.state, { connected: false, waiting: false }); this.state.questions = [];
    for (const a of this.people()) { a.run = null; if (a.status !== 'waiting') a.status = 'idle'; }
    for (const m of this.state.inbox) if (m.delivered) m.old = true;
  }

  fresh(keep = {}) {
    return { version: 1, mode: 'live', phase: 'empty', lighting: 'day', maxWorkers: MAX_PEOPLE, project: { name: path.basename(this.root), idea: '', lang: 'en' },
      companies: { 'main-hq': hq() }, agents: {}, plan: { stories: [] }, archivedUsage: [], directChats: {}, boardMessages: [], inbox: [], questions: [], files: {}, result: null,
      limit: { tokens: 0, five: 0 }, ask: { delete: true, install: true, online: true, outside: true }, planUsage: null, trouble: null, ...keep };
  }

  load() { try { const s = JSON.parse(fs.readFileSync(this.file, 'utf8')); return s.version === 1 ? s : null; } catch { return null; } }

  save() {
    fs.mkdirSync(this.dir, { recursive: true });
    const ignore = path.join(this.dir, '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '# The team notes in memory.md can be shared. The rest stays on this computer.\nstate.json\nstate.json.tmp\nvillage.json\n.gitignore\n');
    fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.state)); fs.renameSync(`${this.file}.tmp`, this.file);
  }

  changed(type, payload = {}) {
    this.emit('event', { type, payload });
    this.saving ||= setTimeout(() => { this.saving = null; try { this.save(); } catch { /* read only folder */ } }, 300);
    this.saving.unref?.();
  }

  close() { clearTimeout(this.saving); try { this.save(); } catch { /* read only folder */ } }

  snapshot() {
    const { inbox, ...rest } = this.state;
    return { ...rest, waitingWords: inbox.filter((m) => !m.delivered).length, memory: this.memory(), teams: this.teams(), companyTemplates: COMPANY_TEMPLATES, rolePresets: HIRE_ROLE_PRESETS, buildingSlots: BUILDING_SLOTS };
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
      llmModel: TIER(p.llmModel), brief: cut(p.brief, 300), status: 'idle', act: null, currentActivity: '', activeFile: '', screenTitle: '', screenLines: [], paused: false, run: null, usage: zero() };
  }

  openHouse({ template, name, id: want, spawnStarterTeam } = {}) {
    const t = COMPANY_TEMPLATES[template]; if (!t) throw new Error('No such building');
    const used = new Set(Object.values(this.state.companies).map((c) => c.plotIndex)); const plot = BUILDING_SLOTS.find((s) => !used.has(s.index));
    if (!plot) throw new Error('All 6 plots are used');
    let key = want || slug(name || t.label) || id('house'); while (this.state.companies[key]) key = id('house');
    this.state.companies[key] = { id: key, name: cut(name || t.label, 60), purpose: t.defaultPurpose, template, archStyle: t.archStyle, plotIndex: plot.index };
    if (spawnStarterTeam) for (const p of t.starterTeam) if (this.people().length < MAX_PEOPLE) this.hire({ ...p, id: undefined, companyId: key, brief: p.activity }, false);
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

  start(plan, extra = {}) {
    const s = this.fresh({ connected: this.state.connected, waiting: this.state.waiting, resting: this.state.resting, planUsage: this.state.planUsage, lighting: this.state.lighting });
    s.project = { name: cut(plan.projectName, 60), idea: cut(plan.mission || extra.goal, 2000), lang: extra.lang === 'ar' ? 'ar' : 'en', answers: extra.answers || {}, startedAt: now() };
    s.limit = this.cleanLimit(extra.limit); s.ask = { ...s.ask, ...this.cleanAsk(extra.ask) };
    this.state = s;
    for (const d of plan.departments || []) if (d.enabled !== false && d.id !== 'main-hq') this.openHouse({ template: d.template, name: d.name, id: d.id });
    for (const a of (plan.agents || []).filter((x) => x.enabled !== false).slice(0, MAX_PEOPLE)) s.agents[a.id] = this.makePerson(a);
    if (!this.people().length) throw new Error('A team needs at least one person');
    s.plan.stories = (plan.stories || []).slice(0, 40).map((x, i) => this.cleanStep(x, i));
    s.phase = 'ready'; this.news(null, 'started');
    this.changed('project:start');
  }

  cleanStep(x, i) {
    return { id: cut(x.id || `S${i + 1}`, 20), title: cut(x.title, 160), status: STATUSES.includes(x.status) ? x.status : 'backlog', owner: this.state.agents[x.owner] ? x.owner : this.lead()?.id, companyId: 'main-hq', acceptance: (x.acceptance || []).slice(0, 6).map((t) => cut(t, 160)) };
  }

  cleanLimit(l = {}) { const n = (v, max) => Math.max(0, Math.min(max, Number(v) || 0)); return { tokens: n(l.tokens, 1e9), five: n(l.five, 100) }; }
  cleanAsk(a = {}) { return Object.fromEntries(['delete', 'install', 'online', 'outside'].filter((k) => typeof a[k] === 'boolean').map((k) => [k, a[k]])); }

  setRules({ limit, ask }) {
    if (limit) this.state.limit = this.cleanLimit(limit); if (ask) Object.assign(this.state.ask, this.cleanAsk(ask)); this.changed('rules');
  }

  setPlan(steps) { this.state.plan.stories = steps.slice(0, 40).map((x, i) => this.cleanStep(x, i)); this.changed('plan:update'); return this.state.plan.stories; }

  step(key, { status, worker }) {
    const s = this.state.plan.stories.find((x) => x.id === key); if (!s) throw new Error(`No step ${key}. Steps: ${this.state.plan.stories.map((x) => x.id).join(', ')}`);
    if (worker && this.state.agents[worker]) s.owner = worker;
    if (STATUSES.includes(status) && status !== s.status) {
      s.status = status; if (status !== 'backlog') { this.news(s.owner, 'step', { step: { in_progress: 'start', qa: 'check', done: 'done' }[status], storyId: s.id }); this.changed('agent:handoff', { from: s.owner, to: s.owner, storyId: s.id, step: { in_progress: 'start', qa: 'check', done: 'done' }[status] }); }
    }
    this.changed('plan:update'); return s;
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

  tell(who, text) { const a = this.person(who); const m = this.write(a.id, text, { chat: true }); this.chat(a.id, 'user', text, { deliveryStatus: 'sent', inbox: m.id }); }

  say(who, text, to) {
    const a = this.person(who);
    if (to && to !== 'user' && this.state.agents[to]) { this.news(a.id, 'say', { text: cut(text, 400), to }); this.changed('agent:handoff', { from: a.id, to, text: cut(text, 120) }); } else { this.chat(a.id, 'agent', text); this.news(a.id, 'say', { text: cut(text, 400) }); this.changed('speak', { agentId: a.id, text: cut(text, 120) }); }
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
