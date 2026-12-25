// Turns the notes (written by the watcher) and the list of threads (written by the skill) into the people in the room.
export const SILENT = 15 * 60000; const HEAVY = 150000; const ORDER = { waiting: 0, stopped: 1, working: 2, quiet: 3, resting: 4, done: 5 };
const FROM = { working: 'working', blocked: 'waiting', review_ready: 'waiting', done: 'done', failed: 'stopped', stopped: 'stopped' };

// Several projects on one page: each has its own list, and each room says when it was last checked.
export function building(lists, now) {
  const rooms = lists.flatMap((l) => people([], l, now).map((r) => ({ ...r, at: Date.parse(l.at) || 0 })));
  return rooms.sort((a, b) => ORDER[a.people.find((p) => !p.boss)?.state || 'resting'] - ORDER[b.people.find((p) => !p.boss)?.state || 'resting'] || b.at - a.at);
}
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
