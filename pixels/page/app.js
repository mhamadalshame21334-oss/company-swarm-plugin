import { SIZE, SMALL, floor, hash, helper, looks, person, wall } from './art.js';
import { building, people } from './people.js';
import { WORDS } from './words.js';

const $ = (id) => document.getElementById(id); const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const keep = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)'); const darkness = matchMedia('(prefers-color-scheme: dark)'); const local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
let lang = keep.get('pixels-lang') || (navigator.language.startsWith('ar') ? 'ar' : 'en'); let news = null; let trouble = ''; let night = false; let actors = []; let drawn = '';
const isNight = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : darkness.matches; };

function ago(at) { const s = Math.round((at - Date.now()) / 1000); const f = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { numeric: 'auto' }); const n = Math.abs(s); return n < 45 ? f.format(0, 'second') : n < 3600 ? f.format(Math.round(s / 60), 'minute') : n < 86400 ? f.format(Math.round(s / 3600), 'hour') : f.format(Math.round(s / 86400), 'day'); }

// Where the news comes from: this computer, or the files of the Claude project this page belongs to. Neither asks a model.
async function fromComputer() { const r = await fetch(`state?key=${encodeURIComponent(location.hash.slice(1))}`); if (!r.ok) throw Object.assign(new Error('no'), { code: r.status === 403 ? 'not_granted' : 'unavailable' }); return { notes: (await r.json()).notes, list: null }; }
let files; const memory = new Map();
async function fromProject() {
  files ??= await window.claude?.use?.('files'); if (!files) throw Object.assign(new Error('no'), { code: 'not_granted' });
  const read = async (path) => JSON.parse(new TextDecoder().decode((await files.read(path)).bytes)); const missing = (e) => { if (e?.code === 'not_found') return null; throw e; };
  const list = await read('pixels/threads.json').catch(missing); const dir = await files.list({ path: 'pixels/live' }).catch(missing); const now = Date.now();
  for (const f of (dir?.entries || []).filter((x) => x.path.endsWith('.json'))) { const old = memory.get(f.path); const idle = old && now - old.note.seen > 1800000; if (old && now - old.read < (idle ? 180000 : 8000)) continue; try { memory.set(f.path, { note: await read(f.path), read: now }); } catch (e) { if (e?.code === 'rate_limited') throw e; } }
  return { notes: [...memory.values()].map((x) => x.note).filter((n) => now - n.seen < 14 * 86400000), list };
}

// One page for all projects: /pixels writes one list per project, and a new one appears here by itself.
function fromShelf(db) {
  const late = setTimeout(() => { if (!news) { trouble = 'lost'; render(); } }, 10000);
  db.collection('projects').onSnapshot((snap) => { if (!snap.metadata.fromCache) { clearTimeout(late); trouble = ''; } if (snap.metadata.fromCache && snap.empty) return; news = { notes: [], lists: snap.docs.map((d) => d.data()) }; render(); }, () => { clearTimeout(late); trouble = 'lost'; render(); });
  setInterval(render, 20000);
}

function says(p, w) { // the main line and the small line
  const act = p.state === 'working' && p.act && w[p.act] ? w[p.act](p.what) : ''; const step = p.steps.find((x) => x.s === 'now')?.t;
  if (p.state === 'waiting') return [p.ask || p.doing || (p.why === 'look' ? w.look : w.asks), ''];
  if (p.state === 'working') return step ? [step, act] : [p.doing || act || w.working, ''];
  if (p.state === 'quiet') return [step || w.noNews(ago(p.seen)), step ? w.noNews(ago(p.seen)) : ''];
  return [p.state === 'done' ? w.finished : p.state === 'stopped' ? (p.why === 'limit' ? w.limit : w.broke) : w.free, ''];
}
function canvas(size, cls) { const c = make('canvas', cls); [c.width, c.height] = size; c.setAttribute('aria-hidden', 'true'); return c; }
function card(p, w, room) {
  const li = make('li', p.state); const scene = make('div', 'scene'); const c = canvas(SIZE, 'who'); scene.append(c); actors.push({ ctx: c.getContext('2d'), who: { look: looks(p.id, p.boss), state: p.state, act: p.act || 'think', seed: hash(p.id) } });
  if (p.helpers.length) { const crowd = make('div', 'small'); for (const h of p.helpers.slice(0, 2)) { const s = canvas(SMALL); crowd.append(s); actors.push({ ctx: s.getContext('2d'), small: looks(h.id), seed: hash(h.id) % 900 }); } scene.append(crowd); }
  const box = make('div', 'card'); const top = make('div', 'top'); top.append(make('span', 'state', w[p.state]), make('span', '', ago(p.state === 'working' || p.state === 'quiet' ? p.seen : p.since))); const name = make('h3', '', p.boss ? w.boss : p.title || room.name || w.room); name.dir = 'auto'; box.append(top, name);
  const [main, more] = says(p, w); const a = make('p', 'now', main); a.dir = 'auto'; box.append(a); if (more) { const b = make('p', 'act', more); b.dir = 'auto'; box.append(b); }
  if (p.steps.length) { const n = p.steps.filter((x) => x.s === 'done').length; const bar = make('div', 'bar'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', w.steps(n, p.steps.length)); bar.title = w.steps(n, p.steps.length); for (const x of p.steps) { const i = make('i', x.s); i.title = x.t; bar.append(i); } box.append(bar); }
  if (p.helpers.length) { const ul = make('ul', 'help'); ul.setAttribute('aria-label', w.helpers); for (const h of p.helpers) { const x = make('li', '', [h.name, h.act && w[h.act]?.(h.what)].filter(Boolean).join(' · ')); x.dir = 'auto'; ul.append(x); } box.append(ul); }
  for (const [k, n] of p.tips) box.append(make('p', 'tip', w[k](n)));
  if (/^cmsg_\w+$/.test(p.thread || '') && /^chan_\w+$/.test(room.id)) { const link = make('a', '', w.open); link.href = `https://claude.ai/code/project/${room.id}?thread=${p.thread}`; link.target = '_blank'; link.rel = 'noopener'; link.setAttribute('aria-label', `${w.open}: ${p.title}`); box.append(link); }
  li.append(scene, box); return li;
}
function render() {
  const w = WORDS[lang]; document.documentElement.lang = lang; document.documentElement.dir = w.dir; $('lang').textContent = w.other; $('lang').lang = lang === 'ar' ? 'en' : 'ar';
  const rooms = news?.lists ? building(news.lists, Date.now()) : news ? people(news.notes, news.list, Date.now()) : []; const all = rooms.flatMap((r) => r.people); const n = (s) => all.filter((p) => s.includes(p.state)).length;
  $('title').textContent = rooms.length === 1 && rooms[0].name ? rooms[0].name : w.title; $('title').dir = 'auto';
  const waiting = n(['waiting', 'stopped']); const rest = n(['resting', 'quiet', 'done']); $('count').textContent = all.length ? [n(['working']) && w.nWorking(n(['working'])), waiting && w.nWaiting(waiting), rest && w.nOther(rest)].filter(Boolean).join(' · ') : '';
  const newest = Math.max(0, ...all.filter((p) => !p.old).map((p) => p.seen)); $('fresh').textContent = !news || (news.lists && !trouble) ? '' : trouble ? w.lost : newest || local ? w.live : all.length ? w.asOf(ago(Date.parse(news.list?.at) || 0)) : '';
  const shape = JSON.stringify([lang, trouble, Boolean(news), rooms, rooms.map((r) => r.at && ago(r.at)), all.map((p) => ago(p.seen))]); if (shape === drawn) return; drawn = shape;
  const focus = document.activeElement?.closest?.('main') ? document.activeElement.getAttribute('aria-label') : null; actors = []; const main = $('rooms');
  if (!all.length) { const box = make('div', 'empty'); const c = canvas(SIZE); actors.push({ ctx: c.getContext('2d'), who: { look: looks('door'), state: trouble === 'refused' ? 'stopped' : news ? 'quiet' : 'working', act: 'think', seed: 3 } }); const [a, b] = trouble === 'refused' ? [w.refused, w.refusedText] : trouble ? [w.lost, ''] : news ? [w.empty, news.lists ? w.emptyShelf : w.emptyText] : [w.loading, '']; box.append(c, make('h2', '', a), make('p', '', b)); main.replaceChildren(box); } else main.replaceChildren(...rooms.map((r) => { const s = make('section'); if (rooms.length > 1) { const h = make('h2', '', r.name || w.room); h.dir = 'auto'; s.append(h); } if (r.at) s.append(make('p', 'when', w.asOf(ago(r.at)))); const ul = make('ul', 'desks'); ul.append(...r.people.map((p) => card(p, w, r))); s.append(ul); return s; }));
  if (focus) [...main.querySelectorAll('a')].find((x) => x.getAttribute('aria-label') === focus)?.focus(); paint(performance.now());
}
function paint(t) { for (const a of actors) { if (a.small) helper(a.ctx, a.small, t + a.seed); else { a.who.night = night; person(a.ctx, a.who, t); } } }
function dress() { // the wall and the floor
  night = isNight(); const c = $('wall'); c.width = Math.ceil(innerWidth / 3); c.height = 74; c.style.width = `${c.width * 3}px`; wall(c.getContext('2d'), c.width, 74, new Date(), night);
  const f = document.createElement('canvas'); f.width = 64; f.height = 32; floor(f.getContext('2d'), night); document.body.style.backgroundImage = `url(${f.toDataURL()})`; paint(performance.now());
}
let last = 0; function tick(t) { if (!document.hidden && t - last > 110) { last = t; paint(t); } if (!calm.matches) requestAnimationFrame(tick); }

async function follow() {
  let wait = local ? 1500 : 8000;
  if (!document.hidden || !news) { try { news = await (local ? fromComputer() : fromProject()); trouble = ''; } catch (e) { const code = e?.code; if (code === 'not_granted' || code === 'capability_disabled') { trouble = 'refused'; render(); return; } trouble = 'lost'; wait = Math.max(20000, e?.retryAfterMs || 0); if (local) wait = 4000; } render(); }
  setTimeout(follow, wait);
}
$('lang').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; keep.set('pixels-lang', lang); render(); });
addEventListener('resize', dress); darkness.addEventListener('change', dress); new MutationObserver(dress).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); calm.addEventListener('change', () => requestAnimationFrame(tick));
setInterval(dress, 60000); dress(); render(); requestAnimationFrame(tick);
(async () => { const db = local ? null : await window.claude?.use?.('db').catch(() => null); if (db) fromShelf(db); else follow(); })();
