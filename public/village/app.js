// The village: screens, people and buildings. Everything shown comes from the snapshot that link.js brings.
import { GRILL_QUESTIONS, recommendStaffing } from '../js/staffing-advisor.js';
import { OfficeAudioEngine } from '../js/audio-engine.js';
import { connect } from './link.js';
import { fitTeam } from './team.js';
import { createStage } from './stage.js';
import { WORDS, BUILDINGS, JOBS, TITLES, NAMES, STEPS, READY } from './words.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(`village_${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`village_${k}`, JSON.stringify(v)); } catch { /* private window */ } } };

const HOME = 'home'; const START = 'start'; // START is the cottage where a new project begins
const PLACE = { loft_hq: 'office', bakery_cafe: 'bakery', greenhouse: 'green', train_station: 'station', observatory: 'tower', studio_cottage: 'cottage' };
// Who looks like whom. The first number is the person in that painting.
const LOOKS = {
  pm: 'office-4', po: 'office-1', 'frontend-dev': 'office-3', 'backend-dev': 'office-0', architect: 'office-2', 'qa-verifier': 'x-office-front',
  designer: 'bakery-1', kiki: 'bakery-2', chihiro: 'bakery-0', 'game-designer': 'green-2', 'gameplay-dev': 'green-1', 'game-artist': 'green-0',
  solo: 'x-botanist-front', 'video-director': 'station-1', 'vfx-editor': 'station-4', 'sound-producer': 'station-2',
};
// People that stand free of their painting, so they can work anywhere
const FREE = ['x-office-front', 'x-baker-front', 'x-botanist-front', 'office-3', 'office-4', 'bakery-0', 'bakery-3', 'green-0', 'green-3', 'station-0', 'station-1', 'station-2', 'station-3'];
const WEAR = [...FREE, 'office-0', 'office-1', 'office-2', 'green-1', 'green-2', 'station-4', 'station-5', 'tower-0', 'tower-1', 'tower-2'];
const TIERS = { quick: 'haiku', balanced: 'sonnet', strong: 'opus' };
const tierOf = (m = '') => (/carbon|opus/i.test(m) ? 'strong' : /neon|sonnet/i.test(m) ? 'balanced' : 'quick');
const STATUS = ['working', 'war_room', 'waiting', 'idle', 'blocked', 'done'];
const DOCK = ['village', 'project', 'plan', 'result', 'team', 'build', 'memory', 'rules', 'cost', 'news', 'connect'];
const COLS = ['backlog', 'in_progress', 'qa', 'done'];

let lang = store.get('lang', (navigator.language || '').startsWith('ar') ? 'ar' : 'en');
let w = WORDS[lang];
let snap = null; let link = null; let lost = false; let away = null; let scene = null; let painted = {};
let place = 'main-hq'; let mine = store.get('me', 'x-botanist-front'); let open = null; let chosen = null; let tab = 'chat'; let soundOn = false;
let draft = null; let hire = null; let picked = new Set(); let sure = null; let shown = null; let ring = null;
const looks = store.get('looks', {}); const bubbles = new Map(); const sound = new OfficeAudioEngine();

// ---------- words for company data ----------
const pair = (row, i) => row && row[(lang === 'ar' ? 2 : 0) + i];
const nameOf = (a) => (lang === 'ar' && NAMES[a?.name]) || a?.name || '';
const jobRow = (a) => TITLES[a.id] || JOBS[a.rolePreset];
const jobOf = (a) => pair(jobRow(a), 0) || a.title || '';
const companyName = (c) => {
  if (!c) return '';
  const known = snap.companyTemplates?.[c.template]?.label;
  const stock = ['Software Development HQ', 'UI/UX Design Studio', 'Game Development Studio', 'Video Development Studio', 'Security Observatory', known];
  return stock.includes(c.name) ? pair(BUILDINGS[c.template], 0) || c.name : c.name;
};
const purposeOf = (c) => pair(BUILDINGS[c.template], 1) || c.purpose || '';
// In a real project only the simple plan's own steps are looked up, so a step Claude wrote is never replaced
const stepRow = (title = '') => STEPS.find((r) => (snap?.mode === 'demo' ? title.startsWith(r[0]) : title === r[0]));
const stepTitle = (t) => { const r = stepRow(t); return r ? r[lang === 'ar' ? 2 : 1] : t; };
const stepDone = (s) => { const r = stepRow(s.title); return r ? r[lang === 'ar' ? 4 : 3] : s.acceptance || []; };
// What somebody is doing right now, in plain words
const doingOf = (a) => { const k = asking(a) ? 'ask' : a.status === 'working' && a.act?.k; if (!k || !w.act[k]) return ''; const f = a.act?.f || ''; return w.act[k](k === 'read' || k === 'write' ? f.split(/[\\/]/).pop() : f); };
const busyWith = (a) => doingOf(a) || (a.status === 'working' && a.currentActivity) || pair(jobRow(a), 1) || a.brief || '';
function newsText(m) {
  const s = m.storyId && steps().find((x) => x.id === m.storyId); const text = m.text || '';
  if (m.k === 'step') return s ? `${w.stepWord[m.step]}: ${stepTitle(s.title)}` : w.stepWord[m.step]; if (m.k === 'asked') return w.news.asked(text || w.risk[m.kind === 'limit' ? 'limit' : 'any']);
  return (w.news[m.k] || ((x) => x))(m.k === 'say' && m.to ? `${nameOf(snap.agents[m.to])}: ${text}` : text);
}
const num = (n) => new Intl.NumberFormat(w.locale, { notation: n > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n || 0);
const percent = (n) => `<bdi>${Math.round(n)}%</bdi>`;
const asking = (a) => snap.questions?.some((q) => q.worker === a.id && q.kind !== 'limit');
const statusOf = (a) => (asking(a) ? 'blocked' : STATUS.includes(a.status) ? a.status : 'idle');

// ---------- people and paintings ----------
const agents = () => Object.values(snap?.agents || {});
const companies = () => Object.values(snap?.companies || {}).sort((a, b) => a.plotIndex - b.plotIndex);
const staff = (id) => agents().filter((a) => a.companyId === id);
const artOfPlace = (c) => PLACE[c?.archStyle] || 'cottage';
const fixed = (art) => !art.startsWith('x-') && !FREE.includes(art); // painted sitting down, stays in its own picture
let cast = {};
function dress() {
  cast = {};
  for (const c of companies()) {
    const here = artOfPlace(c); const used = new Set(); const rest = [];
    for (const a of staff(c.id)) {
      const like = looks[a.id] || LOOKS[a.id];
      if (like && !used.has(like) && (!fixed(like) || like.startsWith(`${here}-`))) { cast[a.id] = like; used.add(like); } else rest.push(a);
    }
    const local = (painted[here] || []).map((_, i) => `${here}-${i}`);
    for (const a of rest) { const art = [...local, ...FREE].find((x) => !used.has(x)) || FREE[a.id.length % FREE.length]; cast[a.id] = art; used.add(art); }
  }
}
const face = (art, cls = '') => `<i class="face ${cls}" style="background-image:url(./art/${esc(art)}.webp)"></i>`;
const faceOf = (a, cls) => face(cast[a.id] || 'x-office-front', cls);

const RESTING = ['idle', 'waiting', 'done'];
const crowd = () => (place === HOME ? agents().filter((a) => RESTING.includes(statusOf(a))).slice(0, 8) : staff(place)); // people at work are in their building, people on a break walk around the village
const paintingNow = () => (place === HOME ? 'cottage' : artOfPlace(snap.companies[place]));
function village() { // what stands outdoors: the open buildings, the cottage where a new project starts, and who is out for a walk
  const used = new Set([mine]); const people = crowd().map((a) => { used.add(cast[a.id]); return { id: a.id, look: cast[a.id] }; });
  for (const look of ['green-2', 'station-2', 'bakery-0', 'tower-2', 'office-1', 'green-3', 'station-4', 'bakery-3']) if (people.length < 6 && !used.has(look)) people.push({ id: `villager:${look.replace(/-(?=\d+$)/, ':')}`, look, free: true });
  return { houses: [...companies().map((c) => ({ id: c.id, plot: c.plotIndex, art: artOfPlace(c) })), { id: START, plot: 'home', art: 'cottage' }], people, look: mine };
}
let visit = 0;
async function enter(id, quick) {
  if (id === START) { show('project'); return; } if (id !== HOME && !snap.companies[id]) id = HOME;
  const moved = id !== place; const before = place; place = id; dress();
  const key = JSON.stringify([id, mine, crowd().map((a) => [a.id, cast[a.id]]), id === HOME && companies().map((c) => [c.id, c.plotIndex])]);
  paintPlaces();
  if (key === shown) return;
  shown = key; const turn = ++visit; const canvas = $('scene');
  canvas.setAttribute('aria-label', place === HOME ? w.square : companyName(snap.companies[place]));
  if (!scene) { canvas.style.backgroundImage = `url(./art/${paintingNow()}.webp)`; paintTags(); return; }
  if (moved && !quick) { canvas.classList.add('shut'); await new Promise((r) => { setTimeout(r, 330); }); if (turn !== visit) return; }
  if (id === HOME) await scene.out(village(), before); else { const team = crowd().map((a) => ({ id: a.id })); await scene.open(paintingNow(), team, cast, team.length < 4, mine); }
  if (turn !== visit) return;
  moods(); paintTags(); paintTurn(); paintDock(); canvas.classList.remove('shut');
}
const moods = () => { scene?.working(companies().filter((c) => staff(c.id).some((a) => statusOf(a) === 'working')).map((c) => c.id)); scene?.act(Object.fromEntries(agents().map((a) => [a.id, { status: statusOf(a), k: a.act?.k, name: nameOf(a), doing: busyWith(a), title: a.screenTitle || a.activeFile, lines: a.screenLines || [], dir: w.dir }]))); };

function paintTurn() {
  const el = $('turn'); el.hidden = !scene; if (el.hidden) return;
  el.innerHTML = [['left', 'left'], ['right', 'right'], ['in', 'plus'], ['out', 'minus'], ['rest', 'home']].map(([k, i]) => `<button class="x" data-act="look-${k}" aria-label="${w.view[k]}" title="${w.view[k]}">${icon(i)}</button>`).join('') + `<button class="x you" data-act="dock" data-id="you" aria-label="${w.walk.you}" title="${w.walk.you}">${face(mine)}</button>`;
}
let tagNodes = [];
function paintTags() {
  const list = scene ? crowd().filter((a) => scene.ids().includes(a.id)) : [];
  $('tags').innerHTML = list.map((a) => {
    const say = bubbles.get(a.id);
    return `<button class="tag ${a.id === chosen ? 'on' : ''}" data-tag="${esc(a.id)}" data-act="who" data-id="${esc(a.id)}">${say ? `<q>${esc(say)}</q>` : ''}<b><i class="dot ${statusOf(a)}"></i>${esc(nameOf(a))}${doingOf(a) && place !== HOME ? `<small>${esc(doingOf(a))}</small>` : ''}</b></button>`;
  }).join('') + (ring?.startsWith('villager') ? `<span class="tag" data-tag="${esc(ring)}"><b>${esc(w.villager)}</b></span>` : '');
  if (scene) $('tags').insertAdjacentHTML('beforeend', scene.signs().map((s) => { const [text, more, cls] = signText(s); return `<button class="tag door ${cls || ''}" data-sign="${esc(s.id)}" data-act="walk-to" data-id="${esc(s.id)}"><b>${esc(text)}${more ? `<small>${esc(more)}</small>` : ''}</b></button>`; }).join(''));
  tagNodes = [...$('tags').children]; placeTags();
}

function signText(s) { // the words on a sign over a door
  if (s.kind === 'out') return [w.walk.out]; if (s.kind === 'board') return [w.walk.board]; if (s.kind === 'plot') return [w.walk.plot]; if (s.id === START) return [w.walk.start];
  const team = staff(s.id); const ask = team.filter((a) => statusOf(a) === 'blocked').length; const busy = team.filter((a) => statusOf(a) === 'working').length; return [companyName(snap.companies[s.id]), ask ? w.walk.needs(ask) : busy ? w.walk.busy(busy) : '', ask ? 'ask' : ''];
}
function placeTags() {
  const signs = []; const doors = Object.fromEntries(scene.signs().map((s) => [s.id, s]));
  for (const n of tagNodes) {
    const door = doors[n.dataset.sign]; const p = n.dataset.sign ? door?.show && door : scene.head(n.dataset.tag);
    if (door) n.classList.toggle('far', door.away > 19);
    n.hidden = !p;
    if (p) signs.push({ n, x: p.x, y: p.y, w: n.offsetWidth, h: n.offsetHeight });
  }
  // a sign that would cover another one moves up; the people in front keep their place
  signs.sort((a, b) => b.y - a.y).forEach((s, i) => {
    for (let k = 0; k < i; k++) { const o = signs[k]; if (Math.abs(s.x - o.x) < (s.w + o.w) / 2 && s.y > o.y - o.h && s.y - s.h < o.y) { s.y = o.y - o.h; k = -1; } }
    s.n.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -100%)`;
  });
}
function speak(id, text) {
  bubbles.set(id, text); scene?.hop(id); paintTags();
  setTimeout(() => { if (bubbles.get(id) === text) { bubbles.delete(id); paintTags(); } }, 5200);
}
// ---------- walking ----------
let prompt = null;
const DO = { who: (id) => (id.startsWith('villager') ? ACTS.villager(lookIn(id)) : meet(id)), door: (id) => goIn(id), out: () => goOut(), board: () => show('plan'), plot: () => show('build') };
const lookIn = (id) => id.split(':').slice(1).join('-');
const goIn = (id) => { if (open !== null) show(null); enter(id); };
const goOut = () => { if (open !== null) show(null); enter(HOME); };
function offer() { // the button for what is right next to you
  const el = $('prompt'); const n = open === null && !document.querySelector('#scene.shut') ? scene.near() : null; const key = n && `${n.k}|${n.id}|${lang}`; if (key === prompt) return; prompt = key; el.hidden = !n; if (!n) return;
  const who = snap.agents[n.id]; const text = n.k === 'who' ? w.walk.talk(who ? nameOf(who) : w.villager) : n.k === 'door' ? (n.id === START ? w.walk.start : w.walk.go(companyName(snap.companies[n.id]))) : { out: w.walk.out, board: w.walk.readBoard, plot: w.walk.plot }[n.k];
  el.innerHTML = `<kbd>E</kbd>${esc(text)}`; el.dataset.id = n.k;
}
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }; const held = new Set(); // places on the keyboard, so it works in every language
const push = () => { let x = 0; let y = 0; for (const k of held) if (KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; } scene?.steer(x, y, held.has('ShiftLeft') || held.has('ShiftRight')); };
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey;
function watchStick() { // a stick for the thumb, on touch screens
  const s = $('stick'); const knob = s.firstElementChild; let id = null; const set = (x, y) => { knob.style.transform = `translate(${x * 34}px, ${-y * 34}px)`; scene.steer(x, y, Math.hypot(x, y) > 0.96); };
  s.addEventListener('pointerdown', (e) => { id = e.pointerId; s.setPointerCapture(id); s.dispatchEvent(new PointerEvent('pointermove', e)); }); s.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const b = s.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 42; let y = -(e.clientY - b.top - b.height / 2) / 42; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } set(x, y); });
  for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { id = null; set(0, 0); });
}
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('up'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('up'), 3400); }

// ---------- frame around the scene ----------
const steps = () => snap.plan?.stories || [];
function stateNow() { // one word about how things are, and a longer line when the person has to do something
  if (snap.mode !== 'live') return ['demo', link.closed ? w.tell.closed : ''];
  if (lost || !snap.connected) return ['closed', snap.phase === 'empty' && !lost ? w.tell.opening : w.tell.closed];
  if (snap.trouble?.k === 'plan') return ['plan', w.tell.plan(snap.planUsage?.fiveReset ? clockOf(snap.planUsage.fiveReset * 1000) : '')];
  if (snap.trouble) return ['resting', `${w.tell.error} ${snap.trouble.text || ''}`];
  if (snap.questions.length) return ['ask', '']; if (snap.stopped) return ['resting', w.tell.stopped];
  if (snap.resting && (snap.waitingWords || snap.phase === 'ready' || snap.draft?.status === 'asked')) return ['resting', w.tell.resting];
  if (snap.phase === 'running') return [snap.resting && !agents().some((a) => a.run) ? 'resting' : 'live', ''];
  return ['ready', ''];
}
const clockOf = (ts) => new Date(ts).toLocaleTimeString(w.locale, { hour: 'numeric', minute: '2-digit' });
function paintTop() {
  const all = steps(); const n = all.filter((s) => s.status === 'done').length; const demo = snap.mode !== 'live'; const [state, line] = stateNow();
  $('top').innerHTML = `<div class="sign"><h1 dir="auto">${esc(snap.project?.name)}</h1>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${n}"><i style="width:${all.length ? (n / all.length) * 100 : 0}%"></i></div>
      <p>${esc(all.length ? w.done(n, all.length) : w.noPlan)} <span class="chip ${state}" title="${esc(demo ? w.demoHint : '')}">${w.state[state]}</span></p></div>
    <div class="tools">${demo ? `<button class="tool play" data-act="play">${icon(snap.playing ? 'pause' : 'play')}<span>${snap.playing ? w.pause : w.run}</span></button>` : ''}
      <button class="tool" data-act="light" title="${w.light}">${icon({ day: 'sun', golden: 'dusk', night: 'moon' }[snap.lighting] || 'sun')}<span>${w[snap.lighting] || w.day}</span></button>
      <button class="tool square" data-act="sound" aria-label="${w.sound}: ${soundOn ? w.on : w.off}" aria-pressed="${soundOn}">${icon(soundOn ? 'sound' : 'mute')}</button>
      <button class="tool" data-act="lang" lang="${lang === 'ar' ? 'en' : 'ar'}" aria-label="${w.other}"><span class="long">${w.other}</span><span class="short">${lang === 'ar' ? 'EN' : 'ع'}</span></button></div>`;
  const note = $('notice'); note.hidden = !line; note.textContent = line;
}

// ---------- cards: the team needs an answer ----------
const cardText = (q) => (q.kind === 'question' ? q.text : q.kind === 'limit' ? w.limitAsk(q.what === 'five' ? `${snap.limit.five}%` : num(snap.limit.tokens)) : (q.service ? w.askService(q.service) : w.risk[q.risk] || w.risk.any));
function paintCards() {
  const list = snap.questions || []; const el = $('cards'); document.title = `${list.length ? `(${list.length}) ` : ''}${snap.project?.name || 'Company'}`;
  const typed = Object.fromEntries([...el.querySelectorAll('input')].map((i) => [i.dataset.id, i.value])); const at = el.contains(document.activeElement) && document.activeElement.dataset.id;
  el.innerHTML = list.slice(0, 3).map((q) => {
    const a = snap.agents[q.worker]; const buttons = q.kind === 'question' ? (q.options || []).map((o, i) => [o.id, o.label || o.id, i ? '' : 'go']) : q.kind === 'limit' ? [['more', w.more(q.what === 'five' ? `${q.more}%` : num(q.more)), 'go'], ['stop', w.stop, '']] : [['yes', w.yes, 'go'], ...(q.always ? [['always', w.always2, '']] : []), ['no', w.no, '']];
    return `<article class="card" role="alertdialog" aria-label="${esc(cardText(q))}"><header>${a ? faceOf(a) : ''}<p><b>${esc(a ? nameOf(a) : 'Claude')}</b><small>${w.asks[q.kind] || ''}</small></p></header><h3>${esc(cardText(q))}</h3>
      ${q.kind === 'permission' && q.text ? `<p>${esc(q.text)}</p>` : ''}${q.risks?.length > 1 ? `<ul class="plain">${q.risks.slice(1).map((k) => `<li>${w.risk[k]}</li>`).join('')}</ul>` : ''}${q.detail ? `<pre dir="ltr">${esc(q.detail)}</pre>` : ''}
      <div class="acts">${buttons.map(([k, t, c]) => `<button class="btn ${c}" data-act="reply" data-id="${esc(q.id)}" data-say="${esc(k)}">${esc(t)}</button>`).join('')}</div>
      ${q.kind === 'question' ? `<form class="send" data-form="reply" data-id="${esc(q.id)}"><input name="message" data-id="${esc(q.id)}" autocomplete="off" maxlength="600" value="${esc(typed[q.id] || '')}" placeholder="${esc(w.ownAnswer)}" aria-label="${esc(w.ownAnswer)}"><button class="btn">${w.send}</button></form>` : ''}</article>`;
  }).join(''); if (at) el.querySelector(`input[data-id="${CSS.escape(at)}"]`)?.focus();
}
const PIX = { // little pixel icons, 9 by 9
  left: ['M4 1h2v1h-1v1h-1v1h-1v1h1v1h1v1h1v1h-2v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z'], right: ['M3 1h2v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1z'], plus: ['M4 1h1v3h3v1h-3v3h-1v-3h-3v-1h3z'], minus: ['M1 4h7v1h-7z'], home: ['M4 1h1v1h1v1h1v1h1v1h-1v3h-2v-2h-1v2h-2v-3h-1v-1h1v-1h1v-1h1z'],
  play: ['M2 1h2v1h2v1h1v1h1v1h-1v1h-1v1h-2v1h-2z'], pause: ['M1 1h3v7h-3zM5 1h3v7h-3z'],
  sun: ['M3 3h3v3h-3zM4 0h1v2h-1zM4 7h1v2h-1zM0 4h2v1h-2zM7 4h2v1h-2zM1 1h1v1h-1zM7 1h1v1h-1zM1 7h1v1h-1zM7 7h1v1h-1z'],
  dusk: ['M3 3h3v1h1v2h-5v-2h1zM0 7h9v1h-9zM4 0h1v2h-1zM1 2h1v1h-1zM7 2h1v1h-1z'], moon: ['M3 1h3v1h-1v1h-1v3h1v1h3v1h-2v1h-3v-1h-1v-1h-1v-4h1v-1h1z'],
  sound: ['M1 3h2v-1h1v-1h1v7h-1v-1h-1v-1h-2zM6 3h1v3h-1zM8 2h1v5h-1z'], mute: ['M1 3h2v-1h1v-1h1v7h-1v-1h-1v-1h-2zM6 3h1v1h-1zM8 3h1v1h-1zM7 4h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1z'], shut: ['M1 1h2v1h1v1h1v-1h1v-1h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v1h-1v1h-2v-2h1v-1h1v-1h-1v-1h-1z'],
};
const icon = (n) => `<svg viewBox="0 0 9 9" aria-hidden="true"><path d="${PIX[n][0]}"/></svg>`;

function paintPlaces() {
  $('places').innerHTML = [{ id: HOME }, ...companies()].map((c) => {
    const art = c.id === HOME ? 'i-village' : artOfPlace(c); const label = c.id === HOME ? w.square : companyName(c);
    return `<button data-act="enter" data-id="${esc(c.id)}" class="${place === c.id ? 'on' : ''}" ${place === c.id ? 'aria-current="page"' : ''}><img src="./art/${art}.webp" alt=""><span>${esc(label)}</span>${c.id === HOME ? '' : `<em>${staff(c.id).length}</em>`}</button>`;
  }).join('');
}
function paintDock() {
  $('dock').innerHTML = DOCK.filter((id) => id !== 'connect' || snap.mode !== 'live').map((id) => `<button data-act="dock" data-id="${id}" class="${(id === 'village' ? !open && place === HOME : open === id) ? 'on' : ''}"><img src="./art/i-${id}.webp" alt=""><span>${w.dock[id]}</span></button>`).join('');
}

// ---------- panels ----------
const tierPick = (value, attrs) => `<select ${attrs} aria-label="${w.power}">${Object.keys(TIERS).map((t) => `<option value="${t}" ${tierOf(value) === t ? 'selected' : ''}>${w.tier[t]}</option>`).join('')}</select>`;
const picture = (art, extra = '') => `<span class="pic" style="background-image:url(./art/${art}.webp)">${extra}</span>`;
const QUESTIONS = [...GRILL_QUESTIONS.filter((q) => q.id !== 'leadership').map((q) => ({ id: q.id, type: q.type, options: (q.options || []).map((o) => o.id) })), { id: 'team', type: 'single', options: ['auto', 'small', 'full_team'] }];
const TYPE_ART = { software: 'office', design: 'bakery', game: 'green', video: 'station', full_launch: 'cottage' };
const USUAL = { software: ['web_app', 'backend_api'], game: ['playable_game', '3d_art_levels'], video: ['promo_video', 'audio_post'], design: ['ui_design_system'], full_launch: ['web_app', 'ui_design_system', 'playable_game', 'promo_video'] };
// The first limit: a quarter of the 5 hours. Without the plan bar, a number of tokens does that job.
const firstLimit = () => (snap.limit.tokens || snap.limit.five ? { ...snap.limit } : { tokens: snap.planUsage ? 0 : 1000000, five: 25 });
const freshDraft = () => ({ at: 0, team: null, compare: false, limit: firstLimit(), ask: { ...snap.ask }, answers: { goal: '', projectType: 'software', deliverables: null, scope: 'mvp', budget: 'balanced', team: 'auto' }, plan: null });
const answersNow = () => ({ leadership: 'shared_hq', ...draft.answers, team: draft.answers.team === 'full_team' ? 'full' : draft.answers.team, deliverables: draft.answers.deliverables || USUAL[draft.answers.projectType] });

const PANELS = {
  project() {
    draft ||= freshDraft(); if (draft.wait) return writing();
    if (draft.plan) return review();
    const q = QUESTIONS[draft.at]; const a = answersNow(); const [title, hint] = w.q[q.id];
    let body;
    if (q.type === 'text') body = `<textarea name="goal" rows="3" maxlength="240" placeholder="${esc(w.placeholder)}">${esc(a.goal)}</textarea><div class="ideas">${w.ideas.map((t) => `<button data-act="idea">${esc(t)}</button>`).join('')}</div>
      <h3 class="group">${w.readyTitle}</h3><p class="tip">${w.readyHint}</p><div class="options teams">${allTeams().map((x) => `<button data-act="ready-team" data-id="${esc(x.id)}" aria-pressed="${draft.team === x.id}"><span class="stack">${x.people.slice(0, 5).map((m) => face(lookOf(m))).join('')}</span><b>${esc(x.name)}</b><small>${w.peopleN(x.people.length)}</small></button>`).join('')}</div>`;
    else {
      body = `<div class="options ${q.id === 'projectType' ? 'big' : ''}">${q.options.map((o) => {
        const on = q.type === 'multi' ? a.deliverables.includes(o) : a[q.id] === o; const [t, h] = w.o[o] || [o, ''];
        return `<button data-act="answer" data-id="${o}" aria-pressed="${on}">${q.id === 'projectType' ? picture(TYPE_ART[o]) : ''}<b>${esc(t)}</b>${h ? `<small>${esc(h)}</small>` : ''}</button>`;
      }).join('')}</div>`;
    }
    return { title, hint, body: `<div class="dots" aria-label="${w.ask} ${draft.at + 1} ${w.of} ${QUESTIONS.length}">${QUESTIONS.map((_, i) => `<i class="${i <= draft.at ? 'on' : ''}"></i>`).join('')}</div>${body}`,
      foot: `${draft.at ? `<button class="btn plain" data-act="q-back">${w.back}</button><button class="btn plain push" data-act="q-skip">${w.choose}</button>` : '<span class="push"></span>'}<button class="btn go" data-act="q-next">${draft.team ? w.seePlan : w.next}</button>` };
  },
  plan() {
    return { title: w.planTitle, hint: w.done(steps().filter((s) => s.status === 'done').length, steps().length), wide: true, body: `${snap.undone ? `<p class="note">${w.undone} <button class="btn small" data-act="redo" ${snap.quiet ? '' : 'disabled'}>${w.redo}</button></p>` : ''}${snap.savesOff ? `<p class="tip">${w.noUndo}</p>` : snap.points?.length ? `<p class="tip">${w.undoTip}</p>` : ''}<div class="board">${COLS.map((c) => {
      const list = steps().filter((s) => (COLS.includes(s.status) ? s.status : 'backlog') === c);
      return `<section class="${c}"><h3>${w.col[c]} <em>${list.length}</em></h3>${list.map((s) => {
        const a = snap.agents[s.owner];
        return `<article data-step="${esc(s.id)}"><h4>${esc(stepTitle(s.title))}</h4>${stepDone(s).length ? `<p>${w.doneWhen}</p><ul>${stepDone(s).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${a ? `<button class="mini" data-act="who" data-id="${esc(a.id)}">${faceOf(a)}${esc(nameOf(a))}</button>` : ''}${undoButton(s)}</article>`;
      }).join('') || `<p class="none">${w.empty}</p>`}</section>`;
    }).join('')}</div>` };
  },
  team() {
    picked = new Set([...picked].filter((id) => snap.agents[id]));
    return { title: w.teamTitle, hint: w.teamHint(agents().length, snap.maxWorkers || 20), body: companies().map((c) => `<h3 class="group"><img src="./art/${artOfPlace(c)}.webp" alt="">${esc(companyName(c))}</h3>${staff(c.id).map((a) => `<div class="row"><input type="checkbox" data-act="pick" data-id="${esc(a.id)}" aria-label="${w.select} ${esc(nameOf(a))}" ${picked.has(a.id) ? 'checked' : ''}><button class="person" data-act="who" data-id="${esc(a.id)}">${faceOf(a)}<span><b>${esc(nameOf(a))}</b><small>${esc(jobOf(a))}</small></span><em class="state ${statusOf(a)}">${w.status[statusOf(a)]}</em></button></div>`).join('') || `<p class="none">${w.empty}</p>`}`).join(''),
      foot: `${picked.size ? `<button class="btn bad" data-act="fire-many">${sure === 'many' ? w.sure : w.letGoMany(picked.size)}</button>` : ''}<button class="btn plain" data-act="save-team">${w.saveTeam}</button><span class="push"></span><button class="btn go" data-act="dock" data-id="hire">${w.hireTitle}</button>` };
  },
  you() { return { title: w.walk.you, hint: w.walk.youHint, body: `<div class="faces all">${WEAR.map((x) => `<button data-act="me" data-id="${x}" aria-pressed="${mine === x}" aria-label="${w.looks}">${face(x)}</button>`).join('')}</div><h3 class="group">${w.walk.how}</h3><ul class="keys">${w.walk.keys.map(([k, t]) => `<li><span dir="ltr">${k.split(' ').map((q) => `<kbd>${q}</kbd>`).join('')}</span>${t}</li>`).join('')}</ul><p class="tip">${w.walk.touch}</p>` }; },
  hire() {
    hire ||= { look: null };
    const free = [...new Set([hire.look, ...FREE].filter(Boolean))];
    return { title: w.hireTitle, hint: w.hireHint, body: `<fieldset><legend>${w.looks}</legend><div class="faces">${free.map((x) => `<button data-act="look" data-id="${x}" aria-pressed="${hire.look === x}" aria-label="${w.looks}">${face(x)}</button>`).join('')}</div></fieldset>
      <label>${w.name}<input name="hire-name" maxlength="24" value="${esc(hire.name || '')}"></label>
      <label>${w.role}<select name="hire-role">${Object.keys(snap.rolePresets || JOBS).map((r) => `<option value="${esc(r)}" ${(hire.role || 'frontend-dev') === r ? 'selected' : ''}>${esc(pair(JOBS[r], 0) || snap.rolePresets[r].label)}: ${esc(pair(JOBS[r], 1) || '')}</option>`).join('')}</select></label>
      <div class="two"><label>${w.where}<select name="hire-where">${companies().map((c) => `<option value="${esc(c.id)}" ${(hire.where || (place === HOME ? 'main-hq' : place)) === c.id ? 'selected' : ''}>${esc(companyName(c))}</option>`).join('')}</select></label>
      <label>${w.power}${tierPick(TIERS[hire.power || 'quick'], 'name="hire-power"')}</label></div><p class="tip">${w.tierHint}</p>
      <label>${w.brief}<input name="hire-brief" maxlength="140" placeholder="${esc(w.briefEx)}" value="${esc(hire.brief || '')}"></label>`,
      foot: `<span class="push"></span><button class="btn go" data-act="hire-now">${w.hireNow}</button>` };
  },
  build() {
    const full = companies().length >= (snap.buildingSlots?.length || 6);
    const openT = new Set(companies().map((c) => c.template));
    const card = (art, name, text, extra, foot) => `<article class="house">${picture(art, extra)}<div><b>${esc(name)}</b><small>${esc(text)}</small>${foot}</div></article>`;
    return { title: w.buildTitle, hint: w.openNow, body: `<div class="houses">${companies().map((c) => card(artOfPlace(c), companyName(c), purposeOf(c), `<em>${w.peopleN(staff(c.id).length)}</em>`, `<p><button class="btn small go" data-act="enter" data-id="${esc(c.id)}">${w.enter}</button>${c.id === 'main-hq' ? '' : `<button class="btn small plain" data-act="shut-house" data-id="${esc(c.id)}">${sure === c.id ? w.sure : w.closeB}</button>`}</p>`)).join('')}</div>
      <h3 class="group">${w.canOpen}</h3>${full ? `<p class="tip">${w.noPlot}</p>` : ''}<div class="houses">${Object.values(snap.companyTemplates || {}).filter((t) => !openT.has(t.id) || t.id === 'custom').map((t) => card(PLACE[t.archStyle], pair(BUILDINGS[t.id], 0) || t.label, pair(BUILDINGS[t.id], 1) || t.defaultPurpose, '', `<p><button class="btn small go" data-act="open-house" data-id="${esc(t.id)}" ${full ? 'disabled' : ''}>${w.openB}</button></p>`)).join('')}</div>` };
  },
  cost() {
    const r = report(); const all = Math.max(1, r.totals.totalTokens); const limits = snap.planUsage;
    const line = (label, tokens, pic) => `<div class="line">${pic}<span><b>${esc(label)}</b><i class="meter"><i style="width:${Math.max(2, (tokens / all) * 100)}%"></i></i></span><em>${percent((tokens / all) * 100)}</em></div>`;
    const gauge = (label, n, back, stop) => (n == null ? '' : `<div class="gauge"><p><b>${label}</b><em>${percent(n)}</em></p><i class="meter"><i style="width:${Math.min(100, n)}%"></i>${stop ? `<s style="inset-inline-start:${Math.min(99, stop)}%"></s>` : ''}</i>${back ? `<small>${w.resets(new Date(back * 1000).toLocaleString(w.locale, back * 1000 - Date.now() > 8e7 ? { weekday: 'long', hour: 'numeric', minute: '2-digit' } : { hour: 'numeric', minute: '2-digit' }))}</small>` : ''}</div>`);
    return { title: w.costTitle, hint: w.noKey, body: `${snap.mode === 'live' ? '' : `<p class="note">${w.demoHint}</p>`}${limits ? gauge(w.thisProject, snap.spentFive, 0, snap.limit.five) + gauge(w.five, limits.five, limits.fiveReset) + gauge(w.week, limits.week, limits.weekReset) : `<p class="note">${w.noPlanBar}</p>`}${limitPick(snap.limit, 'limit')}
      <div class="sums two"><p><b>${num(r.totals.totalTokens)}</b>${w.tokens}</p><p><b>${num(r.totals.toolCalls)}</b>${w.tools}</p></div><p class="tip">${w.tokensHint}</p>
      ${repeats()}<h3 class="group">${w.byBuilding}</h3>${r.companies.map((c) => line(companyName(snap.companies[c.companyId] || { name: c.companyName }), c.totalTokens, `<img src="./art/${artOfPlace(snap.companies[c.companyId])}.webp" alt="">`)).join('')}
      <h3 class="group">${w.byPerson}</h3>${r.agents.map((a) => line(`${nameOf(a)}${a.archived ? ` (${w.former})` : ''} · ${w.tier[tierOf(a.llmModel)]}`, a.totalTokens || 0, a.archived ? '<i class="face"></i>' : faceOf({ id: a.agentId }))).join('')}` };
  },
  news() {
    const list = (snap.boardMessages || []).slice(0, 60);
    return { title: w.newsTitle, hint: '', body: list.map(post).join('') || `<p class="none">${w.newsEmpty}</p>` };
  },
  connect() {
    const repo = 'https://github.com/mhamadalshame21334-oss/company-swarm-plugin';
    const code = (t) => `<div class="code" dir="ltr"><pre>${esc(t)}</pre><button class="btn small" data-act="copy">${w.copy}</button></div>`;
    return { title: w.installTitle, hint: w.installHint, body: `<ol class="steps"><li><p>${w.inst[0]}</p>${code('claude plugin marketplace add mhamadalshame21334-oss/company-swarm-plugin\nclaude plugin install company@company-village')}</li><li><p>${w.inst[1]}</p>${code('claude')}</li><li><p>${w.inst[2]}</p>${code('/company:company')}</li></ol><p class="tip">${w.instHelp}</p><p><a href="${repo}#readme" target="_blank" rel="noopener">${w.guide}</a></p>
      <h3 class="group">${w.others}</h3><p class="tip">${w.othersHint}</p>${code(`git clone ${repo}\ncd company-swarm-plugin\n./install.sh --platform cursor`)}` };
  },
  result() {
    const r = snap.result; const files = Object.entries(snap.files || {}).sort((a, b) => (a[1].ts < b[1].ts ? 1 : -1)); const url = (f) => (snap.resultUrl ? snap.resultUrl + f.split(/[\\/]/).map(encodeURIComponent).join('/') : '');
    const link2 = r?.open ? (/^https?:/.test(r.open) ? r.open : url(r.open)) : ''; const view = r?.page ? `srcdoc="${esc(r.page)}" sandbox=""` : link2 ? `src="${esc(link2)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"` : '';
    return { title: r ? r.title : w.resultTitle, hint: r ? w.resultDone : snap.compare ? '' : w.resultNone, wide: !!view, body: `${view ? `<iframe class="show" title="${esc(r.title)}" ${view}></iframe>` : ''}${link2 ? `<p class="acts"><a class="btn go" href="${esc(link2)}" target="_blank" rel="noopener">${w.openBig}</a></p>` : ''}${r ? `<div class="words">${esc(r.summary)}</div>` : ''}${versus(url)}${r ? receipt() : ''}
      <h3 class="group">${w.filesTitle} · ${files.length}</h3>${files.slice(0, 80).map(([f, x]) => { const a = snap.agents[x.by]; return `<p class="file">${a ? faceOf(a) : '<i class="face"></i>'}<span dir="ltr">${url(f) ? `<a href="${esc(url(f))}" target="_blank" rel="noopener">${esc(f)}</a>` : esc(f)}</span><time>${clockOf(x.ts)}</time></p>`; }).join('') || `<p class="none">${w.empty}</p>`}`,
      foot: r ? `<button class="btn plain" data-act="change">${w.askChange}</button><span class="push"></span><button class="btn go" data-act="dock" data-id="project">${w.nextProject}</button>` : '' };
  },
  memory() {
    return { title: w.memoryTitle, hint: w.memoryHint, body: `<ul class="notes">${(snap.memory || []).map((t, i) => `<li><textarea name="note" data-id="${i}" rows="2" maxlength="400" aria-label="${w.note} ${i + 1}">${esc(t)}</textarea><button class="x" data-act="note-cut" data-id="${i}" aria-label="${w.remove}">${icon('shut')}</button></li>`).join('')}</ul>${snap.memory?.length ? '' : `<p class="none">${w.memoryEmpty}</p>`}
      <form class="send" data-form="note"><input name="message" autocomplete="off" maxlength="400" placeholder="${esc(w.noteEx)}" aria-label="${esc(w.newNote)}"><button class="btn go">${w.add}</button></form><p class="tip">${w.memoryWhere}</p>` };
  },
  rules() { return { title: w.rulesTitle, hint: w.rulesHint, body: `${askPick(snap.ask, 'ask')}<h3 class="group">${w.limitTitle}</h3>${limitPick(snap.limit, 'limit')}<p class="tip">${w.rulesNote}</p>` }; },
  away() {
    const n = away; if (!n) return null; const count = (k) => n.news.filter((m) => m.k === k); const doneSteps = count('step').filter((m) => m.step === 'done');
    return { title: w.awayTitle, hint: w.awayHint(n.minutes), body: `<div class="sums"><p><b>${doneSteps.length}</b>${w.awayDone}</p><p><b>${new Set(count('file').map((m) => m.text)).size}</b>${w.awayFiles}</p><p><b>${num(n.tokens)}</b>${w.tokens}</p></div>${snap.questions.length ? `<p class="note">${w.awayAsk(snap.questions.length)}</p>` : ''}
      ${n.news.filter((m) => !['file', 'sent', 'joined'].includes(m.k)).slice(0, 14).map(post).join('') || `<p class="none">${w.awayQuiet}</p>`}`, foot: `${snap.result ? `<button class="btn plain" data-act="dock" data-id="result">${w.dock.result}</button>` : ''}<span class="push"></span><button class="btn go" data-act="close">${w.okay}</button>` };
  },
  who() {
    const a = snap.agents[chosen]; if (!a) return null;
    const c = snap.companies[a.companyId]; let body;
    if (tab === 'chat') {
      const list = [{ sender: 'agent', text: w.reply.hello(nameOf(a), companyName(c)) }, ...(snap.directChats?.[a.id] || [])];
      body = `<div class="chat">${list.map((m) => `<p class="${m.sender === 'user' ? 'me' : 'them'}">${esc(m.text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')}${m.deliveryStatus ? `<small>${w.sent[m.deliveryStatus] || ''}</small>` : ''}</p>`).join('')}</div>
        <div class="ideas">${w.quick.map((q, i) => `<button data-act="quick" data-id="${i}">${esc(q)}</button>`).join('')}</div>`;
    } else if (tab === 'work') {
      const mine = steps().filter((s) => s.owner === a.id);
      body = `<h3 class="group">${w.screen}</h3><div class="monitor" dir="ltr"><b>${esc(a.screenTitle || a.activeFile || '')}</b><pre>${esc((a.screenLines || []).join('\n'))}</pre></div>
        ${mine.length ? `<h3 class="group">${w.planTitle}</h3>${mine.map((s) => `<p class="job"><em class="state ${s.status}">${w.col[s.status] || ''}</em>${esc(stepTitle(s.title))}</p>`).join('')}` : ''}
        <div class="acts">${Object.entries(w.actions).map(([k, t]) => `<button class="btn small" data-act="do" data-id="${k}">${t}</button>`).join('')}</div>
        <div class="two"><label>${w.talkTo}<select name="talk"><option value="">…</option>${agents().filter((x) => x.id !== a.id).map((x) => `<option value="${esc(x.id)}">${esc(nameOf(x))}</option>`).join('')}</select></label>
        <label>${w.moveTo}<select name="move">${companies().map((x) => `<option value="${esc(x.id)}" ${x.id === a.companyId ? 'selected' : ''}>${esc(companyName(x))}</option>`).join('')}</select></label></div>
        <button class="btn small bad" data-act="fire">${sure === a.id ? w.sure : w.letGo}</button>`;
    } else {
      const u = a.usage || {};
      body = `<div class="sums"><p><b>${percent(shareOf(a))}</b>${w.share}</p><p><b>${num(u.totalTokens)}</b>${w.tokens}</p><p><b>${num(u.toolCalls)}</b>${w.tools}</p></div><p class="job">${w.power}: <b>${w.tier[tierOf(a.llmModel)]}</b></p>${snap.mode === 'live' ? '' : `<p class="tip">${w.demoHint}</p>`}`;
    }
    return { title: nameOf(a), hint: `${jobOf(a)}. ${pair(jobRow(a), 1) || ''}`, side: true, portrait: faceOf(a, 'large'), body: `<p class="job"><em class="state ${statusOf(a)}">${w.status[statusOf(a)]}</em>${esc(busyWith(a))}</p><div class="tabs" role="tablist">${Object.entries(w.tabs).map(([k, t]) => `<button role="tab" data-act="tab" data-id="${k}" aria-selected="${tab === k}">${t}</button>`).join('')}</div>${body}`,
      foot: tab === 'chat' ? `<form class="send" data-form="chat"><input name="message" autocomplete="off" maxlength="600" placeholder="${esc(w.write(nameOf(a)))}" aria-label="${esc(w.write(nameOf(a)))}"><button class="btn go">${w.send}</button></form>` : `<button class="btn plain" data-act="enter" data-id="${esc(a.companyId)}">${w.enter}: ${esc(companyName(c))}</button>` };
  },
};
const shareOf = (a) => ((a.usage?.totalTokens || 0) / Math.max(1, report().totals.totalTokens)) * 100;
function report() {
  const rows = [...agents().map((a) => ({ agentId: a.id, name: a.name, llmModel: a.llmModel, companyId: a.companyId, ...a.usage })), ...(snap.archivedUsage || []).map((a) => ({ ...a, archived: true }))];
  const sum = (l, k) => l.reduce((n, x) => n + (x[k] || 0), 0); const of = (l) => ({ totalTokens: sum(l, 'totalTokens'), toolCalls: sum(l, 'toolCalls') });
  return { totals: of(rows), agents: rows.sort((x, y) => (y.totalTokens || 0) - (x.totalTokens || 0)), companies: companies().map((c) => ({ companyId: c.id, companyName: c.name, ...of(rows.filter((r) => r.companyId === c.id && !r.archived)) })) };
}

const answerTeam = (x) => ({ ...draft.answers, ...x.answers });
const allTeams = () => [...(snap.teams || []), ...READY.map((x) => ({ ...x, name: x.name[lang === 'ar' ? 1 : 0] }))];
const lookOf = (m) => m.look || LOOKS[m.id] || FREE[(m.id || '').length % FREE.length];
function makePlan() {
  const team = draft.team && allTeams().find((x) => x.id === draft.team); const a = team ? { ...answersNow(), ...answerTeam(team), team: 'auto' } : answersNow(); const p = recommendStaffing(a);
  if (team?.departments) { // a team the person saved: exactly those people and buildings
    p.departments = [p.departments[0], ...team.departments.map((d) => ({ ...d, enabled: true }))]; p.agents = team.people.map((m) => ({ ...m, enabled: true })); const own = p.agents.map((m) => m.llmModel); fitTeam(p, a, p.agents.map((m) => m.id)); p.agents.forEach((m, i) => { m.llmModel = own[i]; });
  } else fitTeam(p, a, team && team.people.map((m) => m.id));
  const idea = draft.answers.goal.trim().split(/[,.\n،]/)[0].replace(/^(please |i want |build |make |create )?(an? |the |my )?/i, ''); let name = idea.slice(0, 40); if (idea.length > 40) name = name.replace(/\s+\S*$/, ''); if (name) p.projectName = name[0].toUpperCase() + name.slice(1);
  p.agents.forEach((a) => { a.name = a.name.replace(/ \(.*\)$/, ''); a.brief = a.brief?.replace(/ for ".*"$/, ''); });
  // Claude reads the project and writes the real steps. Without it, or when the team is busy, this simple plan is used.
  if (link.live && snap.connected && !agents().some((x) => x.run)) { draft.base = p; draft.wait = true; draft.stamp = null; draft.asked = send('ask_plan', { payload: spoken(p), extra: { goal: draft.answers.goal, answers: a, lang, limit: draft.limit, ask: draft.ask } }); } else draft.plan = p;
}
// The steps in the person's own language, for Claude and for the board
const spoken = (p) => ({ ...p, stories: p.stories.map((s) => ({ ...s, acceptance: stepDone(s), title: stepTitle(s.title) })) });
function writing() {
  const at = snap.draft?.status === 'reading' ? 1 : 0; const pm = snap.agents.pm;
  return { title: w.planning, hint: w.planningHint, body: `<ul class="waits">${w.planWait.map((t, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${esc(t)}</li>`).join('')}</ul>${snap.resting && at === 0 ? `<p class="note">${w.tell.resting}</p>` : ''}${pm?.act?.f && at ? `<p class="tip">${esc(busyWith(pm))}</p>` : ''}`, foot: `<button class="btn plain" data-act="q-back">${w.back}</button><span class="push"></span><button class="btn" data-act="plan-skip">${w.planSkip}</button>` };
}
/** Claude's plan arrived, or the page was opened again while a plan is waiting. */
function planArrives() {
  const d = snap.draft; if (!d || !link.live) return;
  if (!draft && d.extra) draft = { ...freshDraft(), at: QUESTIONS.length - 1, limit: d.extra.limit || firstLimit(), ask: { ...snap.ask, ...d.extra.ask }, answers: { ...freshDraft().answers, ...d.extra.answers, goal: d.extra.goal, team: d.extra.answers?.team === 'full' ? 'full_team' : d.extra.answers?.team || 'auto' }, base: d.payload, wait: true };
  if (d.status !== 'ready' || !draft?.wait) return;
  draft.wait = false; draft.plan = { ...structuredClone(d.payload), size: d.size, why: d.why }; if (open !== 'project') { toast(w.planReady); if (!open) show('project'); }
}
const tenth = (n) => Math.round(n * 10) / 10;
/** What was done twice, counted by the village. */
function repeats() {
  const r = snap.receipt; if (!r?.tokens) return ''; const list = [r.leading && w.repeats.leading(percent((r.leading / r.tokens) * 100)), r.again && w.repeats.again(num(r.again)), r.sharedFiles && w.repeats.shared(r.sharedFiles), r.sentBack && w.repeats.back(r.sentBack), r.freshStarts && w.repeats.fresh(r.freshStarts)].filter(Boolean);
  return `<h3 class="group">${w.repeated}</h3>${list.length ? `<ul class="plain">${list.map((t) => `<li>${t}</li>`).join('')}</ul>` : `<p class="tip">${w.noRepeats}</p>`}`;
}
function receipt() {
  const r = snap.receipt; if (!r?.tokens) return '';
  return `<section class="receipt"><h3 class="group">${w.receipt}</h3><p class="tip">${snap.mode === 'live' ? w.receiptHint : w.demoHint}</p><div class="sums ${r.five == null ? 'two' : ''}"><p><b>${num(r.tokens)}</b>${w.tokens}</p>${r.five == null ? '' : `<p><b><bdi>${tenth(r.five)}%</bdi></b>${w.ofFive}</p>`}<p><b>${r.minutes}</b>${w.minutes}</p></div>
    ${r.people.map((a) => `<div class="line">${snap.agents[a.id] ? faceOf(a) : '<i class="face"></i>'}<span><b>${esc(nameOf(a))}</b><i class="meter"><i style="width:${Math.max(2, (a.tokens / r.tokens) * 100)}%"></i></i></span><em>${num(a.tokens)}</em></div>`).join('')}${repeats()}</section>`;
}
/** The same idea built by one agent and by the team, side by side. */
function versus(url) {
  const c = snap.compare; if (!c) return ''; const { one, team } = c.rounds;
  const card = (name, r) => `<article class="round"><h4>${name}</h4>${!r ? `<p class="tip">${w.notYet}</p>` : !r.done ? `<p class="tip">${w.running}</p>` : `<p><b>${num(r.tokens)}</b> ${w.tokensOf}</p>${r.five == null ? '' : `<p><b><bdi>${tenth(r.five)}%</bdi></b> ${w.ofFive}</p>`}<p><b>${r.minutes}</b> ${w.minutes}</p>${r.checks ? `<p>${w.checks(r.passed, r.checks)}</p>` : ''}${r.note ? `<p class="tip">${esc(r.note)}</p>` : ''}${r.open ? `<a class="btn small" href="${esc(/^https?:/.test(r.open) ? r.open : url(r.open))}" target="_blank" rel="noopener">${w.openThis}</a>` : ''}`}</article>`;
  return `<h3 class="group">${w.compareTitle}</h3><div class="two rounds">${card(w.one, one)}${card(w.theTeam, team)}</div>${one?.done && team?.done && one.tokens ? `<p class="note">${w.verdict(tenth(team.tokens / one.tokens))}</p>` : ''}`;
}
/** Undo for a step that has a save point. */
function undoButton(s) {
  const i = (snap.points || []).findIndex((p) => p.step === s.id); if (i < 0 || s.status === 'backlog') return '';
  return `<button class="btn small plain undo" data-act="undo" data-id="${esc(s.id)}" ${snap.quiet ? '' : `disabled title="${w.undoBusy}"`}>${sure === `undo:${s.id}` ? w.undoSure(snap.points.length - i) : w.undo}</button>`;
}
const askPick = (ask, name) => `<div class="asks">${['delete', 'install', 'online', 'outside'].map((k) => `<label class="check"><input type="checkbox" name="${name}" data-id="${k}" ${ask[k] ? 'checked' : ''}><span><b>${w.askFor[k][0]}</b><small>${w.askFor[k][1]}</small></span></label>`).join('')}</div>`;
const LIMITS = [0, 200000, 500000, 1000000, 2000000, 5000000]; const PARTS = [0, 10, 25, 50, 75, 100];
const limitPick = (l, name) => `<div class="two"><label>${w.limitTokens}<select name="${name}" data-id="tokens">${[...new Set([...LIMITS, l.tokens])].sort((a, b) => a - b).map((n) => `<option value="${n}" ${l.tokens === n ? 'selected' : ''}>${n ? `${num(n)} ${w.tokens}` : w.noLimit}</option>`).join('')}</select></label><label>${w.limitFive}<select name="${name}" data-id="five">${[...new Set([...PARTS, l.five])].sort((a, b) => a - b).map((n) => `<option value="${n}" ${l.five === n ? 'selected' : ''}>${n ? `${n}%` : w.noLimit}</option>`).join('')}</select></label></div><p class="tip">${w.limitHint}</p>`;
const post = (m) => { const a = snap.agents[m.from]; return `<div class="post">${a ? faceOf(a) : '<i class="face"></i>'}<div><b>${esc(a ? nameOf(a) : 'Claude')}</b> <time>${clockOf(m.ts)}</time><p>${esc(newsText(m))}</p></div></div>`; };
const inPlan = () => { const on = new Set(draft.plan.departments.filter((d) => d.enabled !== false).map((d) => d.id)); return draft.plan.agents.filter((a) => a.enabled !== false && on.has(a.companyId)); };
function review() {
  const p = draft.plan; const n = inPlan().length; const makers = inPlan().filter((a) => a.id !== 'pm').length + (draft.compare ? 2 : 0);
  const arch = { product_hq: 'office', ui_ux_agency: 'bakery', game_dev_studio: 'green', video_dev_studio: 'station', security_firm: 'tower' };
  return { title: w.review, hint: w.reviewHint, wide: true, body: `${p.why ? `<p class="note"><b>${w.size[p.size] || ''}.</b> ${esc(p.why)}</p>` : link.live ? `<p class="note">${w.simplePlan}</p>` : ''}<label>${w.projectName}<input name="plan-name" maxlength="40" value="${esc(p.projectName)}"></label>
    <h3 class="group">${w.buildTitle} · ${w.peopleN(n)}</h3><div class="crew">${p.departments.map((d, i) => {
      const main = d.id === 'main-hq'; const on = main || d.enabled !== false; const team = p.agents.map((a, k) => [a, k]).filter(([a]) => a.companyId === d.id);
      return `<section class="${on ? '' : 'closed'}"><header>${picture(arch[d.template] || 'cottage')}<label class="check"><input type="checkbox" data-act="plan-house" data-id="${i}" ${on ? 'checked' : ''} ${main ? 'disabled' : ''}><span><b>${esc(pair(BUILDINGS[d.template], 0) || d.name)}</b><small>${main ? w.always : esc(pair(BUILDINGS[d.template], 1) || d.purpose)}</small></span></label></header>
        ${on ? team.map(([a, k]) => `<div class="row"><label class="check"><input type="checkbox" data-act="plan-person" data-id="${k}" ${a.enabled !== false || a.id === 'pm' ? 'checked' : ''} ${a.id === 'pm' ? 'disabled' : ''}>${face(LOOKS[a.id] || FREE[k % FREE.length])}<span><b>${esc(nameOf(a))}</b><small>${esc(a.id === 'pm' ? w.leads : jobOf(a))}</small></span></label>${a.id === 'pm' ? '' : tierPick(a.llmModel, `name="plan-tier" data-id="${k}"`)}</div>`).join('') : ''}</section>`;
    }).join('')}</div>
    <h3 class="group">${w.steps}</h3><ol class="todo">${p.stories.map((s, i) => `<li><input name="plan-step" data-id="${i}" maxlength="120" value="${esc(stepTitle(s.title))}" aria-label="${w.step} ${i + 1}"><button class="x" data-act="plan-cut" data-id="${i}" aria-label="${w.remove}">${icon('shut')}</button></li>`).join('')}</ol><button class="btn small plain" data-act="plan-add">${w.addStep}</button>
    <h3 class="group">${w.rulesTitle}</h3><p class="tip">${w.rulesHint}</p>${askPick(draft.ask, 'plan-ask')}<h3 class="group">${w.limitTitle}</h3>${limitPick(draft.limit, 'plan-limit')}
    <h3 class="group">${w.compareTitle}</h3><div class="asks one"><label class="check"><input type="checkbox" name="plan-compare" ${draft.compare ? 'checked' : ''}><span><b>${w.compareAsk[0]}</b><small>${w.compareAsk[1]}</small></span></label></div>`,
    foot: `<button class="btn plain" data-act="q-back">${w.back}</button><span class="push tip">${n > 20 ? w.tooMany : esc(w.estimate(makers < 2 ? 's' : makers < 4 ? 'm' : 'l'))}</span><button class="btn go" data-act="start" ${n > 20 || !n ? 'disabled' : ''}>${w.start}</button>` };
}

let lastPanel = '';
function paintPanel() {
  const el = $('panel'); const p = open && PANELS[open]?.();
  document.body.classList.toggle('busy', !!p); document.body.classList.toggle('side', !!p?.side);
  if (!p) { el.hidden = true; lastPanel = ''; if (open === 'who') { open = null; chosen = null; scene?.focus(null); } return; }
  const key = `${open}|${chosen}|${tab}|${draft?.at}|${!!draft?.plan}|${!!draft?.wait}`; const same = key === lastPanel; lastPanel = key;
  const f = document.activeElement; const keep = same && el.contains(f) && f.name ? { name: f.name, id: f.dataset.id, value: f.value, a: f.selectionStart, b: f.selectionEnd } : null;
  const act = same && el.contains(f) && f.dataset.act ? [f.dataset.act, f.dataset.id] : null;
  const typed = same && el.querySelector('[name=message]')?.value; const later = same && el.querySelector('[name=later]')?.checked; const scroll = same ? el.querySelector('.body')?.scrollTop : 0;
  el.hidden = false; el.className = `${p.wide ? 'wide' : ''} ${p.side ? 'side' : ''} ${same ? '' : 'pop'}`; el.setAttribute('aria-label', p.title);
  el.innerHTML = `<header>${p.portrait || ''}<div><h2 tabindex="-1">${esc(p.title)}</h2>${p.hint ? `<p>${esc(p.hint)}</p>` : ''}</div><button class="x" data-act="close" aria-label="${w.close}">${icon('shut')}</button></header><div class="body">${p.body}</div>${p.foot ? `<footer>${p.foot}</footer>` : ''}`;
  const body = el.querySelector('.body'); body.scrollTop = scroll || 0;
  if (typed) el.querySelector('[name=message]').value = typed; if (later) el.querySelector('[name=later]').checked = true;
  if (open === 'who' && tab === 'chat' && body.querySelectorAll('.chat p').length > 1) body.scrollTop = 1e6;
  if (keep) { const n = [...el.querySelectorAll(`[name="${keep.name}"]`)].find((x) => x.dataset.id === keep.id); if (n) { n.focus({ preventScroll: true }); if (n.tagName !== 'SELECT' && n.type !== 'checkbox') { n.value = keep.value; n.setSelectionRange?.(keep.a, keep.b); } } } else if (act) [...el.querySelectorAll(`[data-act="${act[0]}"]`)].find((x) => x.dataset.id === act[1])?.focus({ preventScroll: true });
  else if (!same) el.querySelector('h2').focus({ preventScroll: true });
}
function show(name) {
  if (name !== 'who') { chosen = null; scene?.focus(null); }
  open = name; sure = null; paintPanel(); paintDock(); paintTags(); scene?.ring(chosen);
}
async function meet(id) {
  const a = snap.agents[id]; if (!a) return;
  chosen = id; open = 'who'; tab = 'chat'; sure = null; send('clear_unread', { agentId: id });
  paintPanel(); paintDock();
  if (!crowd().some((x) => x.id === id)) await enter(a.companyId);
  frameWorker(); scene?.ring(id); paintTags();
}
function frameWorker() {
  if (!scene || !chosen) return;
  const p = $('panel').getBoundingClientRect(); const narrow = innerWidth < 760; const rtl = lang === 'ar';
  scene.focus(chosen, narrow ? { bottom: p.height, top: 100 } : rtl ? { left: p.width } : { right: p.width });
}

// ---------- talking to the company ----------
const send = (rpc, payload = {}) => link.send(rpc, payload);
let queued = false;
function refresh() { // many events can arrive together, paint once
  if (queued) return; queued = true;
  setTimeout(() => { queued = false; paintTop(); paintDock(); paintCards(); enter(place, true); moods(); if (!['hire', 'project', 'memory', 'result'].includes(open) || lastPhase !== phaseKey()) paintPanel(); lastPhase = phaseKey(); paintTags(); }, 0);
}
let wanted = null; let lastPhase = ''; const phaseKey = () => [snap.phase, snap.draft?.status, snap.resting && !!draft?.wait, open === 'result' && JSON.stringify([snap.compare, snap.receipt?.people.length])].join();
function onMessage(msg) {
  if (msg.type === 'lost') { lost = true; paintTop(); return; }
  if (msg.type === 'failed') { toast(msg.error || w.failed); return; }
  lost = false; if (msg.snapshot) snap = msg.snapshot; if (!scene && !document.body.classList.contains('ready')) return;
  planArrives(); if (msg.event) onEvent(msg.event.type, msg.event.payload || {}); refresh();
}
function onEvent(type, p) {
  if (type === 'agent:spawn' && wanted && p.agent) { const { look, where } = wanted; const { id } = p.agent; wanted = null; if (look) { looks[id] = look; store.set('looks', looks); } setTimeout(() => { enter(where).then(() => speak(id, w.reply.hello(nameOf(snap.agents[id]), companyName(snap.companies[where])))); }, 30); }
  if (type === 'agent:handoff') {
    const s = p.storyId && steps().find((x) => x.id === p.storyId); if (p.to !== p.from) scene?.visit(p.from, p.to, p.step === 'check' ? 'box' : null);
    const line = s ? `${w.stepWord[p.step]}: ${stepTitle(s.title)}` : p.text; if (line) speak(p.from, line); if (p.step === 'done') sound.playChime?.(784);
  }
  if (type === 'board:post' && p.message.k === 'step') { const s = steps().find((x) => x.id === p.message.storyId); if (s && snap.mode !== 'live') speak(p.message.from, `${w.stepWord[p.message.step]}: ${stepTitle(s.title)}`); }
  if (type === 'speak') { speak(p.agentId, p.text); if (open !== 'who' || chosen !== p.agentId) sound.playChime?.(660); }
  if (type === 'question') { sound.playChime?.(880); const a = snap.agents[p.question.worker]; if (a && !open && place !== HOME && a.companyId !== place) enter(a.companyId); }
  if (type === 'project:start' && link.live) enter('main-hq');
  if (type === 'plan:update' && p.finished) { toast(snap.result?.title || w.finished); scene?.cheer(); sound.playChime?.(1046); setTimeout(() => { if (!open && snap.result) show('result'); }, 3500); }
  if (type === 'lighting:change' || type === 'lighting') scene?.light(snap.lighting);
}

// ---------- while you were away ----------
function seen() { if (!document.hidden) store.set('seen', { at: Date.now(), tokens: report().totals.totalTokens, project: snap.project.startedAt || snap.project.name }); }
function welcomeBack() {
  const last = store.get('seen', null); if (!last || document.hidden || last.project !== (snap.project.startedAt || snap.project.name)) return; const gap = Date.now() - last.at; if (gap < 180000) return;
  const news = snap.boardMessages.filter((m) => new Date(m.ts) > last.at); if (!news.length && !snap.questions.length) return;
  away = { minutes: Math.round(gap / 60000), news, tokens: Math.max(0, report().totals.totalTokens - last.tokens) }; if (!open || open === 'result') show('away');
}

// ---------- what the buttons do ----------
const twice = (id, run) => { if (sure === id) { sure = null; run(); } else { sure = id; paintPanel(); } };
const val = (n) => $('panel').querySelector(`[name="${n}"]`)?.value.trim();
function keepHire() { if (open === 'hire') Object.assign(hire, { name: val('hire-name'), role: val('hire-role'), where: val('hire-where'), power: val('hire-power'), brief: val('hire-brief') }); }
function keepNotes(tell) { const n = [...$('panel').querySelectorAll('[name=note]')].map((x) => x.value.trim()); if (n.length === snap.memory.length) snap.memory = n; if (tell) send('memory', { notes: snap.memory }); }
function keepPlan() {
  if (!draft?.plan || open !== 'project') return;
  draft.plan.projectName = val('plan-name') || draft.plan.projectName;
  $('panel').querySelectorAll('[name=plan-step]').forEach((n) => { const s = draft.plan.stories[n.dataset.id]; if (s && n.value.trim() && n.value.trim() !== stepTitle(s.title)) s.title = n.value.trim(); });
}
const ACTS = {
  dock(id) { if (id === 'village') { show(null); enter(HOME); } else { if (id === 'hire') hire = null; show(open === id ? null : id); } },
  close() { keepPlan(); show(null); },
  enter(id) { if (open !== 'who' || snap.agents[chosen]?.companyId !== id) show(null); enter(id); },
  who: meet,
  tab(id) { tab = id; sure = null; paintPanel(); },
  lang() { keepPlan(); keepHire(); lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); speakLanguage(); },
  light() { const next = { day: 'golden', golden: 'night', night: 'day' }[snap.lighting] || 'golden'; send('lighting', { lighting: next }); },
  sound() { soundOn = sound.toggle(); paintTop(); },
  reply(id, el) { send('answer', { id, answer: el.dataset.say }); },
  change() { const lead = snap.agents.pm || agents()[0]; if (lead) meet(lead.id); },
  'ready-team'(id) { draft.team = draft.team === id ? null : id; paintPanel(); },
  'save-team'() { const name = snap.project.name; const team = { id: `t${Date.now().toString(36)}`, name, answers: {}, people: agents().map((a) => ({ id: a.id, name: a.name, title: a.title, rolePreset: a.rolePreset, companyId: a.companyId, llmModel: a.llmModel, brief: a.brief, look: cast[a.id] || looks[a.id] })), departments: companies().filter((c) => c.id !== 'main-hq').map((c) => ({ id: c.id, name: c.name, template: c.template })) }; const kept = (snap.teams || []).filter((x) => x.name !== name); if (snap.mode === 'live' && snap.project.answers) team.answers = { projectType: snap.project.answers.projectType, deliverables: snap.project.answers.deliverables }; send('teams', { teams: [team, ...kept] }); toast(w.teamSaved(name)); },
  'note-cut'(i) { keepNotes(); const notes = [...snap.memory]; notes.splice(i, 1); send('memory', { notes }).then(paintPanel); snap.memory = notes; paintPanel(); },
  play() { send('demo', { on: !snap.playing }); },
  idea(_, el) { const t = $('panel').querySelector('textarea'); t.value = el.textContent; draft.answers.goal = t.value; t.focus(); },
  answer(id) {
    const q = QUESTIONS[draft.at];
    if (q.type === 'multi') { const now = answersNow().deliverables; draft.answers.deliverables = now.includes(id) ? now.filter((x) => x !== id) : [...now, id]; } else { draft.answers[q.id] = id; draft.team = null; if (q.id === 'projectType') draft.answers.deliverables = null; }
    paintPanel();
  },
  'q-next'() {
    if (!draft.answers.goal.trim()) { toast(w.needIdea); $('panel').querySelector('textarea')?.focus(); return; }
    if (!draft.team && draft.at < QUESTIONS.length - 1) draft.at += 1; else makePlan();
    paintPanel();
  },
  'plan-skip'() { draft.plan = draft.base; draft.wait = false; send('drop_plan'); paintPanel(); },
  undo(id) { twice(`undo:${id}`, () => { send('undo', { id }); }); }, redo() { send('redo'); },
  'q-skip'() { makePlan(); paintPanel(); },
  'q-back'() { if (draft.wait || snap.draft) send('drop_plan'); if (draft.wait) draft.wait = false; else if (draft.plan) draft.plan = null; else draft.at -= 1; paintPanel(); },
  'plan-house'(i) { keepPlan(); const d = draft.plan.departments[i]; d.enabled = d.enabled === false; draft.plan.agents.forEach((a) => { if (a.companyId === d.id) a.enabled = d.enabled; }); paintPanel(); },
  'plan-person'(i) { keepPlan(); const a = draft.plan.agents[i]; a.enabled = a.enabled === false; paintPanel(); },
  'plan-cut'(i) { keepPlan(); draft.plan.stories.splice(i, 1); paintPanel(); },
  'plan-add'() { keepPlan(); const s = draft.plan.stories; s.push({ id: `S${Date.now().toString(36)}`, title: w.newStep, status: 'backlog', owner: inPlan()[0]?.id || 'pm', companyId: 'main-hq', acceptance: [] }); paintPanel(); const all = $('panel').querySelectorAll('[name=plan-step]'); all[all.length - 1].select(); },
  start() {
    keepPlan(); const plan = draft.plan; const on = new Set(inPlan().map((a) => a.id));
    plan.agents = plan.agents.filter((a) => on.has(a.id)); // people in closed buildings stay home
    plan.stories.forEach((s) => { s.acceptance = stepDone(s); s.title = stepTitle(s.title); s.status = 'backlog'; if (!on.has(s.owner)) s.owner = plan.agents[0].id; }); // from here on in the person's own language
    plan.agents.forEach((a) => { if (a.look) looks[a.id] = a.look; }); plan.mission = draft.answers.goal; const mine = draft.team && allTeams().find((x) => x.id === draft.team); const answers = mine ? answerTeam(mine) : answersNow();
    send('apply_staffing', { payload: plan, extra: { goal: draft.answers.goal, answers, lang, limit: draft.limit, ask: draft.ask, compare: draft.compare } }); draft = null; show(null); shown = null; enter('main-hq'); toast(link.live && snap.resting ? w.tell.resting : w.started);
  },
  pick(id) { if (picked.has(id)) picked.delete(id); else picked.add(id); paintPanel(); },
  'fire-many'() { twice('many', () => { send('bulk_fire_agents', { agentIds: [...picked], reason: 'Let go from the team panel' }); picked.clear(); refresh(); }); },
  look(id) { keepHire(); hire.look = id; paintPanel(); },
  'hire-now'() {
    keepHire(); if (!hire.name) { toast(w.needName); $('panel').querySelector('[name=hire-name]').focus(); return; }
    if (agents().length >= (snap.maxWorkers || 20)) { toast(w.tooMany); return; }
    wanted = { look: hire.look, where: hire.where };
    const { name } = hire; send('hire_agent', { payload: { name, companyId: hire.where, rolePreset: hire.role, title: JOBS[hire.role]?.[0], llmModel: TIERS[hire.power], brief: hire.brief || JOBS[hire.role]?.[1] } });
    hire = null; show(null); toast(w.hired(name));
  },
  'look-left'() { scene.turn(-18); }, 'look-right'() { scene.turn(18); }, 'look-in'() { scene.zoom(0.8); }, 'look-out'() { scene.zoom(1.25); }, 'look-rest'() { if (open === 'who') show(null); scene.rest(); },
  'walk-to'(id) { if (id === 'out') goOut(); else if (!scene.walkTo(+id || id)) goIn(id); },
  near() { const n = scene?.near(); if (n) DO[n.k](n.id); },
  me(look) { mine = look; store.set('me', look); paintPanel(); enter(place, true).then(paintTurn); },
  villager(art) { hire = { look: art }; show('hire'); },
  'open-house'(id) { const before = new Set(Object.keys(snap.companies)); send('create_company', { payload: { template: id, name: snap.companyTemplates[id].label, spawnStarterTeam: agents().length < 18 } }); setTimeout(() => { const c = companies().find((x) => !before.has(x.id)); if (c) { show(null); enter(c.id); toast(w.opened(companyName(c))); } }, link.live ? 500 : 0); },
  'shut-house'(id) { twice(id, () => { const n = companyName(snap.companies[id]); send('delete_company', { companyId: id }); toast(w.closed(n)); refresh(); }); },
  do(id) { send('agent_action', { agentId: chosen, action: id }); scene?.hop(chosen); },
  fire() { twice(chosen, () => { const n = nameOf(snap.agents[chosen]); send('fire_agent', { agentId: chosen, reason: 'Let go from the village' }); show(null); toast(w.left(n)); }); },
  quick(i, el) { const a = snap.agents[chosen]; if (i === '2') { tab = 'work'; paintPanel(); return; } send('quick', { agentId: chosen, message: el.textContent, answer: i === '1' ? (asking(a) ? w.reply.stuck : w.reply.fine) : w.reply.doing(busyWith(a)) }); }, // answered from what the village already knows, so it uses nothing of the plan
  copy(_, el) { navigator.clipboard?.writeText(el.previousElementSibling.textContent).then(() => { el.textContent = w.copied; }, () => {}); },
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACTS[el.dataset.act]?.(el.dataset.id, el); });
document.addEventListener('input', (e) => { if (e.target.name === 'goal') draft.answers.goal = e.target.value; });
document.addEventListener('change', (e) => {
  const { name, value, dataset } = e.target;
  if (name === 'plan-tier') draft.plan.agents[dataset.id].llmModel = TIERS[value];
  if (name === 'ask') send('rules', { ask: { [dataset.id]: e.target.checked } }); if (name === 'limit') send('rules', { limit: { ...snap.limit, [dataset.id]: +value } });
  if (name === 'plan-compare') { keepPlan(); draft.compare = e.target.checked; paintPanel(); }
  if (name === 'plan-ask') draft.ask[dataset.id] = e.target.checked; if (name === 'plan-limit') draft.limit[dataset.id] = +value; if (name === 'note') keepNotes(true);
  if (name === 'move') send('move_agent', { agentId: chosen, companyId: value });
  if (name === 'talk' && value) send('agent_action', { agentId: chosen, action: 'handoff', to: value });
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target; const message = f.message.value.trim(); if (!message) return;
  f.message.value = ''; if (f.dataset.form === 'reply') send('answer', { id: f.dataset.id, answer: message }); else if (f.dataset.form === 'note') { keepNotes(); snap.memory = [...snap.memory, message]; send('memory', { notes: snap.memory }).then(() => { paintPanel(); $('panel').querySelector('[name=message]')?.focus(); }); } else send('chat', { agentId: chosen, message });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) ACTS.close();
  if (!scene || typing(e)) return; if (KEYS[e.code] || e.code.startsWith('Shift')) { held.add(e.code); push(); if (e.code.startsWith('Arrow') && !e.target.closest?.('#panel')) e.preventDefault(); return; }
  if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat && open === null) { ACTS.near(); e.preventDefault(); }
  const by = { '+': 'in', '=': 'in', '-': 'out' }[e.key]; if (by) ACTS[`look-${by}`]();
});
document.addEventListener('keyup', (e) => { if (held.delete(e.code)) push(); }); addEventListener('blur', () => { held.clear(); push(); });

function speakLanguage() {
  w = WORDS[lang]; document.documentElement.lang = lang; document.documentElement.dir = w.dir;
  link.language?.(lang); paintTop(); paintPlaces(); paintDock(); paintCards(); paintTurn(); moods(); lastPanel = ''; paintPanel(); paintTags(); frameWorker();
}

// ---------- mouse and touch on the scene ----------
const clampWheel = (d) => Math.max(-120, Math.min(120, d));
function watchPointer() {
  const c = $('scene'); let down = null;
  const touch = new Map(); let gap = 0;
  const apart = () => { const [a, b] = [...touch.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  c.addEventListener('wheel', (e) => { e.preventDefault(); scene.zoom(Math.exp(clampWheel(e.deltaY) * 0.0011)); }, { passive: false });
  c.addEventListener('pointerdown', (e) => { touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touch.size === 2) gap = apart(); down = { x: e.clientX, y: e.clientY, far: false }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => {
    scene.look((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (touch.has(e.pointerId)) touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touch.size === 2) { const g = apart(); if (gap) scene.zoom(gap / g); gap = g; if (down) down.far = true; return; }
    if (down) { if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) down.far = true; if (down.far) { scene.drag(e.movementX, e.movementY); } return; }
    const hit = scene.pick(e.clientX, e.clientY); c.style.cursor = hit ? 'pointer' : '';
    if (hit !== ring) { ring = hit; scene.ring(hit || chosen); paintTags(); }
  });
  c.addEventListener('pointerup', (e) => {
    touch.delete(e.pointerId); if (touch.size) return;
    const click = down && !down.far; down = null; if (!click) return;
    const hit = scene.pick(e.clientX, e.clientY);
    if (!hit) { if (open === 'who') show(null); scene.walk(e.clientX, e.clientY); return; } if (hit === 'me') { show('you'); return; } if (hit.startsWith('door:')) { scene.walkTo(hit.slice(5)); return; }
    if (hit.startsWith('screen:')) { meet(hit.slice(7)).then(() => { tab = 'work'; paintPanel(); }); return; }
    if (hit.startsWith('villager')) { scene.hop(hit); const art = lookIn(hit); ACTS.villager(art); } else meet(hit);
  });
  c.addEventListener('pointercancel', (e) => { touch.delete(e.pointerId); down = null; });
}

async function boot() {
  $('wait').textContent = w.opening; document.documentElement.lang = lang; document.documentElement.dir = w.dir;
  link = await connect(lang, onMessage); snap = link.snapshot;
  try {
    painted = await fetch('./art/people.json').then((r) => r.json());
    scene = createStage($('scene')); scene.resize(); scene.light(snap.lighting); watchPointer(); watchStick(); scene.onEnter(goIn); scene.onLeave(goOut);
  } catch (e) { scene = null; document.body.classList.add('flat'); toast(w.noScene); }
  place = '';
  speakLanguage();
  await enter(HOME, true);
  document.body.classList.add('ready'); if (scene && !store.get('walked', false)) { toast(matchMedia('(pointer: coarse)').matches ? w.walk.touch : w.walk.hint); store.set('walked', true); }
  if (scene) {
    addEventListener('resize', () => { scene.resize(); frameWorker(); });
    const loop = (t) => { if (!window.still) { scene.frame(t); placeTags(); offer(); if (soundOn) sound.playKeyClick(crowd().filter((a) => a.status === 'working').length); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  window.preview = { scene, step: (n = 90) => { for (let i = 0; i < n; i++) scene.frame(i * 16, true); placeTags(); offer(); }, acts: ACTS, get snap() { return snap; }, link };
  planArrives(); if (link.live && (snap.phase === 'empty' || draft)) show('project'); welcomeBack(); seen(); setInterval(seen, 20000); setInterval(paintTop, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { welcomeBack(); seen(); } });
}
boot();
