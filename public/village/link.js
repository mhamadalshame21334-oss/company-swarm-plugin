// The line between this page and the companies. With a key it talks to your own Claude Code on this computer. As a private page on claude.ai it
// reads the cards that your Claude projects wrote about themselves. Without either it plays the demo.
import { createDemo } from './demo.js';

const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const text = (v, n = 200) => String(v ?? '').slice(0, n); const list = (v) => (Array.isArray(v) ? v : []);
/** A card from the database. Other sessions wrote it, so every part is checked before it is used. */
const card = (id, d) => ({ id, live: true, open: d.state === 'working' || d.state === 'ask', name: text(d.name, 60), state: ['working', 'ask', 'done', 'ready', 'closed'].includes(d.state) ? d.state : 'ready', at: text(d.at, 40), since: text(d.since, 40), url: /^https:\/\/claude\.ai\//.test(d.url) ? text(d.url, 400) : '', steps: { done: Number(d.steps?.done) || 0, all: Number(d.steps?.all) || 0 },
  floors: list(d.floors).slice(0, 8).map((f) => ({ id: text(f.id, 40), template: text(f.template, 40), name: text(f.name, 60) })), people: list(d.people).slice(0, 40).map((p) => ({ id: text(p.id, 80), name: text(p.name, 40), title: text(p.title, 60), role: text(p.role, 40), floor: text(p.floor, 40), model: text(p.model, 40), status: text(p.status, 20), doing: text(p.doing, 160) })), links: list(d.links).slice(0, 120).filter((l) => ['lead', 'pass', 'talk'].includes(l.k)).map((l) => ({ a: text(l.a, 80), b: text(l.b, 80), k: l.k, on: !!l.on })) });

async function online(onMessage) {
  const db = await Promise.race([window.claude.use('db'), new Promise((r) => { setTimeout(() => r(null), 10000); })]).catch(() => null); if (!db) return null;
  const snapshot = { mode: 'online', lobby: true, lobbyOnline: true, id: '', phase: 'empty', connected: true, lighting: 'day', project: { name: '' }, companies: {}, agents: {}, plan: { stories: [] }, questions: [], boardMessages: [], files: {}, memory: [], teams: [], links: [], city: [], limit: { tokens: 0, five: 0 }, ask: {}, archivedUsage: [], directChats: {} };
  await new Promise((ok) => { const t = setTimeout(ok, 10000); db.collection('companies').onSnapshot((all) => { snapshot.city = all.docs.map((d) => card(d.id, d.data() || {})).sort((a, b) => a.since.localeCompare(b.since) || a.id.localeCompare(b.id)); clearTimeout(t); ok(); onMessage({ type: 'snapshot', snapshot }); }, () => { clearTimeout(t); ok(); onMessage({ type: 'lost' }); }); });
  return { live: false, snapshot, send: async (rpc, m) => { if (rpc === 'lighting') { snapshot.lighting = m.lighting; onMessage({ type: 'event', event: { type: 'lighting', payload: {} }, snapshot }); } return true; } };
}

export async function connect(lang, onMessage) {
  const given = /key=([\w-]+)/.exec(location.hash)?.[1]; let key = given || null; const inside = /[&#]in=1/.test(location.hash);
  try { if (given) { sessionStorage.setItem('village_key', given); history.replaceState(null, '', location.pathname); } else if (local) key = sessionStorage.getItem('village_key'); } catch { /* private window */ }
  if (window.claude?.use && !local) { const page = await online(onMessage); if (page) return page; }
  if (!local || !key) return { ...createDemo(lang, onMessage), live: false };

  let lost = false; let first; const ready = new Promise((ok) => { first = ok; });
  const open = () => {
    const line = new EventSource(`/api/live?key=${encodeURIComponent(key)}`);
    line.onmessage = (e) => { const m = JSON.parse(e.data); if (lost) { lost = false; } first(m.snapshot); onMessage(m); };
    line.onerror = () => { first(null); if (!lost) { lost = true; onMessage({ type: 'lost' }); } if (line.readyState === 2) setTimeout(open, 4000); };
  };
  open(); const snapshot = await ready;
  if (!snapshot) { try { sessionStorage.removeItem('village_key'); } catch { /* private window */ } return { ...createDemo(lang, onMessage), live: false, closed: true }; }
  return {
    live: true, snapshot, inside,
    async send(rpc, payload = {}) {
      const r = await fetch('/api/do', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-village-key': key }, body: JSON.stringify({ rpc, ...payload }) }).catch(() => null);
      const said = r ? await r.json().catch(() => ({})) : {}; if (!r?.ok) { onMessage({ type: 'failed', error: said.error || '' }); return false; } return said.data || true;
    },
  };
}
