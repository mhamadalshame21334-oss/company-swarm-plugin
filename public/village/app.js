// The village: screens, people and buildings. Uses the company server when there is one, otherwise the demo.
import { createStaticCampusSim } from '../js/static-campus-sim.js';
import { GRILL_QUESTIONS, recommendStaffing } from '../js/staffing-advisor.js';
import { OfficeAudioEngine } from '../js/audio-engine.js';
import { createScene } from './scene.js';
import { WORDS, BUILDINGS, JOBS, TITLES, NAMES, STEPS } from './words.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(`village_${k}`)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(`village_${k}`, JSON.stringify(v)); } catch { /* private window */ } } };

const HOME = 'home';
const PLACE = { loft_hq: 'office', bakery_cafe: 'bakery', greenhouse: 'green', train_station: 'station', observatory: 'tower', studio_cottage: 'cottage' };
// Who looks like whom. The first number is the person in that painting.
const LOOKS = {
  pm: 'office-4', po: 'office-1', 'frontend-dev': 'office-3', 'backend-dev': 'office-0', architect: 'office-2', 'qa-verifier': 'x-office-front',
  designer: 'bakery-1', kiki: 'bakery-2', chihiro: 'bakery-0', 'game-designer': 'green-2', 'gameplay-dev': 'green-1', 'game-artist': 'green-0',
  'video-director': 'station-1', 'vfx-editor': 'station-4', 'sound-producer': 'station-2',
};
// People that stand free of their painting, so they can work anywhere
const FREE = ['x-office-front', 'x-baker-front', 'x-botanist-front', 'office-3', 'office-4', 'bakery-0', 'bakery-3', 'green-0', 'green-3', 'station-0', 'station-1', 'station-2', 'station-3'];
const TIERS = { quick: 'Gemini 4 Hydrogen', balanced: 'Gemini 4 Neon', strong: 'Gemini 4 Carbon' };
const tierOf = (m = '') => (/carbon|opus/i.test(m) ? 'strong' : /neon|sonnet/i.test(m) ? 'balanced' : 'quick');
const STATUS = ['working', 'war_room', 'waiting', 'idle', 'blocked', 'done'];
const DOCK = ['village', 'project', 'plan', 'team', 'hire', 'build', 'cost', 'news', 'connect'];
const COLS = ['backlog', 'in_progress', 'qa', 'done'];

let lang = store.get('lang', (navigator.language || '').startsWith('ar') ? 'ar' : 'en');
let w = WORDS[lang];
let snap = null; let sim = null; let socket = null; let scene = null; let painted = {};
let place = 'main-hq'; let open = null; let chosen = null; let tab = 'chat'; let playing = false; let soundOn = false;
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
const stepRow = (title = '') => STEPS.find((r) => title.startsWith(r[0]));
const stepTitle = (t) => { const r = stepRow(t); return r ? r[lang === 'ar' ? 2 : 1] : t; };
const stepDone = (s) => { const r = stepRow(s.title); return r ? r[lang === 'ar' ? 4 : 3] : s.acceptance || []; };
// Ready made people come with technical notes, so say what their job means instead. Your own words stay as you wrote them.
const readyMade = (a) => LOOKS[a.id] || Object.values(snap.companyTemplates || {}).some((t) => t.starterTeam?.some((p) => p.activity === a.currentActivity));
const busyWith = (a) => (stepRow(a.currentActivity) ? stepTitle(a.currentActivity) : sim && readyMade(a) ? pair(jobRow(a), 1) : a.currentActivity) || pair(jobRow(a), 1) || '';
const newsText = (m) => { const s = m.storyId && snap.plan?.stories?.find((x) => x.id === m.storyId); return s ? `${w.stepWord[m.step]}: ${stepTitle(s.title)}` : m.text; };
const num = (n) => new Intl.NumberFormat(w.locale, { notation: n > 9999 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n || 0);
const percent = (n) => `<bdi>${Math.round(n)}%</bdi>`;
const statusOf = (a) => (STATUS.includes(a.status) ? a.status : a.status === 'lounge' ? 'waiting' : 'working');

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

function crowd() {
  if (place !== HOME) return staff(place);
  return companies().map((c) => staff(c.id).find((a) => cast[a.id] && !fixed(cast[a.id]))).filter(Boolean).slice(0, 5);
}
const paintingNow = () => (place === HOME ? 'cottage' : artOfPlace(snap.companies[place]));
let visit = 0;
async function enter(id, quick) {
  if (id !== HOME && !snap.companies[id]) id = HOME;
  const moved = id !== place; place = id; dress();
  const key = JSON.stringify([id, crowd().map((a) => [a.id, cast[a.id]])]);
  paintPlaces();
  if (key === shown) return;
  shown = key; const mine = ++visit; const canvas = $('scene');
  canvas.setAttribute('aria-label', place === HOME ? w.square : companyName(snap.companies[place]));
  if (!scene) { canvas.style.backgroundImage = `url(./art/${paintingNow()}.webp)`; paintTags(); return; }
  if (moved && !quick) { canvas.classList.add('shut'); await new Promise((r) => { setTimeout(r, 330); }); if (mine !== visit) return; }
  await scene.open(paintingNow(), crowd().map((a) => ({ id: a.id })), cast);
  if (mine !== visit) return;
  moods(); paintTags(); paintTurn(); canvas.classList.remove('shut');
}
const moods = () => scene && agents().forEach((a) => scene.mood(a.id, { working: 'work', war_room: 'talk', waiting: 'rest' }[statusOf(a)] || 'think'));

function paintTurn() {
  const el = $('turn'); el.hidden = !scene?.solid; if (el.hidden) return;
  el.innerHTML = [['left', 'left'], ['right', 'right'], ['in', 'plus'], ['out', 'minus'], ['rest', 'home']].map(([k, i]) => `<button class="x" data-act="look-${k}" aria-label="${w.view[k]}" title="${w.view[k]}">${icon(i)}</button>`).join('');
}
let tagNodes = [];
function paintTags() {
  const list = scene ? crowd().filter((a) => scene.ids().includes(a.id)) : [];
  $('tags').innerHTML = list.map((a) => {
    const say = bubbles.get(a.id);
    return `<button class="tag ${a.id === chosen ? 'on' : ''}" data-tag="${esc(a.id)}" data-act="who" data-id="${esc(a.id)}">${say ? `<q>${esc(say)}</q>` : ''}<b><i class="dot ${statusOf(a)}"></i>${esc(nameOf(a))}</b></button>`;
  }).join('') + (ring?.startsWith('villager') ? `<span class="tag" data-tag="${esc(ring)}"><b>${esc(w.villager)}</b></span>` : '');
  tagNodes = [...$('tags').children]; placeTags();
}

function placeTags() {
  for (const n of tagNodes) {
    const p = scene.head(n.dataset.tag);
    if (p) n.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    n.hidden = !p;
  }
}
function speak(id, text) {
  bubbles.set(id, text); scene?.hop(id); paintTags();
  setTimeout(() => { if (bubbles.get(id) === text) { bubbles.delete(id); paintTags(); } }, 5200);
}
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('up'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('up'), 3400); }

// ---------- frame around the scene ----------
const steps = () => snap.plan?.stories || [];
function paintTop() {
  const all = steps(); const n = all.filter((s) => s.status === 'done').length; const demo = snap.mode !== 'live';
  const title = /^(Coffee shop launch|Studio Campus)$/.test(snap.project?.name || '') ? pair(['Coffee shop launch', '', 'إطلاق المقهى', ''], 0) : snap.project?.name;
  $('top').innerHTML = `<div class="sign"><h1>${esc(title)}</h1>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${n}"><i style="width:${all.length ? (n / all.length) * 100 : 0}%"></i></div>
      <p>${esc(w.done(n, all.length))} <span class="chip ${demo ? '' : 'live'}" title="${esc(demo ? w.demoHint : '')}">${demo ? w.demo : w.live}</span></p></div>
    <div class="tools">${demo ? `<button class="tool play" data-act="play">${icon(playing ? 'pause' : 'play')}<span>${playing ? w.pause : w.run}</span></button>` : ''}
      <button class="tool" data-act="light" title="${w.light}">${icon({ day: 'sun', golden: 'dusk', night: 'moon' }[snap.lighting] || 'sun')}<span>${w[snap.lighting] || w.day}</span></button>
      <button class="tool square" data-act="sound" aria-label="${w.sound}: ${soundOn ? w.on : w.off}" aria-pressed="${soundOn}">${icon(soundOn ? 'sound' : 'mute')}</button>
      <button class="tool" data-act="lang" lang="${lang === 'ar' ? 'en' : 'ar'}" aria-label="${w.other}"><span class="long">${w.other}</span><span class="short">${lang === 'ar' ? 'EN' : 'ع'}</span></button></div>`;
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
    const art = c.id === HOME ? 'cottage' : artOfPlace(c); const label = c.id === HOME ? w.square : companyName(c);
    return `<button data-act="enter" data-id="${esc(c.id)}" class="${place === c.id ? 'on' : ''}" ${place === c.id ? 'aria-current="page"' : ''}><img src="./art/${art}.webp" alt=""><span>${esc(label)}</span>${c.id === HOME ? '' : `<em>${staff(c.id).length}</em>`}</button>`;
  }).join('');
}
function paintDock() {
  $('dock').innerHTML = DOCK.map((id) => `<button data-act="dock" data-id="${id}" class="${(id === 'village' ? !open && place === HOME : open === id) ? 'on' : ''}"><img src="./art/i-${id}.webp" alt=""><span>${w.dock[id]}</span></button>`).join('');
}

// ---------- panels ----------
const tierPick = (value, attrs) => `<select ${attrs} aria-label="${w.power}">${Object.keys(TIERS).map((t) => `<option value="${t}" ${tierOf(value) === t ? 'selected' : ''}>${w.tier[t]}</option>`).join('')}</select>`;
const picture = (art, extra = '') => `<span class="pic" style="background-image:url(./art/${art}.webp)">${extra}</span>`;
const QUESTIONS = GRILL_QUESTIONS.map((q) => ({ id: q.id, type: q.type, options: (q.options || []).map((o) => o.id) }));
const TYPE_ART = { software: 'office', design: 'bakery', game: 'green', video: 'station', full_launch: 'cottage' };
const USUAL = { software: ['web_app', 'backend_api'], game: ['playable_game', '3d_art_levels'], video: ['promo_video', 'audio_post'], design: ['ui_design_system'], full_launch: ['web_app', 'ui_design_system', 'playable_game', 'promo_video'] };
const freshDraft = () => ({ at: 0, answers: { goal: '', projectType: 'software', deliverables: null, scope: 'mvp', budget: 'balanced', leadership: 'shared_hq' }, plan: null });
const answersNow = () => ({ ...draft.answers, deliverables: draft.answers.deliverables || USUAL[draft.answers.projectType] });

const PANELS = {
  project() {
    draft ||= freshDraft();
    if (draft.plan) return review();
    const q = QUESTIONS[draft.at]; const a = answersNow(); const [title, hint] = w.q[q.id];
    let body;
    if (q.type === 'text') body = `<textarea name="goal" rows="3" maxlength="240" placeholder="${esc(w.placeholder)}">${esc(a.goal)}</textarea><div class="ideas">${w.ideas.map((t) => `<button data-act="idea">${esc(t)}</button>`).join('')}</div>`;
    else {
      body = `<div class="options ${q.id === 'projectType' ? 'big' : ''}">${q.options.map((o) => {
        const on = q.type === 'multi' ? a.deliverables.includes(o) : a[q.id] === o; const [t, h] = w.o[o] || [o, ''];
        return `<button data-act="answer" data-id="${o}" aria-pressed="${on}">${q.id === 'projectType' ? picture(TYPE_ART[o]) : ''}<b>${esc(t)}</b>${h ? `<small>${esc(h)}</small>` : ''}</button>`;
      }).join('')}</div>`;
    }
    return { title, hint, body: `<div class="dots" aria-label="${w.ask} ${draft.at + 1} ${w.of} ${QUESTIONS.length}">${QUESTIONS.map((_, i) => `<i class="${i <= draft.at ? 'on' : ''}"></i>`).join('')}</div>${body}`,
      foot: `${draft.at ? `<button class="btn plain" data-act="q-back">${w.back}</button><button class="btn plain push" data-act="q-skip">${w.choose}</button>` : '<span class="push"></span>'}<button class="btn go" data-act="q-next">${w.next}</button>` };
  },
  plan() {
    return { title: w.planTitle, hint: w.done(steps().filter((s) => s.status === 'done').length, steps().length), wide: true, body: `<div class="board">${COLS.map((c) => {
      const list = steps().filter((s) => (COLS.includes(s.status) ? s.status : 'backlog') === c);
      return `<section class="${c}"><h3>${w.col[c]} <em>${list.length}</em></h3>${list.map((s) => {
        const a = snap.agents[s.owner];
        return `<article><h4>${esc(stepTitle(s.title))}</h4><p>${w.doneWhen}</p><ul>${stepDone(s).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${a ? `<button class="mini" data-act="who" data-id="${esc(a.id)}">${faceOf(a)}${esc(nameOf(a))}</button>` : ''}</article>`;
      }).join('') || `<p class="none">${w.empty}</p>`}</section>`;
    }).join('')}</div>` };
  },
  team() {
    picked = new Set([...picked].filter((id) => snap.agents[id]));
    return { title: w.teamTitle, hint: w.teamHint(agents().length, snap.maxWorkers || 20), body: companies().map((c) => `<h3 class="group"><img src="./art/${artOfPlace(c)}.webp" alt="">${esc(companyName(c))}</h3>${staff(c.id).map((a) => `<div class="row"><input type="checkbox" data-act="pick" data-id="${esc(a.id)}" aria-label="${w.select} ${esc(nameOf(a))}" ${picked.has(a.id) ? 'checked' : ''}><button class="person" data-act="who" data-id="${esc(a.id)}">${faceOf(a)}<span><b>${esc(nameOf(a))}</b><small>${esc(jobOf(a))}</small></span><em class="state ${statusOf(a)}">${w.status[statusOf(a)]}</em></button></div>`).join('') || `<p class="none">${w.empty}</p>`}`).join(''),
      foot: `${picked.size ? `<button class="btn bad" data-act="fire-many">${sure === 'many' ? w.sure : w.letGoMany(picked.size)}</button>` : ''}<span class="push"></span><button class="btn go" data-act="dock" data-id="hire">${w.hireTitle}</button>` };
  },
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
    const r = report(); const all = Math.max(1, r.totals.totalTokens); const limits = snap.planUsage || (sim ? { five: 18 + r.totals.totalTokens / 40000, week: 6 + r.totals.totalTokens / 200000 } : null);
    const line = (label, tokens, pic) => `<div class="line">${pic}<span><b>${esc(label)}</b><i class="meter"><i style="width:${Math.max(2, (tokens / all) * 100)}%"></i></i></span><em>${percent((tokens / all) * 100)}</em></div>`;
    const gauge = (label, n) => (n == null ? '' : `<div class="gauge"><p><b>${label}</b><em>${percent(n)}</em></p><i class="meter"><i style="width:${Math.min(100, n)}%"></i></i></div>`);
    return { title: w.costTitle, hint: w.noKey, body: `${snap.mode === 'live' ? '' : `<p class="note">${w.demoHint}</p>`}${limits ? gauge(w.five, limits.five) + gauge(w.week, limits.week) : ''}
      <div class="sums two"><p><b>${num(r.totals.totalTokens)}</b>${w.tokens}</p><p><b>${num(r.totals.toolCalls)}</b>${w.tools}</p></div><p class="tip">${w.tokensHint}</p>
      <h3 class="group">${w.byBuilding}</h3>${r.companies.map((c) => line(companyName(snap.companies[c.companyId] || { name: c.companyName }), c.totalTokens, `<img src="./art/${artOfPlace(snap.companies[c.companyId])}.webp" alt="">`)).join('')}
      <h3 class="group">${w.byPerson}</h3>${r.agents.map((a) => line(`${nameOf(a)}${a.archived ? ` (${w.former})` : ''} · ${w.tier[tierOf(a.llmModel)]}`, a.totalTokens || 0, a.archived ? '<i class="face"></i>' : faceOf({ id: a.agentId }))).join('')}` };
  },
  news() {
    const list = (snap.boardMessages || []).filter((m) => m.storyId || snap.mode === 'live').slice(0, 40);
    return { title: w.newsTitle, hint: '', body: list.map((m) => { const a = snap.agents[m.from]; return `<div class="post">${a ? faceOf(a) : '<i class="face"></i>'}<div><b>${esc(a ? nameOf(a) : m.from)}</b> <time>${new Date(m.ts).toLocaleTimeString(w.locale, { hour: 'numeric', minute: '2-digit' })}</time><p>${esc(newsText(m))}</p></div></div>`; }).join('') || `<p class="none">${w.newsEmpty}</p>` };
  },
  connect() {
    const repo = 'https://github.com/mhamadalshame21334-oss/company-swarm-plugin';
    const code = (t) => `<div class="code" dir="ltr"><pre>${esc(t)}</pre><button class="btn small" data-act="copy">${w.copy}</button></div>`;
    const base = `git clone ${repo}\ncd company-swarm-plugin\n`;
    return { title: w.installTitle, hint: w.installHint, body: `<h3 class="group">Mac, Linux</h3>${code(`${base}./install.sh --platform claude`)}<h3 class="group">Windows</h3>${code(`${base}.\\install.ps1 -Platform claude`)}<p class="tip">${w.soon}</p>
      <h3 class="group">${w.others}</h3>${[['Antigravity', 'antigravity'], ['Cursor', 'cursor'], ['Windsurf', 'windsurf'], ['Codex', 'codex']].map(([n, id]) => `<details><summary>${n}</summary>${code(`./install.sh --platform ${id}`)}</details>`).join('')}` };
  },
  who() {
    const a = snap.agents[chosen]; if (!a) return null;
    const c = snap.companies[a.companyId]; let body;
    if (tab === 'chat') {
      const list = (snap.directChats?.[a.id] || []).map((m, i) => ({ ...m, text: m.sender === 'user' ? m.text : replyText(a, m, i) }));
      body = `<div class="chat">${list.map((m) => `<p class="${m.sender === 'user' ? 'me' : 'them'}">${esc(m.text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')}${m.deliveryStatus === 'queued' ? `<small>${w.queued}</small>` : ''}</p>`).join('')}</div>
        <div class="ideas">${w.quick.map((q) => `<button data-act="quick">${esc(q)}</button>`).join('')}</div>`;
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
      foot: tab === 'chat' ? `<form class="send" data-form="chat"><input name="message" autocomplete="off" maxlength="600" placeholder="${esc(w.write(nameOf(a)))}" aria-label="${esc(w.write(nameOf(a)))}"><button class="btn go">${w.send}</button><label class="check"><input type="checkbox" name="later">${w.asTask}</label></form>` : `<button class="btn plain" data-act="enter" data-id="${esc(a.companyId)}">${w.enter}: ${esc(companyName(c))}</button>` };
  },
};
// The demo answers in English only, so its few answers are said again here in plain words.
function replyText(a, m, i) {
  if (!sim) return m.text;
  const asked = snap.directChats[a.id][i - 1]?.text || '';
  if (!i || m.sender === 'agent' && snap.directChats[a.id][i - 1]?.sender !== 'user') return w.reply.hello(nameOf(a), companyName(snap.companies[a.companyId]));
  if (/cost|token|spend|price|usage|plan|اشتراك|استهلا|كم|تكلف|سعر/i.test(asked)) return w.reply.cost(num(a.usage?.totalTokens), Math.round(shareOf(a)));
  if (/stuck|block|error|help|مساعد|مشكل|توقف/i.test(asked)) return w.reply.fine;
  if (/screen|code|file|شاش|ملف/i.test(asked)) return `${a.screenTitle}: ${a.screenLines?.[0] || ''}`;
  return w.reply.doing(busyWith(a));
}
const shareOf = (a) => ((a.usage?.totalTokens || 0) / Math.max(1, report().totals.totalTokens)) * 100;
function report() {
  if (sim) return sim.getUsageReport();
  const rows = [...agents().map((a) => ({ agentId: a.id, name: a.name, llmModel: a.llmModel, companyId: a.companyId, ...a.usage })), ...(snap.archivedUsage || []).map((a) => ({ ...a, archived: true }))];
  const sum = (l, k) => l.reduce((n, x) => n + (x[k] || 0), 0); const of = (l) => ({ totalTokens: sum(l, 'totalTokens'), toolCalls: sum(l, 'toolCalls') });
  return { totals: of(rows), agents: rows.sort((x, y) => (y.totalTokens || 0) - (x.totalTokens || 0)), companies: companies().map((c) => ({ companyId: c.id, companyName: c.name, ...of(rows.filter((r) => r.companyId === c.id && !r.archived)) })) };
}

function makePlan() {
  const p = recommendStaffing(answersNow());
  p.agents.forEach((a) => { a.name = a.name.replace(/ \(.*\)$/, ''); });
  draft.plan = p;
}
const inPlan = () => { const on = new Set(draft.plan.departments.filter((d) => d.enabled !== false).map((d) => d.id)); return draft.plan.agents.filter((a) => a.enabled !== false && on.has(a.companyId)); };
function review() {
  const p = draft.plan; const n = inPlan().length; const unit = { lean: 0.35, balanced: 0.72, full: 1.35 }[draft.answers.budget];
  const arch = { product_hq: 'office', ui_ux_agency: 'bakery', game_dev_studio: 'green', video_dev_studio: 'station', security_firm: 'tower' };
  return { title: w.review, hint: w.reviewHint, wide: true, body: `<label>${w.projectName}<input name="plan-name" maxlength="40" value="${esc(p.projectName)}"></label>
    <h3 class="group">${w.buildTitle} · ${w.peopleN(n)}</h3><div class="crew">${p.departments.map((d, i) => {
      const main = d.id === 'main-hq'; const on = main || d.enabled !== false; const team = p.agents.map((a, k) => [a, k]).filter(([a]) => a.companyId === d.id);
      return `<section class="${on ? '' : 'closed'}"><header>${picture(arch[d.template] || 'cottage')}<label class="check"><input type="checkbox" data-act="plan-house" data-id="${i}" ${on ? 'checked' : ''} ${main ? 'disabled' : ''}><span><b>${esc(pair(BUILDINGS[d.template], 0) || d.name)}</b><small>${main ? w.always : esc(pair(BUILDINGS[d.template], 1) || d.purpose)}</small></span></label></header>
        ${on ? team.map(([a, k]) => `<div class="row"><label class="check"><input type="checkbox" data-act="plan-person" data-id="${k}" ${a.enabled !== false ? 'checked' : ''}>${face(LOOKS[a.id] || FREE[k % FREE.length])}<span><b>${esc(nameOf(a))}</b><small>${esc(jobOf(a))}</small></span></label>${tierPick(a.llmModel, `name="plan-tier" data-id="${k}"`)}</div>`).join('') : ''}</section>`;
    }).join('')}</div>
    <h3 class="group">${w.steps}</h3><ol class="todo">${p.stories.map((s, i) => `<li><input name="plan-step" data-id="${i}" maxlength="120" value="${esc(stepTitle(s.title))}" aria-label="${w.step} ${i + 1}"><button class="x" data-act="plan-cut" data-id="${i}" aria-label="${w.remove}">${icon('shut')}</button></li>`).join('')}</ol><button class="btn small plain" data-act="plan-add">${w.addStep}</button>`,
    foot: `<button class="btn plain" data-act="q-back">${w.back}</button><span class="push tip">${n > 20 ? w.tooMany : esc(w.estimate(n * unit < 3 ? 's' : n * unit < 9 ? 'm' : 'l'))}</span><button class="btn go" data-act="start" ${n > 20 || !n ? 'disabled' : ''}>${w.start}</button>` };
}

let lastPanel = '';
function paintPanel() {
  const el = $('panel'); const p = open && PANELS[open]?.();
  document.body.classList.toggle('busy', !!p); document.body.classList.toggle('side', !!p?.side);
  if (!p) { el.hidden = true; lastPanel = ''; if (open === 'who') { open = null; chosen = null; scene?.focus(null); } return; }
  const key = `${open}|${chosen}|${tab}|${draft?.at}|${!!draft?.plan}`; const same = key === lastPanel; lastPanel = key;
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
let seq = 0;
function send(rpc, payload = {}) {
  if (sim) { sim.handleRpc(rpc, payload); return; }
  if (socket?.readyState === 1) socket.send(JSON.stringify({ rpc, reqId: ++seq, ...payload }));
}
let queued = false;
function refresh() { // many events can arrive together, paint once
  if (queued) return; queued = true;
  setTimeout(() => { queued = false; paintTop(); paintDock(); enter(place, true); moods(); if (open !== 'hire' && open !== 'project') paintPanel(); paintTags(); }, 0);
}
let wanted = null;
function onEvent(msg) {
  const { type, payload = {} } = msg.event || msg;
  if (sim) snap = sim.getSnapshot();
  else merge(type, payload, msg);
  if (type === 'agent:spawn' && wanted) { const id = payload.agent?.id || payload.agentId; if (id) { if (wanted.look) { looks[id] = wanted.look; store.set('looks', looks); } const { where } = wanted; wanted = null; setTimeout(() => { enter(where).then(() => speak(id, w.reply.hello(nameOf(snap.agents[id]), companyName(snap.companies[where])))); }, 30); } }
  if (type === 'agent:handoff') {
    const s = payload.storyId && steps().find((x) => x.id === payload.storyId);
    speak(payload.from, s ? `${w.stepWord[payload.step]}: ${stepTitle(s.title)}` : payload.text);
    scene?.walk(payload.from, Math.random() > 0.5 ? 46 : -46); setTimeout(() => scene?.hop(payload.to), 700);
    if (payload.step === 'done') sound.playChime?.(784);
  }
  if (type === 'plan:update' && payload.finished) { playing = false; toast(w.finished); crowd().forEach((a, i) => setTimeout(() => scene?.hop(a.id), i * 130)); }
  if (type === 'state:reset' && payload.snapshot && !sim) snap = payload.snapshot;
  if (type === 'lighting:change') scene?.light(snap.lighting);
  refresh();
}
function merge(type, p, msg) { // live server: keep our copy up to date
  if (msg.stats) snap.stats = msg.stats;
  if (p.snapshot) { snap = p.snapshot; return; }
  if (p.agent) snap.agents[p.agent.id] = { ...snap.agents[p.agent.id], ...p.agent };
  if (type === 'agent:remove') delete snap.agents[p.agentId || p.id];
  if (p.company) { if (type === 'company:removed') delete snap.companies[p.company.id]; else snap.companies[p.company.id] = p.company; }
  if (type === 'company:removed' && p.companyId) delete snap.companies[p.companyId];
  if (type === 'chat:message') (snap.directChats[p.agentId] ||= []).push(p.message);
  if (type === 'usage:update' && snap.agents[p.agentId]) snap.agents[p.agentId].usage = p.usage;
  if (type === 'board:post') snap.boardMessages.unshift(p.message || p);
  if (type === 'lighting:change') snap.lighting = p.lighting;
  if (p.plan) snap.plan = p.plan; if (p.project) snap.project = p.project;
}

// ---------- what the buttons do ----------
const twice = (id, run) => { if (sure === id) { sure = null; run(); } else { sure = id; paintPanel(); } };
const val = (n) => $('panel').querySelector(`[name="${n}"]`)?.value.trim();
function keepHire() { if (open === 'hire') Object.assign(hire, { name: val('hire-name'), role: val('hire-role'), where: val('hire-where'), power: val('hire-power'), brief: val('hire-brief') }); }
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
  play() {
    playing = !playing;
    if (playing && steps().every((s) => s.status === 'done')) send('demo', { action: 'reset' });
    send('demo', { action: playing ? 'start' : 'stop', intervalMs: 4800 }); paintTop();
  },
  idea(_, el) { const t = $('panel').querySelector('textarea'); t.value = el.textContent; draft.answers.goal = t.value; t.focus(); },
  answer(id) {
    const q = QUESTIONS[draft.at];
    if (q.type === 'multi') { const now = answersNow().deliverables; draft.answers.deliverables = now.includes(id) ? now.filter((x) => x !== id) : [...now, id]; } else { draft.answers[q.id] = id; if (q.id === 'projectType') draft.answers.deliverables = null; }
    paintPanel();
  },
  'q-next'() {
    if (!draft.answers.goal.trim()) { toast(w.needIdea); $('panel').querySelector('textarea')?.focus(); return; }
    if (draft.at < QUESTIONS.length - 1) draft.at += 1; else makePlan();
    paintPanel();
  },
  'q-skip'() { makePlan(); paintPanel(); },
  'q-back'() { if (draft.plan) draft.plan = null; else draft.at -= 1; paintPanel(); },
  'plan-house'(i) { keepPlan(); const d = draft.plan.departments[i]; d.enabled = d.enabled === false; draft.plan.agents.forEach((a) => { if (a.companyId === d.id) a.enabled = d.enabled; }); paintPanel(); },
  'plan-person'(i) { keepPlan(); const a = draft.plan.agents[i]; a.enabled = a.enabled === false; paintPanel(); },
  'plan-cut'(i) { keepPlan(); draft.plan.stories.splice(i, 1); paintPanel(); },
  'plan-add'() { keepPlan(); const s = draft.plan.stories; s.push({ id: `S${Date.now().toString(36)}`, title: w.newStep, status: 'backlog', owner: inPlan()[0]?.id || 'pm', companyId: 'main-hq', acceptance: [] }); paintPanel(); const all = $('panel').querySelectorAll('[name=plan-step]'); all[all.length - 1].select(); },
  start() {
    keepPlan(); const plan = draft.plan; const on = new Set(inPlan().map((a) => a.id));
    plan.agents = plan.agents.filter((a) => on.has(a.id)); // people in closed buildings stay home
    plan.stories.forEach((s) => { s.status = 'backlog'; if (!on.has(s.owner)) s.owner = plan.agents[0].id; });
    if (sim) send('demo', { action: 'reset' });
    send('apply_staffing', { payload: plan }); draft = null; show(null); enter('main-hq'); toast(w.started);
    if (sim) { playing = true; setTimeout(() => { send('demo', { action: 'start', intervalMs: 4800 }); paintTop(); }, 1400); }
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
  villager(art) { hire = { look: art }; show('hire'); },
  'open-house'(id) { const before = new Set(Object.keys(snap.companies)); send('create_company', { payload: { template: id, name: snap.companyTemplates[id].label, spawnStarterTeam: agents().length < 18 } }); setTimeout(() => { const c = companies().find((x) => !before.has(x.id)); if (c) { show(null); enter(c.id); toast(w.opened(companyName(c))); } }, sim ? 0 : 500); },
  'shut-house'(id) { twice(id, () => { const n = companyName(snap.companies[id]); send('delete_company', { companyId: id }); toast(w.closed(n)); refresh(); }); },
  do(id) { send('agent_action', { agentId: chosen, action: id }); scene?.hop(chosen); },
  fire() { twice(chosen, () => { const n = nameOf(snap.agents[chosen]); send('fire_agent', { agentId: chosen, reason: 'Let go from the village' }); show(null); toast(w.left(n)); }); },
  quick(_, el) { send('chat', { agentId: chosen, message: el.textContent }); },
  copy(_, el) { navigator.clipboard?.writeText(el.previousElementSibling.textContent).then(() => { el.textContent = w.copied; }, () => {}); },
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACTS[el.dataset.act]?.(el.dataset.id, el); });
document.addEventListener('input', (e) => { if (e.target.name === 'goal') draft.answers.goal = e.target.value; });
document.addEventListener('change', (e) => {
  const { name, value, dataset } = e.target;
  if (name === 'plan-tier') draft.plan.agents[dataset.id].llmModel = TIERS[value];
  if (name === 'move') send('move_agent', { agentId: chosen, companyId: value });
  if (name === 'talk' && value) send('agent_action', { agentId: chosen, action: 'handoff', to: value });
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target; const message = f.message.value.trim(); if (!message) return;
  f.message.value = ''; send('chat', { agentId: chosen, message, forceDirective: f.later.checked });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) ACTS.close();
  const by = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'in', '=': 'in', '-': 'out' }[e.key];
  if (by && scene?.solid && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.metaKey && !e.ctrlKey) ACTS[`look-${by}`]();
});

function speakLanguage() {
  w = WORDS[lang]; document.documentElement.lang = lang; document.documentElement.dir = w.dir;
  paintTop(); paintPlaces(); paintDock(); paintTurn(); lastPanel = ''; paintPanel(); paintTags(); frameWorker();
}

// ---------- mouse and touch on the scene ----------
const clampWheel = (d) => Math.max(-120, Math.min(120, d));
function watchPointer() {
  const c = $('scene'); let down = null;
  const touch = new Map(); let gap = 0;
  const apart = () => { const [a, b] = [...touch.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  c.addEventListener('wheel', (e) => { e.preventDefault(); if (scene.solid) scene.zoom(Math.exp(clampWheel(e.deltaY) * 0.0011)); }, { passive: false });
  c.addEventListener('pointerdown', (e) => { touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touch.size === 2) gap = apart(); down = { x: e.clientX, y: e.clientY, far: false }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => {
    scene.look((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (touch.has(e.pointerId)) touch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touch.size === 2) { const g = apart(); if (scene.solid && gap) scene.zoom(gap / g); gap = g; if (down) down.far = true; return; }
    if (down) { if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) down.far = true; if (down.far) { scene.drag(e.movementX, e.movementY); } return; }
    const hit = scene.pick(e.clientX, e.clientY); c.style.cursor = hit ? 'pointer' : '';
    if (hit !== ring) { ring = hit; scene.ring(hit || chosen); paintTags(); }
  });
  c.addEventListener('pointerup', (e) => {
    touch.delete(e.pointerId); if (touch.size) return;
    const click = down && !down.far; down = null; if (!click) return;
    const hit = scene.pick(e.clientX, e.clientY);
    if (!hit) { if (open === 'who') show(null); return; }
    if (hit.startsWith('villager')) { scene.hop(hit); const art = hit.split(':').slice(1).join('-'); ACTS.villager(art); } else if (place === HOME) enter(snap.agents[hit].companyId); else meet(hit);
  });
  c.addEventListener('pointercancel', (e) => { touch.delete(e.pointerId); down = null; });
}

async function boot() {
  $('wait').textContent = w.opening; document.documentElement.lang = lang; document.documentElement.dir = w.dir;
  let live = null;
  if (/^(localhost|127\.|\[::1\])/.test(location.hostname) || new URLSearchParams(location.search).has('live')) live = await fetch('../api/state', { signal: AbortSignal.timeout(2500) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (live?.agents) {
    snap = live;
    const connect = () => { socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); socket.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'snapshot' && m.snapshot) { snap = m.snapshot; refresh(); } else if (m.event) onEvent(m); }; socket.onclose = () => setTimeout(connect, 2000); };
    connect();
  } else { sim = createStaticCampusSim(onEvent); snap = sim.getSnapshot(); }
  try {
    painted = await fetch('./art/people.json').then((r) => r.json());
    scene = createScene($('scene')); scene.resize(); scene.light(snap.lighting); watchPointer();
  } catch (e) { scene = null; document.body.classList.add('flat'); toast(w.noScene); }
  place = snap.companies['main-hq'] ? '' : HOME;
  speakLanguage();
  await enter('main-hq', true);
  document.body.classList.add('ready'); if (scene?.solid && !store.get('turned', false)) { toast(w.view.hint); store.set('turned', true); }
  if (scene) {
    addEventListener('resize', () => { scene.resize(); frameWorker(); });
    const loop = (t) => { if (!window.still) { scene.frame(t); placeTags(); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    setInterval(() => { // small signs of life
      if (document.hidden || window.still) return;
      const list = scene.ids(); const id = list[Math.floor(Math.random() * list.length)];
      if (id !== chosen) scene.walk(id, (Math.random() - 0.5) * 90);
    }, 4200);
  }
  window.preview = { scene, step: (n = 90) => { for (let i = 0; i < n; i++) scene.frame(i * 16, true); placeTags(); }, acts: ACTS, get snap() { return snap; } };
}
boot();
