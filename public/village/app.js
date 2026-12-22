// The start screen: idea, three easy questions, one short plan, Start.
import { WORDS, planFor } from './words.js';
import { createVillage } from './village.js';

const $ = (id) => document.getElementById(id);
const panel = $('panel');
const saved = window.claude?.hot?.data || {};
const S = { lang: (navigator.language || '').startsWith('ar') ? 'ar' : 'en', screen: 'idea', idea: '', q: 0, answers: {}, step: 0, worker: null, ...saved };
window.claude?.hot?.snapshot?.(() => ({ ...S, worker: null }));
let village = null;
let ticker = 0;
let tagEls = [];
const w = () => WORDS[S.lang];
const plan = () => planFor(S.answers);

// Small helper: text always goes in as text, never as HTML
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  for (const k of ['aria-pressed', 'aria-label']) if (k in props) node.setAttribute(k, props[k]);
  node.append(...kids.filter((k) => k !== null && k !== undefined));
  return node;
}
const face = (p) => el('img', { src: `./assets/portraits/${p.model}.png`, alt: '' });
const go = (screen, more = {}) => { Object.assign(S, { screen, worker: null }, more); draw(); panel.scrollTop = 0; };
const note = () => el('p', { className: 'note', textContent: w().sample });

const screens = {
  idea() {
    const t = w();
    const box = el('textarea', { id: 'idea', rows: 3, placeholder: t.placeholder, value: S.idea, maxLength: 400, dir: 'auto' });
    const bad = el('p', { className: 'bad', hidden: true, textContent: t.needIdea });
    box.setAttribute('aria-label', t.title);
    box.oninput = () => { S.idea = box.value; bad.hidden = true; };
    const next = () => { if (S.idea.trim()) go('ask', { q: 0 }); else { bad.hidden = false; box.focus(); } };
    box.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); next(); } };
    return [
      el('h1', { textContent: t.title }), el('p', { textContent: t.intro }), box, bad,
      el('div', { className: 'row' }, el('button', { id: 'next', className: 'go', textContent: t.next, onclick: next })),
      el('label', { textContent: t.ideasLabel }),
      el('div', { className: 'ideas' }, ...t.ideas.map((i) => el('button', { textContent: i, onclick: () => go('ask', { idea: i, q: 0 }) }))),
    ];
  },
  ask() {
    const t = w(); const q = t.questions[S.q];
    const choose = (value) => {
      S.answers = { ...S.answers, [q.id]: value };
      if (S.q < t.questions.length - 1) go('ask', { q: S.q + 1 }); else go('plan');
    };
    return [
      el('p', { className: 'count', textContent: t.question(S.q + 1, t.questions.length) }), el('h1', { textContent: q.ask }),
      el('div', { className: 'choices' }, ...q.options.map(([value, name, hint]) => el('button', { onclick: () => choose(value), 'aria-pressed': S.answers[q.id] === value },
        el('b', { textContent: name }), hint ? el('small', { textContent: hint }) : null))),
      el('div', { className: 'row' }, el('button', { textContent: t.back, onclick: () => (S.q ? go('ask', { q: S.q - 1 }) : go('idea')) })),
    ];
  },
  plan() {
    const t = w(); const p = plan();
    return [
      el('h1', { textContent: t.planTitle }), el('p', { textContent: t.planIntro }),
      el('p', { className: 'want', textContent: S.idea, dir: 'auto' }),
      el('h2', { textContent: t.team }),
      el('ul', { className: 'people' }, ...p.team.map((m) => el('li', {}, face(m), el('b', { textContent: t.names[m.name] }), el('span', { textContent: t.roles[m.id] })))),
      el('h2', { textContent: t.steps }),
      el('ol', {}, ...p.team.map((m, i) => el('li', {}, el('i', { textContent: i + 1 }), t.jobs[m.id]))),
      el('h2', { textContent: t.openHouses }),
      el('p', { textContent: p.houses.map((h) => t.houses[h]).join(S.lang === 'ar' ? '، ' : ', ') }),
      el('div', { className: 'row' }, el('button', { id: 'start', className: 'go', textContent: t.start, onclick: () => go('work', { step: 0 }) })),
      el('div', { className: 'row' }, el('button', { textContent: t.change, onclick: () => go('ask', { q: 0 }) })),
      note(),
    ];
  },
  work() {
    const t = w(); const p = plan();
    if (S.worker) return person(p.team.find((m) => m.id === S.worker), t);
    const done = S.step >= p.team.length;
    return [
      el('h1', { textContent: done ? t.done : t.working }), el('p', { textContent: done ? t.doneHint : t.workingHint }),
      el('ol', {}, ...p.team.map((m, i) => {
        const state = i < S.step ? 'done' : i === S.step ? 'now' : 'later';
        const li = el('li', { className: state }, el('i', { textContent: state === 'done' ? '✓' : i + 1 }), t.jobs[m.id]);
        li.setAttribute('aria-label', `${t.jobs[m.id]}: ${{ done: t.finished, now: t.now, later: t.later }[state]}`);
        return li;
      })),
      el('div', { className: 'row' }, el('button', { className: done ? 'go' : '', textContent: done ? t.again : t.stop, onclick: () => go(done ? 'idea' : 'plan', done ? { idea: '', answers: {}, q: 0 } : {}) })),
      note(),
    ];
  },
};

function person(m, t) {
  const i = plan().team.indexOf(m); const name = t.names[m.name];
  const state = i < S.step ? t.finished : i === S.step ? t.jobs[m.id] : t.waiting;
  const reply = el('p', { className: 'note', hidden: true, textContent: t.sent });
  const input = el('input', { id: 'say', autocomplete: 'off', dir: 'auto' });
  input.setAttribute('aria-label', t.message(name));
  const form = el('form', {}, el('label', { textContent: t.message(name), htmlFor: 'say' }), input, el('div', { className: 'row' }, el('button', { className: 'go', textContent: t.send }), el('button', { type: 'button', textContent: t.close, onclick: () => choosePerson(null) })));
  form.onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) reply.hidden = false; };
  return [el('div', { className: 'who' }, face(m), el('div', {}, el('h1', { textContent: name }), el('p', { textContent: t.roles[m.id] }))), el('p', { className: 'want', textContent: state }), form, reply];
}
function choosePerson(id) { S.worker = id; draw(); }

function drawTags() {
  const t = w(); tagEls = [];
  if (S.screen === 'work') {
    plan().team.forEach((m, i) => {
      const b = el('button', { className: `tag${i === S.step ? ' busy' : ''}`, textContent: t.names[m.name], onclick: () => choosePerson(m.id) });
      tagEls.push([b, () => village.isOpen() && village.head(m.id)]);
    });
  }
  $('tags').replaceChildren(...tagEls.map(([e]) => e));
}
function moveTags() {
  for (const [e, where] of tagEls) {
    const p = village && where();
    e.style.visibility = p && p.ok ? 'visible' : 'hidden';
    if (p) e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
  }
}

function draw() {
  const t = w();
  document.documentElement.lang = S.lang;
  document.documentElement.dir = t.dir;
  $('lang').textContent = t.other;
  $('lang').lang = S.lang === 'en' ? 'ar' : 'en';
  $('wait-text').textContent = t.loading;
  panel.replaceChildren(...screens[S.screen]().filter(Boolean));
  drawTags();
  if (!village) return;
  fit();
  if (S.screen === 'plan' || S.screen === 'work') village.setTeam(plan().team).then(act).catch(console.error);
  village.go(S.screen === 'work' ? 'open' : 'closed');
  clearTimeout(ticker);
  if (S.screen === 'work' && S.step < plan().team.length) ticker = setTimeout(() => { S.step += 1; draw(); }, 6500);
}
function act() {
  if (S.screen !== 'work') return;
  plan().team.forEach((m, i) => village.act(m.id, S.step >= plan().team.length ? 'WaveTalk' : i === S.step || i === 0 ? undefined : i < S.step ? 'SipCoffee' : 'Thinking'));
}

// Keep the cottage in the middle of the space the panel leaves free
function fit() {
  const r = panel.getBoundingClientRect();
  const phone = innerWidth <= 700;
  const side = document.documentElement.dir === 'rtl' ? -1 : 1;
  village.setInset(phone ? { x: 0, y: Math.min(r.height, innerHeight * 0.62) } : { x: side * (r.width + 28), y: 0 });
}
function look() {
  const theme = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  village.setLook(theme === 'dark' ? 'evening' : 'day');
}

$('lang').onclick = () => { S.lang = S.lang === 'en' ? 'ar' : 'en'; draw(); };
draw();
try {
  const still = location.hash === '#still';
  village = await createVillage($('scene'), { still });
  look(); draw();
  new MutationObserver(look).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);
  addEventListener('resize', fit);
  let down = null;
  $('scene').addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  $('scene').addEventListener('pointerup', (e) => {
    if (S.screen === 'work' && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const id = village.pick(e.clientX, e.clientY); if (id) choosePerson(id); }
  });
  let last = performance.now();
  const tick = (now) => { village.frame(Math.min(0.05, (now - last) / 1000)); last = now; moveTags(); requestAnimationFrame(tick); };
  if (still) window.preview = { S, draw, village, shot: () => { village.frame(0.03); village.frame(0.03); moveTags(); return village.renderer.info.render; } };
  else requestAnimationFrame(tick);
  $('wait').classList.add('gone');
} catch (error) {
  console.error(error);
  $('wait-text').textContent = w().failed;
  setTimeout(() => $('wait').classList.add('gone'), 2500);
}
