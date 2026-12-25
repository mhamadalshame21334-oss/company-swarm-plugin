import { SIZE, SMALL, floor, hash, helper, looks, person, wall } from './art.js';
import { away, building, level, people } from './people.js';
import { TEAMS, order } from './orders.js';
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
let shelf = null; let since = 0;
function fromShelf(db) {
  shelf = db; const got = { work: [], marks: [] }; let lists = null; const put = () => { if (lists) { news = { notes: [], lists, works: got.work, marks: got.marks }; render(); } };
  for (const k of ['work', 'marks']) db.collection(k).onSnapshot((snap) => { got[k] = snap.docs.map((d) => ({ ...d.data(), id: d.id })); put(); }, () => {});
  const late = setTimeout(() => { if (!news) { trouble = 'lost'; render(); } }, 10000);
  db.collection('projects').onSnapshot((snap) => { if (!snap.metadata.fromCache) { clearTimeout(late); trouble = ''; } if (snap.metadata.fromCache && snap.empty) return; lists = snap.docs.map((d) => d.data()); put(); }, () => { clearTimeout(late); trouble = 'lost'; render(); });
  setInterval(render, 20000); visit(db).catch(() => {}); setInterval(() => { if (!document.hidden) db.doc('desk/visit').set({ at: Date.now(), before: since }).catch(() => {}); }, 600000);
}
async function visit(db) { // coming back after half an hour is a new visit
  const old = (await db.doc('desk/visit').get()).data?.(); const now = Date.now(); since = !old ? 0 : now - old.at > 1800000 ? old.at : old.before || 0; await db.doc('desk/visit').set({ at: now, before: since }); render();
}

function says(p, w) { // the main line and the small line
  const act = p.state === 'working' && p.act && w[p.act] ? w[p.act](p.what) : ''; const step = p.steps.find((x) => x.s === 'now')?.t;
  if (p.state === 'waiting') return [p.ask || p.doing || (p.why === 'look' ? w.look : w.asks), ''];
  if (p.state === 'working') return step ? [step, act] : [p.doing || act || w.working, ''];
  if (p.state === 'quiet') return [step || w.noNews(ago(p.seen)), step ? w.noNews(ago(p.seen)) : ''];
  return [p.state === 'done' ? w.finished : p.state === 'stopped' ? (p.why === 'limit' ? w.limit : w.broke) : w.free, ''];
}
function canvas(size, cls) { const c = make('canvas', cls); [c.width, c.height] = size; c.setAttribute('aria-hidden', 'true'); return c; }
const inProject = (room) => /^chan_\w+$/.test(room.id); const address = (room, p) => `https://claude.ai/code/project/${room.id}${p ? `?thread=${p.thread}` : ''}`;
const opened = new Set(); // rooms whose finished people are shown

const press = (label, act, about, cls = '') => { const b = make('button', cls, label); b.type = 'button'; if (about) b.setAttribute('aria-label', `${label}: ${about}`); b.onclick = act; return b; };
const leave = (href, label, about) => { const a = make('a', '', label); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'auto'; if (about) a.setAttribute('aria-label', `${label}: ${about}`); return a; };
const field = (label, input) => { const l = make('label', '', label); input.dir = 'auto'; l.append(input); return l; };
const pick = (name, title, list) => { const set = make('fieldset'); set.append(make('legend', '', title)); list.forEach(([value, label], i) => { const l = make('label'); const r = make('input'); r.type = 'radio'; r.name = name; r.value = value; r.id = `${name}-${value || 'same'}`; r.checked = !i; l.append(r, label); set.append(l); }); return set; };
function sheet(title, ...parts) { const h = make('h2', '', title); h.id = 'who'; h.dir = 'auto'; const said = make('p', 'said'); said.setAttribute('role', 'status'); $('form').replaceChildren(h, ...parts.filter(Boolean), said); if (!$('talk').open) $('talk').showModal(); return said; }
const closer = (w) => { const b = make('button', '', w.close); b.id = 'close'; return b; };

// The window where the person writes. The page only prepares the message: the person sends it in the chat, in their own name.
function ask(kind, room, p) {
  const w = WORDS[lang]; const form = $('form'); const hire = kind === 'hire'; const key = `pixels-draft-${kind}-${p?.id || room.id}`; const parts = [];
  const text = make('textarea'); text.id = 'text'; text.value = keep.get(key) || ''; const job = make('input'); job.type = 'text'; job.id = 'job'; job.placeholder = w.hireHint; let check = null;
  if (p?.results?.length) { const box = make('div'); box.append(make('strong', '', w.results), results(p)); parts.push(box); }
  if (hire) {
    const tip = make('p', 'advice', w.advice(room.people.filter((x) => x.state === 'working').length)); const free = room.people.find((x) => !x.boss && ['resting', 'waiting'].includes(x.state) && x.thread); parts.push(tip); if (free) parts.push(press(w.instead(free.title), () => ask('worker', room, free)));
    parts.push(pick('team', w.team, [['', w.oneWorker], ...Object.entries(TEAMS[lang]).map(([k, [name]]) => [k, name])]));
  }
  parts.push(field(hire ? w.hireText : w.msg, text));
  const extra = make('details'); extra.append(make('summary', '', w.details));
  if (kind !== 'boss') {
    const known = make('datalist'); known.id = 'jobs'; for (const j of room.jobs) { const o = make('option'); o.value = j.job; o.label = w.level(level(j.likes), j.likes); known.append(o); } job.setAttribute('list', 'jobs'); extra.append(field(hire ? w.hireJob : w.giveJob, job), known);
    extra.append(pick('model', w.model, ['', 'opus', 'sonnet', 'haiku'].map((m) => [m, m ? w[m] : hire ? w.auto : w.keepModel])));
    if (hire) { const l = make('label', 'check'); check = make('input'); check.type = 'checkbox'; check.id = 'check'; l.append(check, w.check); extra.append(l); } else parts.push(pick('then', w.then, [['', w.keepOn], ['pause', w.pause], ['go', w.go]])); parts.push(extra);
  }
  const show = make('div'); show.append(make('strong', '', w.preview)); const pre = make('pre'); pre.dir = w.dir; show.append(pre); const send = leave(address(room, p), w.copy); send.className = 'main'; send.id = 'send'; const row = make('div', 'row'); row.append(send, closer(w)); const said = sheet(hire ? w.hireTitle : kind === 'boss' ? w.boss1 : p.title, ...parts, show, row);
  const chosen = (n) => form.querySelector(`[name=${n}]:checked`)?.value || '';
  const draw = () => { keep.set(key, text.value); if (hire) job.parentNode.hidden = Boolean(chosen('team')); const message = order(kind, { text: text.value, job: job.value, model: chosen('model'), team: chosen('team'), then: chosen('then'), check: check?.checked }, lang); pre.textContent = message; show.hidden = !message; send.setAttribute('aria-disabled', String(!message)); send.tabIndex = message ? 0 : -1; said.textContent = ''; };
  form.oninput = draw; form.onkeydown = (e) => { if (e.key === 'Enter' && e.target.id === 'job') e.preventDefault(); };
  send.onclick = (e) => { if (!pre.textContent) { e.preventDefault(); return; } const done = () => { said.textContent = w.copied; keep.set(key, ''); }; const no = () => { said.textContent = w.byHand; }; try { navigator.clipboard.writeText(pre.textContent).then(done, no); } catch { no(); } };
  draw(); text.focus();
}
// The person's own opinion of the work, one for each worker. It makes the levels, and the next worker in this job reads the notes.
async function mark(room, p, good, note = '') { await shelf.doc(`marks/${p.id}`).set({ project: room.id, title: p.title, job: p.job || '', good, note, at: new Date().toISOString() }); }
function complain(room, p) {
  const w = WORDS[lang]; const text = make('textarea'); text.id = 'text'; const save = press(w.save, async () => { try { await mark(room, p, false, text.value.trim().slice(0, 500)); $('talk').close(); } catch { said.textContent = w.saveFail; } }, '', 'main'); const row = make('div', 'row'); row.append(save, closer(w)); const said = sheet(w.badTitle, field(w.badText, text), row); $('form').oninput = null; $('form').onkeydown = null; text.focus();
}
function guide(w) { // three lines, until the person says they got it
  if (!news?.lists || keep.get('pixels-guide')) return null; const box = make('section', 'away'); box.append(make('h2', '', w.howTitle)); const ol = make('ol'); for (const t of w.how) ol.append(make('li', '', t)); const row = make('div', 'tools'); row.append(press(w.gotIt, () => { keep.set('pixels-guide', '1'); drawn = ''; render(); })); box.append(ol, row); return box;
}
function results(p) { const ul = make('ul', 'results'); for (const r of p.results) { const li = make('li'); li.append(leave(r.url, r.title)); ul.append(li); } return ul; }
function opinion(p, w, room) {
  const row = make('div', 'tools'); const safe = (f) => () => f().catch(() => { row.append(make('span', '', w.saveFail)); });
  if (p.mark) row.append(make('span', p.mark, p.mark === 'good' ? w.liked : w.disliked), press(w.undo, safe(() => shelf.doc(`marks/${p.id}`).delete()), p.title)); else row.append(press(w.like, safe(() => mark(room, p, true)), p.title), press(w.dislike, () => complain(room, p), p.title));
  return row;
}
function summary(rooms, w) {
  const list = away(rooms, since); if (!list.length) return null; const box = make('section', 'away'); box.append(make('h2', '', w.away(ago(since)))); const ul = make('ul');
  for (const { room, p } of list.slice(0, 8)) { const li = make('li'); li.append(make('span', `state ${p.state}`, w[p.state]), ' ', p.thread && inProject(room) ? leave(address(room, p), p.title) : p.title); if (rooms.length > 1) li.append(make('small', '', ` ${room.name}`)); ul.append(li); } box.append(ul); return box;
}
function roomTools(r, w) { const row = make('div', 'tools'); row.append(press(w.hire, () => ask('hire', r), r.name, 'main'), press(w.boss1, () => ask('boss', r), r.name)); return row; }
function card(p, w, room) {
  const li = make('li', p.state); const scene = make('div', 'scene'); const c = canvas(SIZE, 'who'); scene.append(c); actors.push({ ctx: c.getContext('2d'), who: { look: looks(p.id, p.boss), state: p.state, act: p.act || 'think', seed: hash(p.id) } });
  if (p.helpers.length) { const crowd = make('div', 'small'); for (const h of p.helpers.slice(0, 2)) { const s = canvas(SMALL); crowd.append(s); actors.push({ ctx: s.getContext('2d'), small: looks(h.id), seed: hash(h.id) % 900 }); } scene.append(crowd); }
  const box = make('div', 'card'); const top = make('div', 'top'); top.append(make('span', 'state', w[p.state]), make('span', '', ago(p.state === 'working' || p.state === 'quiet' ? p.seen : p.since))); const name = make('h3', '', p.boss ? w.boss : p.title || room.name || w.room); name.dir = 'auto'; box.append(top, name); if (p.job || p.model) { const j = make('p', 'job', [p.job, p.model && w[p.model].split(/[ ,،]/)[0], p.skill && w.skill(p.skill)].filter(Boolean).join(' · ')); j.dir = 'auto'; box.append(j); }
  if (p.likes) box.append(make('p', 'level', w.level(level(p.likes), p.likes)));
  const [main, more] = says(p, w); const a = make('p', 'now', main); a.dir = 'auto'; box.append(a); if (more) { const b = make('p', 'act', more); b.dir = 'auto'; box.append(b); }
  if (p.steps.length) { const n = p.steps.filter((x) => x.s === 'done').length; const bar = make('div', 'bar'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', w.steps(n, p.steps.length)); bar.title = w.steps(n, p.steps.length); for (const x of p.steps) { const i = make('i', x.s); i.title = x.t; bar.append(i); } box.append(bar); }
  if (p.helpers.length) { const ul = make('ul', 'help'); ul.setAttribute('aria-label', w.helpers); for (const h of p.helpers) { const x = make('li', '', [h.name, h.act && w[h.act]?.(h.what)].filter(Boolean).join(' · ')); x.dir = 'auto'; ul.append(x); } box.append(ul); }
  for (const [k, n] of p.tips) box.append(make('p', 'tip', w[k](n)));
  if (p.share) { const u = make('div', 'use'); const bar = make('i'); bar.style.width = `${Math.max(2, p.share)}%`; const track = make('span'); track.append(bar); u.append(track, make('small', '', w.share(p.share))); box.append(u); }
  if (p.results?.length) box.append(results(p));
  if (/^cmsg_\w+$/.test(p.thread || '') && inProject(room)) {
    const row = make('div', 'tools'); if (news.lists && !p.boss) { row.append(press(w.talkTo, () => ask('worker', room, p), p.title)); scene.classList.add('door'); scene.onclick = () => ask('worker', room, p); } row.append(leave(address(room, p), w.open, p.title)); box.append(row);
    if (shelf && !p.boss && ['waiting', 'done'].includes(p.state)) box.append(opinion(p, w, room));
  }
  li.id = `p-${p.id}`; li.tabIndex = -1; li.append(scene, box); return li;
}
function render() {
  const w = WORDS[lang]; document.documentElement.lang = lang; document.documentElement.dir = w.dir; $('lang').textContent = w.other; $('lang').lang = lang === 'ar' ? 'en' : 'ar';
  const rooms = news?.lists ? building(news.lists, Date.now(), news.works, news.marks) : news ? people(news.notes, news.list, Date.now()) : []; const all = rooms.flatMap((r) => r.people); const n = (s) => all.filter((p) => s.includes(p.state)).length;
  $('title').textContent = rooms.length === 1 && rooms[0].name ? rooms[0].name : w.title; $('title').dir = 'auto';
  const waiting = n(['waiting', 'stopped']); const rest = n(['resting', 'quiet', 'done']); $('count').textContent = all.length ? [n(['working']) && w.nWorking(n(['working'])), waiting && w.nWaiting(waiting), rest && w.nOther(rest)].filter(Boolean).join(' · ') : '';
  const calls = news?.lists ? all.filter((p) => p.state === 'waiting') : []; $('bell').hidden = !calls.length; if (calls.length) { $('bell').textContent = w.goTo(calls[0].title); $('bell').onclick = () => { const li = $(`p-${calls[0].id}`); li.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); li.focus({ preventScroll: true }); }; }
  const newest = Math.max(0, ...all.filter((p) => !p.old).map((p) => p.seen)); $('fresh').textContent = !news || (news.lists && !trouble) ? '' : trouble ? w.lost : newest || local ? w.live : all.length ? w.asOf(ago(Date.parse(news.list?.at) || 0)) : '';
  const shape = JSON.stringify([lang, trouble, Boolean(news), rooms, rooms.map((r) => r.at && ago(r.at)), all.map((p) => ago(p.seen)), since && ago(since)]); if (shape === drawn) return; drawn = shape;
  const focus = document.activeElement?.closest?.('main') ? document.activeElement.getAttribute('aria-label') : null; actors = []; const main = $('rooms');
  if (!all.length) { const box = make('div', 'empty'); const c = canvas(SIZE); actors.push({ ctx: c.getContext('2d'), who: { look: looks('door'), state: trouble === 'refused' ? 'stopped' : news ? 'quiet' : 'working', act: 'think', seed: 3 } }); const [a, b] = trouble === 'refused' ? [w.refused, w.refusedText] : trouble ? [w.lost, ''] : news ? [w.empty, news.lists ? w.emptyShelf : w.emptyText] : [w.loading, '']; box.append(c, make('h2', '', a), make('p', '', b)); main.replaceChildren(box); } else main.replaceChildren(...[guide(w), summary(rooms, w)].filter(Boolean), ...rooms.map((r) => { const s = make('section'); if (rooms.length > 1) { const h = make('h2', '', r.name || w.room); h.dir = 'auto'; s.append(h); } if (r.at) s.append(make('p', 'when', w.asOf(ago(r.at)))); if (r.brief) { const b = make('p', 'brief', r.brief); b.dir = 'auto'; s.append(b); } if (news.lists && inProject(r)) s.append(roomTools(r, w)); const ul = make('ul', 'desks'); const past = r.people.filter((p) => p.state === 'done'); const fold = past.length > 3; ul.append(...r.people.filter((p) => !fold || opened.has(r.id) || p.state !== 'done').map((p) => card(p, w, r))); s.append(ul); if (fold) { const b = make('button', '', opened.has(r.id) ? w.less : w.more(past.length)); b.type = 'button'; b.setAttribute('aria-label', `${b.textContent}: ${r.name}`); b.onclick = () => { if (!opened.delete(r.id)) opened.add(r.id); drawn = ''; render(); }; const row = make('div', 'tools'); row.style.marginTop = '14px'; row.append(b); s.append(row); } return s; }));
  if (focus) [...main.querySelectorAll('a,button')].find((x) => x.getAttribute('aria-label') === focus)?.focus(); paint(performance.now());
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
