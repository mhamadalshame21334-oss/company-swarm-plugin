// Turns the notes (written by the watcher) and the list of threads (written by the skill) into the people in the room.
export const SILENT = 15 * 60000; const HEAVY = 150000; const ORDER = { waiting: 0, stopped: 1, working: 2, quiet: 3, resting: 4, done: 5 };
const FROM = { working: 'working', blocked: 'waiting', review_ready: 'waiting', done: 'done', failed: 'stopped', stopped: 'stopped' };

const MODEL = ['opus', 'sonnet', 'haiku']; const same = (id) => String(id || '').replace(/^(session|cse)_/, '');
const links = (x) => (Array.isArray(x) ? x : []).filter((r) => r && /^https:\/\/[^\s]+$/.test(r.url || '')).slice(-4).map((r) => ({ title: String(r.title || r.url), url: r.url }));
const stepsOf = (x, busy) => { const of = Math.min(20, Math.max(0, x.of | 0)); const done = Math.min(of, Math.max(0, x.done | 0)); return Array.from({ length: of }, (_, i) => ({ s: i < done ? 'done' : i === done && busy ? 'now' : 'next', t: '' })); };
function wear(p, x) { // facts that both the list and the worker can bring
  if (x.job) p.job = String(x.job); if (x.skill) p.skill = String(x.skill); if (MODEL.includes(x.model)) p.model = x.model; if (Number(x.use) > 0) p.use = Math.max(p.use || 0, Number(x.use)); const r = links(x.results); if (r.length) p.results = r;
}

// Several projects on one page: each has its own list, what its workers wrote themselves, and the likes of the person.
export function building(lists, now, works = [], marks = []) {
  const rooms = lists.flatMap((l) => {
    const place = { id: l.project?.id || '', name: String(l.project?.name || '') }; const ours = (x) => x && place.id && x.project === place.id; const threads = (l.threads || []).filter((t) => t && String(t.title).trim() !== '/pixels'); // opening the page is not a worker
    const r = people([], { ...l, threads }, now)[0] || { ...place, people: [] };
    for (const p of r.people) { const t = threads.find((x) => x.id === p.id); wear(p, t); p.steps = stepsOf(t, p.state === 'working'); if (p.state !== 'working' && p.state !== 'done' && t.memory >= HEAVY) p.tips.push(['heavy', Math.round(t.memory / 1000)]); }
    for (const x of works.filter(ours)) {
      const at = Math.min(Date.parse(x.at) || 0, now); let p = r.people.find((q) => same(q.id) === same(x.id)); if (!p) { p = { id: x.id, thread: x.thread, title: String(x.title || ''), place, state: 'resting', act: '', what: '', ask: '', steps: [], helpers: [], tips: [], seen: 0, since: 0 }; r.people.push(p); }
      const newer = at >= p.seen && p.state !== 'done'; wear(p, x);
      if (newer) { p.state = x.state === 'working' && now - at > SILENT ? 'quiet' : ['working', 'waiting', 'done', 'stopped'].includes(x.state) ? x.state : 'resting'; p.why = ''; p.doing = String(x.doing || ''); p.seen = at; p.since = at; if (x.of) p.steps = stepsOf(x, p.state === 'working'); }
    }
    if (!r.people.length) return [];
    const mine = marks.filter(ours); const sum = r.people.reduce((n, p) => n + (p.use || 0), 0); const known = r.people.filter((p) => p.use).length; const key = (j) => String(j || '').trim().toLowerCase(); const jobs = {};
    for (const m of mine) if (m.good && m.job) (jobs[key(m.job)] ||= { job: String(m.job), likes: 0 }).likes++;
    for (const p of r.people) { const m = mine.find((x) => same(x.id) === same(p.id)); if (m) p.mark = m.good ? 'good' : 'bad'; p.likes = jobs[key(p.job)]?.likes || 0; if (p.use && known > 1) p.share = Math.round((p.use / sum) * 100); }
    r.people.sort((a, c) => (Boolean(c.boss) - Boolean(a.boss)) || (ORDER[a.state] - ORDER[c.state]) || (c.seen - a.seen)); return [{ ...r, at: Date.parse(l.at) || 0, brief: String(l.brief || ''), jobs: Object.values(jobs).sort((a, c) => c.likes - a.likes) }];
  });
  const first = (r) => ORDER[r.people.find((p) => !p.boss)?.state || 'resting']; return rooms.sort((a, b) => first(a) - first(b) || b.at - a.at);
}
// What happened after the last visit: only people whose last news is newer.
export function away(rooms, since) { return since ? rooms.flatMap((r) => r.people.filter((p) => !p.boss && ['done', 'waiting', 'stopped'].includes(p.state) && p.since > since).map((p) => ({ room: r, p }))) : []; }
export const level = (likes) => 1 + Math.floor(likes / 3);
export function people(notes, list, now) {
  const all = new Map(); const threads = Array.isArray(list?.threads) ? list.threads : []; const at = Date.parse(list?.at) || 0;
  for (const n of notes) if (n && typeof n.id === 'string') all.set(n.id, one(n, now));
  for (const t of threads) {
    if (!t || typeof t.id !== 'string') continue; const me = all.get(t.id); const seen = Math.min(Date.parse(t.seen) || at, at);
    if (me && me.seen >= at - 60000) { me.boss = false; me.title ||= String(t.title || ''); me.thread ||= t.thread; continue; } // the watcher knows better
    const state = FROM[t.state] || 'resting'; const helpers = []; const old = state === 'working' && now - at > SILENT;
    all.set(t.id, { ...(me || { steps: [], tips: [], act: '', what: '' }), doing: typeof t.doing === 'string' ? t.doing : '', id: t.id, thread: t.thread || me?.thread, boss: t.boss === true, title: String(t.title || me?.title || ''), place: { id: list.project?.id || 'project', name: String(list.project?.name || '') }, state: old ? 'quiet' : state, why: t.state === 'review_ready' ? 'look' : '', ask: me?.ask || '', seen: state === 'working' ? at : seen, since: seen, helpers, old: true });
  }
  const rooms = new Map(); const named = [...all.values()].map((p) => p.place).concat(list?.project || []).find((p) => /^chan_/.test(p?.id));
  for (const p of all.values()) { if (p.place.id === 'project' && named) p.place = named; if (!rooms.has(p.place.id)) rooms.set(p.place.id, { id: p.place.id, name: p.place.name, people: [] }); const r = rooms.get(p.place.id); r.name ||= p.place.name; r.people.push(p); }
  for (const r of rooms.values()) r.people.sort((a, b) => (b.boss - a.boss) || (ORDER[a.state] - ORDER[b.state]) || (b.seen - a.seen));
  return [...rooms.values()].sort((a, b) => Math.min(...a.people.map((p) => ORDER[p.state])) - Math.min(...b.people.map((p) => ORDER[p.state])) || a.name.localeCompare(b.name));
}
function one(n, now) {
  if (n.state === 'resting' && !n.ask && n.helpers?.some((h) => now - (h.seen || h.at) < SILENT)) n = { ...n, state: 'working', act: 'helper', what: '', seen: Math.max(n.seen, ...n.helpers.map((h) => h.seen || h.at)) }; // waits for its helpers
  const silent = n.state === 'working' && now - n.seen > SILENT; const ask = n.ask ? String(n.ask.t || '') : ''; const state = n.state === 'stopped' ? 'stopped' : silent ? 'quiet' : n.ask ? 'waiting' : n.state === 'working' ? 'working' : n.resolved ? 'done' : 'resting'; const tips = [];
  if (n.loop >= 3 && state === 'working') tips.push(['loop', n.loop]); if (state !== 'working' && state !== 'quiet' && n.unchecked?.length) tips.push(['unchecked', n.unchecked.length]); if (state !== 'working' && state !== 'done' && n.carries >= HEAVY) tips.push(['heavy', Math.round(n.carries / 1000)]);
  return { id: n.id, thread: n.thread, boss: n.kind === 'coordinator', title: String(n.title || ''), place: n.place?.id ? n.place : { id: 'project', name: '' }, state, act: n.act || '', what: String(n.what || ''), why: /limit/i.test(n.why || '') ? 'limit' : '', ask, steps: Array.isArray(n.steps) ? n.steps : [], seen: n.seen || 0, since: n.since || n.seen || 0, helpers: state === 'working' || state === 'waiting' ? (n.helpers || []).filter((h) => now - (h.seen || h.at) < SILENT) : [], tips };
}
