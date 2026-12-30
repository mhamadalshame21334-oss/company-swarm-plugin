// The companies: screens, people and floors. Everything shown comes from the snapshot that link.js brings.
import { OfficeAudioEngine } from '../js/audio-engine.js';
import { connect } from './link.js';
import { CREW, DEPARTMENTS, MAX_AGENTS, MAX_FLOORS, STRUCTURES, TYPES, floorsOf, peopleFor, person, simplePlan, suggested } from './structure.js';
import { CABLE } from './cables.js';
import { createStage } from './stage.js';
import { WORDS, BUILDINGS, JOBS, TITLES, NAMES, STEPS, READY } from './words.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(`village_${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`village_${k}`, JSON.stringify(v)); } catch { /* private window */ } } };

const HOME = 'home'; const START = 'start'; // START is the cottage where a new company begins
// Who looks like whom
const LOOKS = {
  pm: 'office-4', po: 'office-1', 'frontend-dev': 'office-3', 'backend-dev': 'office-0', architect: 'office-2', 'qa-verifier': 'x-office-front', release: 'station-3', 'sec-auditor': 'tower-0',
  designer: 'bakery-1', kiki: 'bakery-2', chihiro: 'bakery-0', 'game-designer': 'green-2', 'gameplay-dev': 'green-1', 'game-artist': 'green-0',
  solo: 'x-botanist-front', 'video-director': 'station-1', 'vfx-editor': 'station-4', 'sound-producer': 'station-2',
};
const WEAR = ['x-office-front', 'x-baker-front', 'x-botanist-front', 'office-3', 'office-4', 'bakery-0', 'bakery-3', 'green-0', 'green-3', 'station-0', 'station-1', 'station-2', 'station-3', 'office-0', 'office-1', 'office-2', 'green-1', 'green-2', 'station-4', 'station-5', 'tower-0', 'tower-1', 'tower-2'];
const FREE = WEAR.slice(0, 13);
const TIERS = { quick: 'haiku', balanced: 'sonnet', strong: 'opus' };
const tierOf = (m = '') => (/carbon|opus/i.test(m) ? 'strong' : /neon|sonnet/i.test(m) ? 'balanced' : 'quick');
const STATUS = ['working', 'war_room', 'waiting', 'idle', 'blocked', 'done'];
const DOCK = ['village', 'project', 'plan', 'map', 'result', 'team', 'build', 'memory', 'rules', 'cost', 'news', 'connect'];
const COLS = ['backlog', 'in_progress', 'qa', 'done'];

let lang = store.get('lang', (navigator.language || '').startsWith('ar') ? 'ar' : 'en');
let w = WORDS[lang];
let snap = null; let link = null; let lost = false; let away = null; let scene = null;
let place = 'main-hq'; let at = null; // at: the company you are in, null is the one of this project
let made = null;  let mine = store.get('me', 'x-botanist-front'); let open = null; let chosen = null; let tab = 'chat'; let soundOn = false;
let draft = null; let hire = null; let picked = new Set(); let sure = null; let shown = null; let ring = null;
const looks = store.get('looks', {}); const bubbles = new Map(); const sound = new OfficeAudioEngine();

// ---------- words for company data ----------
const pair = (row, i) => row && row[(lang === 'ar' ? 2 : 0) + i];
const nameOf = (a) => (lang === 'ar' && NAMES[a?.name]) || a?.name || '';
const jobRow = (a) => TITLES[a.id] || JOBS[a.rolePreset];
const jobOf = (a) => here()?.live && a.title ? a.title : pair(jobRow(a), 0) || a.title || '';
const companyName = (c) => {
  if (!c) return '';
  const stock = ['Software Development HQ', 'UI/UX Design Studio', 'Game Development Studio', 'Video Development Studio', 'Security Observatory', 'Main office', DEPARTMENTS[c.template]?.label];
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
const staff = (id) => crewNow().filter((a) => a.companyId === id);
const colourOf = (c) => DEPARTMENTS[c?.template]?.colour || '#a67c56';
const tile = (c, n) => `<span class="tile" style="--c:${colourOf(c)}">${n}</span>`;

// ---------- all companies. Your own is live, the others are the card that each one wrote about itself ----------
const own = () => ({ id: snap.id || 'here', own: true, open: true, name: snap.project?.name, phase: snap.phase, state: snap.questions?.length ? 'ask' : agents().some((a) => a.status === 'working') ? 'working' : snap.phase === 'finished' ? 'done' : 'ready', steps: { done: steps().filter((s) => s.status === 'done').length, all: steps().length }, floors: companies(), people: agents() });
const town = () => { const list = (snap.city || []).map((c) => (c.own ? own() : c)); if (!snap.lobby && !list.some((c) => c.own)) list.unshift(own()); return list; };
const isOwn = () => !snap.lobby && (!at || at === (snap.id || 'here'));
const here = () => (isOwn() ? own() : town().find((c) => c.id === at));
const floorsNow = () => (isOwn() ? companies() : (here()?.floors || []).map((f, i) => ({ ...f, plotIndex: i })));
const crewNow = () => (isOwn() ? agents() : (here()?.people || []).map((p) => ({ id: p.id, name: p.name, title: p.title, rolePreset: p.role, companyId: p.floor, llmModel: p.model, status: p.status || 'idle', brief: p.doing || '', currentActivity: p.doing || '', screenTitle: p.doing || '', asleep: !here().live })));
const linksNow = () => (isOwn() ? snap.links : here()?.links) || [];
const hash = (t = '') => [...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
let cast = {};
function dress() {
  cast = {}; const used = new Set(); const all = [...new Map([...agents(), ...crewNow()].map((a) => [a.id, a])).values()];
  for (const a of all) { const like = looks[a.id] || LOOKS[a.id]; if (like) { cast[a.id] = like; used.add(like); } }
  for (const a of all) if (!cast[a.id]) { const from = hash(a.id) % WEAR.length; const look = [...WEAR.slice(from), ...WEAR].find((x) => !used.has(x)) || WEAR[from]; cast[a.id] = look; used.add(look); }
}
const face = (art, cls = '') => `<i class="face ${cls}" style="background-image:url(./art/${esc(art)}.webp)"></i>`;
const faceOf = (a, cls) => face(cast[a.id] || LOOKS[a.id] || 'x-office-front', cls);
/** A little drawing of a building with its real floors. */
function tower(c) {
  const f = c.floors?.length ? c.floors : [{ template: 'product_hq' }]; const n = f.length; const h = 13; const top = 22; const lit = c.own || c.open; const y = (i) => top + (n - 1 - i) * h;
  return `<svg class="tower" viewBox="0 0 64 ${top + n * h + 3}" aria-hidden="true"><path d="M4 ${top}L14 6H50L60 ${top}Z" fill="#b0523c" stroke="#3a2a20" stroke-width="2"/>${f.map((x, i) => `<rect x="8" y="${y(i)}" width="48" height="${h}" fill="#f1e4c4" stroke="#3a2a20" stroke-width="1.5"/><rect x="8" y="${y(i)}" width="48" height="3" fill="${colourOf(x)}"/>${[14, 28, 42].map((u) => (i || u !== 28 ? `<rect x="${u}" y="${y(i) + 5}" width="8" height="6" fill="${lit ? '#ffd873' : '#7a8b91'}" stroke="#3a2a20"/>` : '<path d="M28 ' + (y(0) + h) + 'v-8h8v8z" fill="#754d37" stroke="#3a2a20"/>')).join('')}`).join('')}</svg>`;
}

const crowd = () => (place === HOME ? [] : staff(place));
/** What stands on the square: one building for every company, and the cottage where a new one begins. Only people who really work here are shown, inside. */
function square() {
  const all = town(); const six = all.slice(0, 6); const mineAt = all.findIndex((c) => c.own); if (mineAt > 5) six[5] = all[mineAt];
  return { kind: 'square', key: 'square', houses: [...six.map((c, i) => ({ id: c.id, plot: i, art: 'company', look: hash(c.id), floors: (c.floors?.length ? c.floors : [{}]).slice(0, MAX_FLOORS).map((f) => ({ colour: colourOf(f), lit: !!(c.own || c.open) })) })), { id: START, plot: 'home', art: 'cottage' }] };
}
function office(id) {
  const c = floorsNow().find((x) => x.id === id); const team = new Set(staff(id).map((a) => a.id)); const far = new Set(); for (const l of linksNow()) if (team.has(l.a) !== team.has(l.b)) far.add(team.has(l.a) ? l.b : l.a);
  return { kind: 'floor', key: `${at || 'own'}:${id}`, floor: c.plotIndex, department: c.template, colour: colourOf(c), people: team.size, sockets: [...far].filter((x) => crewNow().some((a) => a.id === x)).slice(0, 8) };
}
let visit = 0;
async function enter(id, quick) {
  if (id !== HOME && !floorsNow().some((c) => c.id === id)) id = isOwn() || !here() ? HOME : floorsNow()[0]?.id || HOME;
  const from = !shown ? null : place === HOME || (id !== HOME && at !== wasAt) ? { kind: 'out' } : id === HOME ? at || snap.id || 'here' : { kind: 'lift' }; const moved = id !== place || at !== wasAt; place = id; wasAt = at; dress();
  const plan = id === HOME ? square() : office(id); const people = crowd().map((a) => ({ id: a.id, look: cast[a.id] })); const key = JSON.stringify([plan, people, mine]);
  paintPlaces(); if (key === shown) return;
  shown = key; const turn = ++visit; const canvas = $('scene'); canvas.setAttribute('aria-label', id === HOME ? w.square : companyName(floorsNow().find((c) => c.id === id)));
  if (!scene) { paintTags(); return; }
  if (moved && !quick) { canvas.classList.add('shut'); await new Promise((r) => { setTimeout(r, 330); }); if (turn !== visit) return; }
  await scene.open(plan, people, mine, moved ? from : null); if (turn !== visit) return;
  moods(); paintTop(); paintTags(); paintTurn(); paintDock(); canvas.classList.remove('shut');
}
let wasAt = null;
const moods = () => { scene?.working(town().filter((c) => c.own ? agents().some((a) => statusOf(a) === 'working') : c.open && c.state === 'working').map((c) => c.id)); scene?.act(Object.fromEntries(crewNow().map((a) => [a.id, { status: statusOf(a), asleep: a.asleep, k: a.act?.k, name: nameOf(a), doing: busyWith(a), title: a.screenTitle || a.activeFile, lines: a.screenLines || [], dir: w.dir }])), linksNow()); };

function paintTurn() {
  const el = $('turn'); el.hidden = !scene; if (el.hidden) return;
  el.innerHTML = [['left', 'left'], ['right', 'right'], ['in', 'plus'], ['out', 'minus'], ['rest', 'home']].map(([k, i]) => `<button class="x" data-act="look-${k}" aria-label="${w.view[k]}" title="${w.view[k]}">${icon(i)}</button>`).join('') + `<button class="x you" data-act="dock" data-id="you" aria-label="${w.walk.you}" title="${w.walk.you}">${face(mine)}</button>`;
}
let tagNodes = [];
function paintTags() {
  const list = scene ? crowd().filter((a) => scene.ids().includes(a.id)) : [];
  $('tags').innerHTML = list.map((a) => {
    const say = bubbles.get(a.id);
    return `<button class="tag ${a.id === chosen ? 'on' : ''}" data-tag="${esc(a.id)}" data-act="who" data-id="${esc(a.id)}">${say ? `<q>${esc(say)}</q>` : ''}<b><i class="dot ${statusOf(a)}"></i>${esc(nameOf(a))}<small>${esc(a.asleep ? modelName(a) : doingOf(a) || modelName(a))}</small></b></button>`;
  }).join('') + '';
  if (scene) $('tags').insertAdjacentHTML('beforeend', scene.signs().map((s) => { const [text, more, cls] = signText(s); return `<button class="tag door ${cls || ''}" data-sign="${esc(s.id)}" ${s.kind === 'wire' ? 'disabled' : ''} data-act="walk-to" data-id="${esc(s.id)}"><b>${esc(text)}${more ? `<small>${esc(more)}</small>` : ''}</b></button>`; }).join(''));
  tagNodes = [...$('tags').children]; placeTags();
}

function signText(s) { // the words on a sign over a door, a lift or a cable plug
  if (s.kind === 'wire') { const a = crewNow().find((x) => x.id === s.who); const f = floorsNow().find((c) => c.id === a?.companyId); return [nameOf(a), f ? w.co.floorN(f.plotIndex) : '', 'wire']; }
  if (s.kind === 'out') return [w.walk.out]; if (s.kind === 'lift') return [w.co.lift]; if (s.kind === 'board') return [w.co.all]; if (s.kind === 'plot') return [w.co.free]; if (s.id === START) return [w.co.make];
  const c = town().find((x) => x.id === s.id); if (!c) return ['']; const ask = c.state === 'ask'; return [c.name || w.noPlan, ask ? w.co.state.ask : `${w.co.state[c.state] || ''}${c.steps?.all ? ` · ${c.steps.done}/${c.steps.all}` : ''}`, ask ? 'ask' : c.open || c.own ? '' : 'shut'];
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
const DO = { who: (id) => meet(id), door: (id) => goIn(id), out: () => goOut(), lift: () => show('build'), board: () => show('village'), plot: () => ACTS['new-company']() };
const goIn = (id) => { if (open !== null) show(null); if (id === START) { ACTS['new-company'](); return; } at = id; enter(floorsNow()[0]?.id || HOME); };
const goOut = () => { if (open !== null) show(null); enter(HOME); };
function offer() { // the button for what is right next to you
  const el = $('prompt'); const n = open === null && !document.querySelector('#scene.shut') ? scene.near() : null; const key = n && `${n.k}|${n.id}|${lang}`; if (key === prompt) return; prompt = key; el.hidden = !n; if (!n) return;
  const who = crewNow().find((a) => a.id === n.id); const text = n.k === 'who' ? w.walk.talk(nameOf(who)) : n.k === 'door' ? (n.id === START ? w.co.make : w.walk.go(town().find((c) => c.id === n.id)?.name || '')) : { out: w.walk.out, lift: w.co.lift, board: w.co.all, plot: w.co.make }[n.k];
  el.innerHTML = `<kbd>E</kbd>${esc(text)}`; el.dataset.id = n.k;
}
const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1] }; const held = new Set(); // places on the keyboard, so it works in every language
const push = () => { let x = 0; let y = 0; let turn = 0; for (const k of held) if (KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; turn += KEYS[k][2] || 0; } scene?.steer(x, y, held.has('ShiftLeft') || held.has('ShiftRight'), turn); };
const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey;
function watchStick() { // a stick for the thumb, on touch screens
  const s = $('stick'); const knob = s.firstElementChild; let id = null; const set = (x, y) => { knob.style.transform = `translate(${x * 34}px, ${-y * 34}px)`; scene.steer(x * 0.35, y, y > 0.96, x * 0.75); };
  s.addEventListener('pointerdown', (e) => { id = e.pointerId; s.setPointerCapture(id); s.dispatchEvent(new PointerEvent('pointermove', e)); }); s.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const b = s.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 42; let y = -(e.clientY - b.top - b.height / 2) / 42; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } set(x, y); });
  for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { id = null; set(0, 0); });
}
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('up'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('up'), 3400); }

// ---------- frame around the scene ----------
const steps = () => snap.plan?.stories || [];
function stateNow() { // one word about how things are, and a longer line when the person has to do something
  if (!isOwn() && place !== HOME && here()) return [here().live ? 'online' : 'seen', '']; if (snap.mode === 'online') return ['online', ''];
  if (snap.mode !== 'live') return ['demo', link.closed ? w.tell.closed : '']; if (snap.lobby) return [lost ? 'closed' : 'ready', ''];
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
  const sum = place === HOME && snap.lobby ? null : (isOwn() ? own() : here())?.steps; const n = sum?.done || 0; const all = sum?.all || 0; const demo = snap.mode === 'demo'; const [state, line] = stateNow();
  $('top').innerHTML = `<div class="sign"><h1 dir="auto">${esc(sum ? here().name || w.noPlan : w.co.all)}</h1>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${n}"><i style="width:${all ? (n / all) * 100 : 0}%"></i></div>
      <p>${esc(sum ? (all ? w.done(n, all) : w.noPlan) : w.co.count(town().length))} <span class="chip ${state}" title="${esc(demo ? w.demoHint : '')}">${w.state[state]}</span></p></div>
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

function paintPlaces() { // the square, then the floors of the company you are in, the top floor first
  const list = here() ? [...floorsNow()].reverse() : [];
  $('places').innerHTML = `<button data-act="enter" data-id="${HOME}" class="${place === HOME ? 'on' : ''}" ${place === HOME ? 'aria-current="page"' : ''}><img src="./art/i-village.webp" alt=""><span>${esc(w.square)}</span></button>${list.map((c) => { const ask = isOwn() && staff(c.id).some((a) => statusOf(a) === 'blocked'); return `<button data-act="enter" data-id="${esc(c.id)}" class="${place === c.id ? 'on' : ''} ${ask ? 'ask' : ''}" ${place === c.id ? 'aria-current="page"' : ''}>${tile(c, c.plotIndex + 1)}<span>${esc(companyName(c))}</span><em>${staff(c.id).length}</em></button>`; }).join('')}`;
}
function paintDock() {
  $('dock').innerHTML = DOCK.filter((id) => (id !== 'connect' || snap.mode !== 'live') && (!snap.lobby || ['village', 'connect'].includes(id) || (id === 'map' && here()))).map((id) => `<button data-act="dock" data-id="${id}" class="${open === id ? 'on' : ''}"><img src="./art/i-${id}.webp" alt=""><span>${w.dock[id]}</span></button>`).join('');
}

// ---------- panels ----------
const tierPick = (value, attrs) => `<select ${attrs} aria-label="${w.power}">${Object.keys(TIERS).map((t) => `<option value="${t}" ${tierOf(value) === t ? 'selected' : ''}>${w.model[t]}</option>`).join('')}</select>`;
const picture = (art, extra = '') => `<span class="pic" style="background-image:url(./art/${art}.webp)">${extra}</span>`;
const modelName = (a) => a.id === 'pm' && !here()?.live ? w.leadModel : a.llmModel || a.model ? w.model[tierOf(a.llmModel || a.model)] : ''; // an AI we do not know is not named
const PAGES = ['type', 'structure', 'crew', 'idea']; const GRILLS = ['none', 'quick', 'normal', 'deep'];
const TYPE_ART = { software: 'office', design: 'bakery', game: 'green', video: 'station', full_launch: 'cottage' };
// The first limit: a quarter of the 5 hours. Without the plan bar, a number of tokens does that job.
const firstLimit = () => (snap.limit.tokens || snap.limit.five ? { ...snap.limit } : { tokens: snap.planUsage ? 0 : 1000000, five: 25 });
const freshDraft = () => ({ at: 0, team: null, compare: false, limit: firstLimit(), ask: { ...snap.ask }, atOnce: 1, answers: { goal: '', projectType: 'software', structure: null, saving: 'balanced', grill: 'normal' }, people: null, plan: null });
const answersNow = () => ({ ...draft.answers, structure: draft.team ? 'own' : draft.answers.structure || suggested(draft.answers.projectType) });
/** The people for the picked structure, each with the AI that fits their work. */
function seatPeople() {
  const a = answersNow(); const team = draft.team && allTeams().find((x) => x.id === draft.team); const known = new Set(CREW.map((p) => p.id)); if (team) { a.projectType = draft.answers.projectType = team.answers?.projectType || a.projectType; }
  draft.people = team ? team.people.filter((m) => m.id !== 'pm' && m.id !== 'solo').slice(0, MAX_AGENTS).map((m) => (known.has(m.id) ? { ...person(m.id, a.saving), ...(m.name ? { name: m.name } : {}), ...(m.llmModel ? { llmModel: m.llmModel } : {}), look: m.look } : { ...m, department: 'custom', companyId: 'custom', enabled: true })) : peopleFor(a.projectType, a.structure).map((id) => person(id, a.saving));
}
const drawing = (k) => { const p = { solo: [[0, 1]], pair: [[0, 1], [1, 2]], line: [[0, 1], [1, 2], [2, 3]], floors: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [3, 5]] }[k]; const at2 = k === 'floors' ? [[30, 8], [10, 24], [30, 24], [50, 24], [18, 42], [42, 42]] : [[6, 25], [22, 25], [38, 25], [54, 25]].slice(0, p.length + 1).map(([x, y]) => [x + (3 - p.length) * 8, y]); return `<svg class="shape" viewBox="0 0 61 50" aria-hidden="true">${p.map(([a, b]) => `<path d="M${at2[a]}L${at2[b]}" stroke="${a ? CABLE.pass : CABLE.lead}" stroke-width="3"/>`).join('')}${at2.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${i ? '#f6f0df' : '#e9b44c'}" stroke="#3a2a20" stroke-width="2"/>`).join('')}</svg>`; };

const PANELS = {
  project() {
    if (snap.lobby) return PANELS.newco();
    if (!draft && ['ready', 'running'].includes(snap.phase) && !replace) return { title: w.co.oneTitle, hint: w.co.oneHint(snap.project.name), body: `<div class="options"><button data-act="new-company"><b>${w.co.oneNew[0]}</b><small>${w.co.oneNew[1]}</small></button><button data-act="replace"><b>${w.co.oneHere[0]}</b><small>${w.co.oneHere[1]}</small></button></div>` };
    draft ||= freshDraft(); if (draft.wait) return writing(); if (draft.plan) return review();
    const page = PAGES[draft.at]; const a = answersNow(); const [title, hint] = w.q[page]; let body;
    if (page === 'type') body = `<div class="options big">${TYPES.map((o) => `<button data-act="answer" data-id="${o}" aria-pressed="${a.projectType === o}">${picture(TYPE_ART[o])}<b>${esc(w.o[o][0])}</b><small>${esc(w.o[o][1])}</small></button>`).join('')}</div>`;
    if (page === 'structure') body = `<div class="options shapes">${Object.keys(STRUCTURES).map((o) => `<button data-act="answer" data-id="${o}" aria-pressed="${!draft.team && a.structure === o}">${drawing(o)}<b>${esc(w.shape[o][0])}${suggested(a.projectType) === o ? ` <em class="state">${w.fits}</em>` : ''}</b><small>${esc(w.shape[o][1])}</small></button>`).join('')}</div>
      <h3 class="group">${w.readyTitle}</h3><div class="options teams">${allTeams().map((x) => `<button data-act="ready-team" data-id="${esc(x.id)}" aria-pressed="${draft.team === x.id}"><span class="stack">${x.people.slice(0, 5).map((m) => face(lookOf(m))).join('')}</span><b>${esc(x.name)}</b><small>${w.peopleN(x.people.length)}</small></button>`).join('')}</div>`;
    if (page === 'crew') {
      if (!draft.people) seatPeople(); const free = CREW.filter((p) => p.id !== 'pm' && !draft.people.some((x) => x.id === p.id));
      body = `<div class="pills" role="group" aria-label="${w.savingTitle}">${['lean', 'balanced', 'full'].map((k) => `<button data-act="saving" data-id="${k}" aria-pressed="${a.saving === k}"><b>${w.o[k][0]}</b><small>${w.o[k][1]}</small></button>`).join('')}</div>
      <div class="seat">${face(LOOKS.pm)}<span><b>${esc(nameOf({ name: 'Elena' }))}</b><small>${w.leads}</small></span></div>
      ${draft.people.map((p, i) => `<div class="seat">${face(lookOf(p))}<span><b>${esc(nameOf(p))}</b><small>${esc(jobOf(p))} · ${esc(pair(BUILDINGS[p.department], 0) || '')}</small></span>${tierPick(p.llmModel, `name="crew-tier" data-id="${i}"`)}<button class="x" data-act="crew-cut" data-id="${i}" ${draft.people.length < 2 ? 'disabled' : ''} aria-label="${w.remove}">${icon('shut')}</button></div>`).join('')}
      ${draft.people.length < MAX_AGENTS && free.length ? `<label>${w.addPerson}<select name="crew-add"><option value="">…</option>${free.map((p) => `<option value="${p.id}">${esc(nameOf(p))}: ${esc(jobOf(p))}</option>`).join('')}</select></label>` : ''}
      <label>${w.atOnce[0]}<select name="at-once">${[1, 2, 3].map((n) => `<option value="${n}" ${draft.atOnce === n ? 'selected' : ''}>${w.atOnceN(n)}</option>`).join('')}</select></label><p class="tip">${w.atOnce[1]}</p>${modelRules()}`;
    }
    if (page === 'idea') body = `<textarea name="goal" rows="3" maxlength="1200" placeholder="${esc(w.placeholder)}">${esc(a.goal)}</textarea><div class="ideas">${w.ideas.map((t) => `<button data-act="idea">${esc(t)}</button>`).join('')}</div>
      <h3 class="group">${w.grillTitle}</h3><p class="tip">${w.grillHint}</p><div class="pills four">${GRILLS.map((k) => `<button data-act="grill" data-id="${k}" aria-pressed="${a.grill === k}"><b>${w.grill[k][0]}</b><small>${w.grill[k][1]}</small></button>`).join('')}</div>`;
    return { title, hint, body: `<div class="dots" aria-label="${w.ask} ${draft.at + 1} ${w.of} ${PAGES.length}">${PAGES.map((_, i) => `<i class="${i <= draft.at ? 'on' : ''}"></i>`).join('')}</div>${body}`,
      foot: `${draft.at ? `<button class="btn plain" data-act="q-back">${w.back}</button>` : ''}<span class="push"></span><button class="btn go" data-act="q-next">${page === 'idea' ? w.seePlan : w.next}</button>` };
  },
  // every company of this person, each in its own building
  village() {
    const go = (c) => (c.own ? `<button class="btn small go" data-act="go-in" data-id="${esc(c.id)}">${w.enter}</button>` : `${c.open && !snap.lobbyOnline ? `<button class="btn small go" data-act="visit" data-id="${esc(c.id)}">${w.co.visit}</button>` : ''}<button class="btn small ${c.open ? 'plain' : ''}" data-act="go-in" data-id="${esc(c.id)}">${w.co.look}</button>${!c.open && c.go && !c.missing ? `<a class="btn small go" href="${esc(c.go.desktop)}">${w.co.desktop}</a><a class="btn small plain" href="${esc(c.go.terminal)}">${w.co.terminal}</a>` : ''}${!c.open && snap.mode === 'live' ? `<button class="btn small plain" data-act="forget" data-id="${esc(c.id)}">${sure === `forget:${c.id}` ? w.sure : w.co.forget}</button>` : ''}`);
    return { title: w.co.all, hint: w.co.allHint, body: `<div class="houses">${town().map((c) => `<article class="house co ${c.own || c.open ? '' : 'shut'}">${tower(c)}<div><b dir="auto">${esc(c.name || w.noPlan)}</b><small><em class="state ${c.state === 'ask' ? 'blocked' : c.state === 'closed' ? 'backlog' : ''}">${w.co.state[c.state] || ''}</em> ${w.peopleN(c.people?.length || 0)} · ${w.co.floors(c.floors?.length || 1)}${c.steps?.all ? ` · ${w.done(c.steps.done, c.steps.all)}` : ''}</small>${c.root ? `<small class="path" dir="ltr">${esc(c.root)}</small>` : ''}${c.missing ? `<small>${w.co.missing}</small>` : ''}<p>${go(c)}</p></div></article>`).join('') || `<p class="none">${w.co.none}</p>`}</div>`, foot: `<span class="push"></span><button class="btn go" data-act="new-company">${w.co.make}</button>` };
  },
  newco() {
    if (made) return { title: w.co.madeTitle(made.name), hint: w.co.madeHint, body: `<p class="path" dir="ltr">${esc(made.root)}</p><p class="acts"><a class="btn go" href="${esc(made.go.desktop)}">${w.co.desktop}</a><a class="btn" href="${esc(made.go.terminal)}">${w.co.terminal}</a></p><ol class="steps">${w.co.madeSteps.map((t) => `<li><p>${t}</p></li>`).join('')}</ol>`, foot: `<span class="push"></span><button class="btn" data-act="close">${w.okay}</button>` };
    if (snap.mode !== 'live') return { title: w.co.make, hint: w.co.makeHint, body: `<ol class="steps">${w.co.anywhere.map((t) => `<li><p>${t}</p></li>`).join('')}</ol><p class="acts"><a class="btn go" href="claude://code/new?q=${encodeURIComponent('/company:company')}">${w.co.desktop}</a></p><p class="tip">${w.co.needs}</p>`, foot: snap.mode === 'demo' ? `<span class="push"></span><button class="btn" data-act="dock" data-id="project">${w.co.tryIt}</button>` : '' };
    return { title: w.co.make, hint: w.co.makeHint, body: `<label>${w.projectName}<input name="co-name" maxlength="60" value="${esc(coName.name)}" placeholder="${esc(w.co.nameEx)}"></label><label>${w.co.where}<input name="co-where" dir="ltr" value="${esc(coName.where)}" placeholder="${/win/i.test(navigator.platform) ? 'D:\\Projects' : '/Users/me/Projects'}"></label><p class="tip">${w.co.whereHint}</p>`, foot: `<span class="push"></span><button class="btn go" data-act="make-company">${w.co.makeNow}</button>` };
  },
  // the same cables as in the rooms, flat, for the whole company at once
  map() {
    const crew = crewNow(); const links = linksNow(); const rows = [...floorsNow()].reverse().map((f) => [f, staff(f.id)]).filter(([, l]) => l.length); const slim = innerWidth < 760; const W = slim ? 360 : 760; const H = 118; const left = slim ? 84 : 150; const at2 = {};
    rows.forEach(([, l], r) => l.forEach((a, i) => { const x = left + ((i + 0.5) * (W - left - 10)) / l.length; at2[a.id] = [lang === 'ar' ? W - x : x, r * H + 50]; })); const by = (id) => crew.find((a) => a.id === id);
    const wire = (l, i) => { const [x0, y0] = at2[l.a] || []; const [x1, y1] = at2[l.b] || []; if (x0 == null || x1 == null) return ''; const off = { lead: 0, pass: 9, talk: -9 }[l.k]; const same = Math.abs(y0 - y1) < 5; const d = same ? `M${x0 + off} ${y0}Q${(x0 + x1) / 2} ${y0 - 46 - Math.abs(x0 - x1) * 0.12 + off} ${x1 + off} ${y1}` : `M${x0 + off} ${y0}C${x0 + off} ${(y0 + y1) / 2} ${x1 + off} ${(y0 + y1) / 2} ${x1 + off} ${y1}`; return `<path id="w${i}" d="${d}" class="wire ${l.on ? 'on' : ''}" stroke="${CABLE[l.k]}"/>`; };
    const word = { lead: w.map.lead, pass: w.map.pass, talk: w.map.talk };
    return { title: w.map.title, hint: w.map.hint, wide: true, body: `<p class="legend">${Object.keys(CABLE).map((k) => `<span><i style="background:${CABLE[k]}"></i>${w.map.kind[k]}</span>`).join('')}</p>${crew.length ? `<svg class="wires" viewBox="0 0 ${W} ${rows.length * H}" role="img" aria-label="${w.map.title}">${rows.map(([f], r) => `<rect x="2" y="${r * H + 2}" width="${W - 4}" height="${H - 6}" rx="8" fill="${colourOf(f)}" opacity=".16"/><rect x="${lang === 'ar' ? W - 11 : 2}" y="${r * H + 2}" width="9" height="${H - 6}" rx="4" fill="${colourOf(f)}"/><text x="${lang === 'ar' ? W - 22 : 22}" y="${r * H + 26}" class="fl">${esc(w.co.floorN(f.plotIndex))}</text><text x="${lang === 'ar' ? W - 22 : 22}" y="${r * H + 47}">${esc(companyName(f))}</text>`).join('')}${links.map(wire).join('')}${rows.flatMap(([, l]) => l).map((a) => { const [x, y] = at2[a.id]; return `<g class="node" data-act="who" data-id="${esc(a.id)}" role="button" tabindex="0" aria-label="${esc(nameOf(a))}"><rect x="${x - 21}" y="${y - 21}" width="42" height="42" rx="7" fill="#e4d3ab" stroke="${statusOf(a) === 'working' ? '#596946' : '#3a2a20'}" stroke-width="3"/><image href="./art/${esc(cast[a.id])}.webp" x="${x - 19}" y="${y - 19}" width="38" height="38" preserveAspectRatio="xMidYMin slice"/><text x="${x}" y="${y + 37}" text-anchor="middle">${esc(nameOf(a))}</text><text x="${x}" y="${y + 53}" text-anchor="middle" class="md">${esc(modelName(a))}</text></g>`; }).join('')}</svg>` : ''}
      <ul class="plain cords">${links.filter((l) => l.k !== 'lead' || l.on).map((l) => `<li><span class="lamp ${l.on ? 'on' : ''}" style="--c:${CABLE[l.k]}"></span>${esc(word[l.k](nameOf(by(l.a)), nameOf(by(l.b))))}</li>`).join('')}</ul>${links.length ? '' : `<p class="none">${w.map.none}</p>`}` };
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
    return { title: w.teamTitle, hint: w.teamHint(agents().length, snap.maxWorkers || 20), body: companies().map((c) => `<h3 class="group">${tile(c, c.plotIndex + 1)}${esc(companyName(c))}</h3>${agents().filter((a) => a.companyId === c.id).map((a) => `<div class="row"><input type="checkbox" data-act="pick" data-id="${esc(a.id)}" aria-label="${w.select} ${esc(nameOf(a))}" ${picked.has(a.id) ? 'checked' : ''}><button class="person" data-act="who" data-id="${esc(a.id)}">${faceOf(a)}<span><b>${esc(nameOf(a))}</b><small>${esc(jobOf(a))}</small></span><em class="state ${statusOf(a)}">${w.status[statusOf(a)]}</em></button></div>`).join('') || `<p class="none">${w.empty}</p>`}`).join(''),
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
  build() { // the floors: go to one, add one, close one
    const mineToo = isOwn(); const list = [...floorsNow()].reverse(); const full = list.length >= MAX_FLOORS; const openT = new Set(list.map((c) => c.template));
    return { title: w.buildTitle, hint: here()?.name || '', body: `<div class="houses">${list.map((c) => `<article class="house lift">${tile(c, c.plotIndex + 1)}<div><b>${esc(companyName(c))}${c.id === place ? ` <em class="state">${w.co.youAreHere}</em>` : ''}</b><small>${esc(purposeOf(c))}</small><span class="stack">${staff(c.id).map((a) => faceOf(a)).join('')}</span></div><p><button class="btn small go" data-act="enter" data-id="${esc(c.id)}" ${c.id === place ? 'disabled' : ''}>${w.enter}</button>${c.id === 'main-hq' || !mineToo ? '' : `<button class="btn small plain" data-act="shut-house" data-id="${esc(c.id)}">${sure === c.id ? w.sure : w.closeB}</button>`}</p></article>`).join('')}</div>
      ${mineToo ? `<h3 class="group">${w.canOpen}</h3>${full ? `<p class="tip">${w.noPlot}</p>` : ''}<div class="houses">${Object.values(DEPARTMENTS).filter((t) => !openT.has(t.id) || t.id === 'custom').map((t) => `<article class="house lift">${tile({ template: t.id }, '+')}<div><b>${esc(pair(BUILDINGS[t.id], 0))}</b><small>${esc(pair(BUILDINGS[t.id], 1))}</small></div><p><button class="btn small" data-act="open-house" data-id="${esc(t.id)}" ${full ? 'disabled' : ''}>${w.openB}</button></p></article>`).join('')}</div>` : ''}`, foot: place === HOME ? '' : `<button class="btn plain" data-act="enter" data-id="${HOME}">${w.walk.out}</button>` };
  },
  cost() {
    const r = report(); const all = Math.max(1, r.totals.totalTokens); const limits = snap.planUsage;
    const line = (label, tokens, pic) => `<div class="line">${pic}<span><b>${esc(label)}</b><i class="meter"><i style="width:${Math.max(2, (tokens / all) * 100)}%"></i></i></span><em>${percent((tokens / all) * 100)}</em></div>`;
    const gauge = (label, n, back, stop) => (n == null ? '' : `<div class="gauge"><p><b>${label}</b><em>${percent(n)}</em></p><i class="meter"><i style="width:${Math.min(100, n)}%"></i>${stop ? `<s style="inset-inline-start:${Math.min(99, stop)}%"></s>` : ''}</i>${back ? `<small>${w.resets(new Date(back * 1000).toLocaleString(w.locale, back * 1000 - Date.now() > 8e7 ? { weekday: 'long', hour: 'numeric', minute: '2-digit' } : { hour: 'numeric', minute: '2-digit' }))}</small>` : ''}</div>`);
    return { title: w.costTitle, hint: w.noKey, body: `${snap.mode === 'live' ? '' : `<p class="note">${w.demoHint}</p>`}${limits ? gauge(w.thisProject, snap.spentFive, 0, snap.limit.five) + gauge(w.five, limits.five, limits.fiveReset) + gauge(w.week, limits.week, limits.weekReset) : `<p class="note">${w.noPlanBar}</p>`}${limitPick(snap.limit, 'limit')}
      <div class="sums two"><p><b>${num(r.totals.totalTokens)}</b>${w.tokens}</p><p><b>${num(r.totals.toolCalls)}</b>${w.tools}</p></div><p class="tip">${w.tokensHint}</p>
      ${repeats()}<h3 class="group">${w.byBuilding}</h3>${r.companies.map((c) => line(companyName(snap.companies[c.companyId] || { name: c.companyName }), c.totalTokens, tile(snap.companies[c.companyId], (snap.companies[c.companyId]?.plotIndex ?? 0) + 1))).join('')}
      <h3 class="group">${w.byPerson}</h3>${r.agents.map((a) => line(`${nameOf(a)}${a.archived ? ` (${w.former})` : ''} · ${w.model[tierOf(a.llmModel)]}`, a.totalTokens || 0, a.archived ? '<i class="face"></i>' : faceOf({ id: a.agentId }))).join('')}` };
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
  rules() { return { title: w.rulesTitle, hint: w.rulesHint, body: `${askPick(snap.ask, 'ask')}${modelRules()}<h3 class="group">${w.limitTitle}</h3>${limitPick(snap.limit, 'limit')}<p class="tip">${w.rulesNote}</p>` }; },
  away() {
    const n = away; if (!n) return null; const count = (k) => n.news.filter((m) => m.k === k); const doneSteps = count('step').filter((m) => m.step === 'done');
    return { title: w.awayTitle, hint: w.awayHint(n.minutes), body: `<div class="sums"><p><b>${doneSteps.length}</b>${w.awayDone}</p><p><b>${new Set(count('file').map((m) => m.text)).size}</b>${w.awayFiles}</p><p><b>${num(n.tokens)}</b>${w.tokens}</p></div>${snap.questions.length ? `<p class="note">${w.awayAsk(snap.questions.length)}</p>` : ''}
      ${n.news.filter((m) => !['file', 'sent', 'joined'].includes(m.k)).slice(0, 14).map(post).join('') || `<p class="none">${w.awayQuiet}</p>`}`, foot: `${snap.result ? `<button class="btn plain" data-act="dock" data-id="result">${w.dock.result}</button>` : ''}<span class="push"></span><button class="btn go" data-act="close">${w.okay}</button>` };
  },
  who() {
    if (!isOwn()) { const a = crewNow().find((x) => x.id === chosen); if (!a) return null; const c = here(); return { title: nameOf(a), hint: [jobOf(a), modelName(a)].filter(Boolean).join(' · '), side: true, portrait: faceOf(a, 'large'), body: `<p class="note">${c.live ? w.co.liveNote : w.co.seen(clockOf(c.at), new Date(c.at).toLocaleDateString(w.locale))}</p>${a.brief ? `<h3 class="group">${w.co.lastJob}</h3><p dir="auto">${esc(a.brief)}</p>` : ''}${wiresOf(a)}`, foot: c.url ? `<a class="btn go" href="${esc(c.url)}" target="_blank" rel="noopener">${w.co.openThread}</a>` : c.go ? `<a class="btn go" href="${esc(c.go.desktop)}">${w.co.desktop}</a>` : '' }; }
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
        ${wiresOf(a)}<div class="acts">${Object.entries(w.actions).map(([k, t]) => `<button class="btn small" data-act="do" data-id="${k}">${t}</button>`).join('')}</div>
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
/** Who this person is connected to, in words. */
const wiresOf = (a) => { const l = linksNow().filter((x) => x.a === a.id || x.b === a.id); const by = (id) => crewNow().find((x) => x.id === id); return l.length ? `<h3 class="group">${w.map.title}</h3><ul class="plain cords">${l.map((x) => `<li><span class="lamp ${x.on ? 'on' : ''}" style="--c:${CABLE[x.k]}"></span>${esc(w.map[x.k](nameOf(by(x.a)), nameOf(by(x.b))))}</li>`).join('')}</ul>` : ''; };
const modelRules = () => `<h3 class="group">${w.ruleTitle}</h3><ul class="plain rules">${w.rulesList.map(([b, t]) => `<li><b>${b}</b> ${t}</li>`).join('')}</ul>`;
const shareOf = (a) => ((a.usage?.totalTokens || 0) / Math.max(1, report().totals.totalTokens)) * 100;
function report() {
  const rows = [...agents().map((a) => ({ agentId: a.id, name: a.name, llmModel: a.llmModel, companyId: a.companyId, ...a.usage })), ...(snap.archivedUsage || []).map((a) => ({ ...a, archived: true }))];
  const sum = (l, k) => l.reduce((n, x) => n + (x[k] || 0), 0); const of = (l) => ({ totalTokens: sum(l, 'totalTokens'), toolCalls: sum(l, 'toolCalls') });
  return { totals: of(rows), agents: rows.sort((x, y) => (y.totalTokens || 0) - (x.totalTokens || 0)), companies: companies().map((c) => ({ companyId: c.id, companyName: c.name, ...of(rows.filter((r) => r.companyId === c.id && !r.archived)) })) };
}

const allTeams = () => [...(snap.teams || []), ...READY.map((x) => ({ ...x, name: x.name[lang === 'ar' ? 1 : 0] }))];
const lookOf = (m) => m.look || LOOKS[m.id] || FREE[(m.id || '').length % FREE.length];
function makePlan() {
  if (!draft.people) seatPeople(); const a = answersNow(); const people = [person('pm', a.saving), ...draft.people]; const idea = a.goal.trim().split(/[,.\n،]/)[0].replace(/^(please |i want |build |make |create )?(an? |the |my )?/i, ''); let name = idea.slice(0, 40); if (idea.length > 40) name = name.replace(/\s+\S*$/, '');
  const p = { projectName: name ? name[0].toUpperCase() + name.slice(1) : snap.project.name, mission: a.goal, structure: a.structure, agents: people, departments: floorsOf(people), stories: simplePlan(people) };
  // Claude reads the project, asks its questions and writes the real steps. Without it, or when the team is busy, this simple plan is used.
  if (link.live && snap.connected && !agents().some((x) => x.run)) { draft.base = p; draft.wait = true; draft.asked = send('ask_plan', { payload: spoken(p), extra: { goal: a.goal, answers: a, atOnce: draft.atOnce, lang, limit: draft.limit, ask: draft.ask } }); } else draft.plan = p;
}
// The steps in the person's own language, for Claude and for the board
const spoken = (p) => ({ ...p, stories: p.stories.map((s) => ({ ...s, acceptance: stepDone(s), title: stepTitle(s.title) })) });
function writing() {
  const at = snap.draft?.status === 'reading' ? 1 : 0; const pm = snap.agents.pm;
  return { title: w.planning, hint: w.planningHint, body: `<ul class="waits">${w.planWait.map((t, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${esc(t)}</li>`).join('')}</ul>${snap.resting && at === 0 ? `<p class="note">${w.tell.resting}</p>` : ''}${draft.answers.grill !== 'none' ? `<p class="note">${w.grillWait}</p>` : ''}${pm?.act?.f && at ? `<p class="tip">${esc(busyWith(pm))}</p>` : ''}`, foot: `<button class="btn plain" data-act="q-back">${w.back}</button><span class="push"></span><button class="btn" data-act="plan-skip">${w.planSkip}</button>` };
}
/** Claude's plan arrived, or the page was opened again while a plan is waiting. */
function planArrives() {
  const d = snap.draft; if (!d || !link.live) return;
  if (!draft && d.extra) { const x = d.extra; draft = { ...freshDraft(), at: PAGES.length - 1, limit: x.limit || firstLimit(), ask: { ...snap.ask, ...x.ask }, atOnce: x.atOnce || 1, answers: { ...freshDraft().answers, ...x.answers, goal: x.goal }, people: d.payload.agents.filter((a) => a.id !== 'pm'), base: d.payload, wait: true }; }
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
  return { title: w.review, hint: w.reviewHint, wide: true, body: `${p.why ? `<p class="note"><b>${w.size[p.size] || ''}.</b> ${esc(p.why)}</p>` : link.live ? `<p class="note">${w.simplePlan}</p>` : ''}<label>${w.projectName}<input name="plan-name" maxlength="40" value="${esc(p.projectName)}"></label>
    <h3 class="group">${w.people} · ${w.peopleN(n)}</h3><div class="crew">${p.departments.map((d, i) => { const team = p.agents.map((a, k) => [a, k]).filter(([a]) => a.companyId === d.id); return !team.length ? '' : `<section><header>${tile(d, i + 1)}<b>${esc(pair(BUILDINGS[d.template], 0) || d.name)}</b></header>
        ${team.map(([a, k]) => `<div class="row"><label class="check"><input type="checkbox" data-act="plan-person" data-id="${k}" ${a.enabled !== false || a.id === 'pm' ? 'checked' : ''} ${a.id === 'pm' ? 'disabled' : ''}>${face(lookOf(a))}<span><b>${esc(nameOf(a))}</b><small>${esc(a.id === 'pm' ? w.leads : jobOf(a))}</small></span></label>${a.id === 'pm' ? '' : tierPick(a.llmModel, `name="plan-tier" data-id="${k}"`)}</div>`).join('')}</section>`; }).join('')}</div>
    <h3 class="group">${w.steps}</h3><ol class="todo">${p.stories.map((s, i) => `<li><input name="plan-step" data-id="${i}" maxlength="120" value="${esc(stepTitle(s.title))}" aria-label="${w.step} ${i + 1}">${stepWho(p, s)}<button class="x" data-act="plan-cut" data-id="${i}" aria-label="${w.remove}">${icon('shut')}</button></li>`).join('')}</ol><button class="btn small plain" data-act="plan-add">${w.addStep}</button>
    <h3 class="group">${w.rulesTitle}</h3><p class="tip">${w.rulesHint}</p>${askPick(draft.ask, 'plan-ask')}<h3 class="group">${w.limitTitle}</h3>${limitPick(draft.limit, 'plan-limit')}
    <h3 class="group">${w.compareTitle}</h3><div class="asks one"><label class="check"><input type="checkbox" name="plan-compare" ${draft.compare ? 'checked' : ''}><span><b>${w.compareAsk[0]}</b><small>${w.compareAsk[1]}</small></span></label></div>`,
    foot: `<button class="btn plain" data-act="q-back">${w.back}</button><span class="push tip">${n > 20 ? w.tooMany : esc(w.estimate(makers < 2 ? 's' : makers < 4 ? 'm' : 'l'))}</span><button class="btn go" data-act="start" ${n > 20 || !n ? 'disabled' : ''}>${w.start}</button>` };
}

const stepWho = (p, s) => { const a = p.agents.find((x) => x.id === s.owner); return a ? `<span class="by">${face(lookOf(a))}<small>${esc(nameOf(a))}<br>${a.id === 'pm' ? w.lead : modelName(a)}</small></span>` : ''; };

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
  const a = crewNow().find((x) => x.id === id); if (!a) return;
  chosen = id; open = 'who'; tab = 'chat'; sure = null; if (isOwn()) send('clear_unread', { agentId: id });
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
  setTimeout(() => { queued = false; paintTop(); paintDock(); paintCards(); enter(place, true); moods(); if (!['hire', 'project', 'memory', 'result', 'newco'].includes(open) || lastPhase !== phaseKey()) paintPanel(); lastPhase = phaseKey(); paintTags(); }, 0);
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
  if (type === 'question') { sound.playChime?.(880); const a = snap.agents[p.question.worker]; if (a && !open && isOwn() && place !== HOME && a.companyId !== place) enter(a.companyId); }
  if (type === 'project:start' && link.live) { at = null; enter('main-hq'); }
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
function keepCo() { if (open === 'newco' && !made && val('co-name') != null) coName = { name: val('co-name'), where: val('co-where') }; }
let coName = { name: '', where: '' }; let replace = false;
function keepHire() { if (open === 'hire') Object.assign(hire, { name: val('hire-name'), role: val('hire-role'), where: val('hire-where'), power: val('hire-power'), brief: val('hire-brief') }); }
function keepNotes(tell) { const n = [...$('panel').querySelectorAll('[name=note]')].map((x) => x.value.trim()); if (n.length === snap.memory.length) snap.memory = n; if (tell) send('memory', { notes: snap.memory }); }
function keepPlan() {
  if (!draft?.plan || open !== 'project') return;
  draft.plan.projectName = val('plan-name') || draft.plan.projectName;
  $('panel').querySelectorAll('[name=plan-step]').forEach((n) => { const s = draft.plan.stories[n.dataset.id]; if (s && n.value.trim() && n.value.trim() !== stepTitle(s.title)) s.title = n.value.trim(); });
}
const ACTS = {
  dock(id) { { if (id === 'hire') hire = null; if (id === 'build' && !here()) id = 'village'; if (!['village', 'map', 'build', 'connect', 'you'].includes(id) && !isOwn()) at = null; show(open === id ? null : id); } },
  close() { keepPlan(); show(null); },
  enter(id) { if (open !== 'who' || crewNow().find((a) => a.id === chosen)?.companyId !== id) show(null); enter(id); },
  'go-in': goIn, replace() { replace = true; paintPanel(); }, 'new-company'() { made = null; if (!town().length || snap.lobby || snap.mode !== 'demo') { show('newco'); return; } show('newco'); },
  async 'make-company'() { keepCo(); if (!coName.name) { toast(w.co.needName); $('panel').querySelector('[name=co-name]').focus(); return; } const c = await send('new_company', coName); if (!c?.go) return; made = { ...c, name: coName.name }; coName = { name: '', where: coName.where }; paintPanel(); },
  async visit(id) { const c = await send('visit', { id }); if (c?.url) location.assign(c.url); }, forget(id) { twice(`forget:${id}`, () => { if (at === id) { at = null; enter(HOME); } send('forget_company', { id }); }); },
  saving(id) { draft.answers.saving = id; draft.people.forEach((p) => { if (CREW.some((x) => x.id === p.id)) p.llmModel = person(p.id, id).llmModel; }); paintPanel(); }, grill(id) { draft.answers.grill = id; paintPanel(); }, 'crew-cut'(i) { draft.people.splice(i, 1); paintPanel(); },
  who: meet,
  tab(id) { tab = id; sure = null; paintPanel(); },
  lang() { keepPlan(); keepHire(); keepCo(); lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); speakLanguage(); },
  light() { const next = { day: 'golden', golden: 'night', night: 'day' }[snap.lighting] || 'golden'; send('lighting', { lighting: next }); },
  sound() { soundOn = sound.toggle(); paintTop(); },
  reply(id, el) { send('answer', { id, answer: el.dataset.say }); },
  change() { const lead = snap.agents.pm || agents()[0]; if (lead) meet(lead.id); },
  'ready-team'(id) { draft.team = draft.team === id ? null : id; draft.people = null; paintPanel(); },
  'save-team'() { const name = snap.project.name; const team = { id: `t${Date.now().toString(36)}`, name, answers: {}, people: agents().map((a) => ({ id: a.id, name: a.name, title: a.title, rolePreset: a.rolePreset, companyId: a.companyId, llmModel: a.llmModel, brief: a.brief, look: cast[a.id] || looks[a.id] })), departments: companies().filter((c) => c.id !== 'main-hq').map((c) => ({ id: c.id, name: c.name, template: c.template })) }; const kept = (snap.teams || []).filter((x) => x.name !== name); if (snap.project.answers) team.answers = { projectType: snap.project.answers.projectType }; send('teams', { teams: [team, ...kept] }); toast(w.teamSaved(name)); },
  'note-cut'(i) { keepNotes(); const notes = [...snap.memory]; notes.splice(i, 1); send('memory', { notes }).then(paintPanel); snap.memory = notes; paintPanel(); },
  play() { send('demo', { on: !snap.playing }); },
  idea(_, el) { const t = $('panel').querySelector('textarea'); t.value = el.textContent; draft.answers.goal = t.value; t.focus(); },
  answer(id) { if (PAGES[draft.at] === 'type') { draft.answers.projectType = id; draft.answers.structure = null; } else draft.answers.structure = id; draft.team = null; draft.people = null; paintPanel(); },
  'q-next'() {
    if (PAGES[draft.at] !== 'idea') { draft.at += 1; paintPanel(); return; }
    if (!draft.answers.goal.trim()) { toast(w.needIdea); $('panel').querySelector('textarea')?.focus(); return; }
    makePlan(); paintPanel();
  },
  'plan-skip'() { draft.plan = draft.base; draft.wait = false; send('drop_plan'); paintPanel(); },
  undo(id) { twice(`undo:${id}`, () => { send('undo', { id }); }); }, redo() { send('redo'); },
  'q-back'() { if (draft.wait || snap.draft) send('drop_plan'); if (draft.wait) draft.wait = false; else if (draft.plan) draft.plan = null; else draft.at -= 1; paintPanel(); },
  'plan-person'(i) { keepPlan(); const a = draft.plan.agents[i]; a.enabled = a.enabled === false; paintPanel(); },
  'plan-cut'(i) { keepPlan(); draft.plan.stories.splice(i, 1); paintPanel(); },
  'plan-add'() { keepPlan(); const s = draft.plan.stories; s.push({ id: `S${Date.now().toString(36)}`, title: w.newStep, status: 'backlog', owner: inPlan()[0]?.id || 'pm', companyId: 'main-hq', acceptance: [] }); paintPanel(); const all = $('panel').querySelectorAll('[name=plan-step]'); all[all.length - 1].select(); },
  start() {
    keepPlan(); const plan = draft.plan; const on = new Set(inPlan().map((a) => a.id));
    plan.agents = plan.agents.filter((a) => on.has(a.id)); // people in closed buildings stay home
    plan.stories.forEach((s) => { s.acceptance = stepDone(s); s.title = stepTitle(s.title); s.status = 'backlog'; if (!on.has(s.owner)) s.owner = plan.agents[0].id; }); // from here on in the person's own language
    plan.agents.forEach((a) => { if (a.look) looks[a.id] = a.look; }); plan.mission = draft.answers.goal; plan.departments.forEach((d) => { d.enabled = d.id === 'main-hq' || plan.agents.some((a) => a.companyId === d.id); });
    send('apply_staffing', { payload: plan, extra: { goal: draft.answers.goal, answers: answersNow(), atOnce: draft.atOnce, lang, limit: draft.limit, ask: draft.ask, compare: draft.compare } }); at = null; replace = false; draft = null; show(null); shown = null; enter('main-hq'); toast(link.live && snap.resting ? w.tell.resting : w.started);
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
  'walk-to'(id) { scene.walkTo(id); },
  near() { const n = scene?.near(); if (n) DO[n.k](n.id); },
  me(look) { mine = look; store.set('me', look); paintPanel(); enter(place, true).then(paintTurn); },
  'open-house'(id) { const before = new Set(Object.keys(snap.companies)); send('create_company', { payload: { template: id, name: DEPARTMENTS[id].label } }); setTimeout(() => { const c = companies().find((x) => !before.has(x.id)); if (c) { show(null); enter(c.id); toast(w.opened(companyName(c))); } }, link.live ? 500 : 0); },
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
  if (name === 'crew-tier') draft.people[dataset.id].llmModel = TIERS[value]; if (name === 'at-once') draft.atOnce = +value; if (name === 'crew-add' && value) { draft.people.push(person(value, draft.answers.saving)); paintPanel(); }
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
    meet(hit);
  });
  c.addEventListener('pointercancel', (e) => { touch.delete(e.pointerId); down = null; });
}

async function boot() {
  $('wait').textContent = w.opening; document.documentElement.lang = lang; document.documentElement.dir = w.dir;
  link = await connect(lang, onMessage); snap = link.snapshot;
  try {
    scene = createStage($('scene')); scene.resize(); scene.light(snap.lighting); watchPointer(); watchStick(); scene.onEnter((kind, id) => DO[kind](id));
  } catch (e) { scene = null; document.body.classList.add('flat'); toast(w.noScene); }
  place = '';
  speakLanguage();
  const inside = !snap.lobby && link.inside; await enter(inside ? 'main-hq' : HOME, true);
  document.body.classList.add('ready'); if (scene && !store.get('walked', false)) { toast(matchMedia('(pointer: coarse)').matches ? w.walk.touch : w.walk.hint); store.set('walked', true); }
  if (scene) {
    addEventListener('resize', () => { scene.resize(); frameWorker(); });
    const loop = (t) => { if (!window.still) { scene.frame(t); placeTags(); offer(); if (soundOn) sound.playKeyClick(crowd().filter((a) => a.status === 'working').length); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  window.preview = { scene, step: (n = 90) => { const draw = scene.renderer.render; scene.renderer.render = () => {}; for (let i = 0; i < n; i++) scene.frame(i * 16, true); scene.renderer.render = draw; scene.frame(0, true); placeTags(); offer(); }, acts: ACTS, get snap() { return snap; }, link };
  planArrives(); if (link.live && !snap.lobby && (snap.phase === 'empty' || draft)) show('project'); else if (snap.lobby) show('village'); welcomeBack(); seen(); setInterval(seen, 20000); setInterval(paintTop, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { welcomeBack(); seen(); } });
}
boot();
