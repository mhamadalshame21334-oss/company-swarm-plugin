// The practice village: no AI runs here. It plays a made up project in the same shape as the real thing, so every screen can be tried.
import { recommendStaffing } from '../js/staffing-advisor.js';
import { BUILDINGS, JOBS, TITLES, HOUSES } from './words.js';

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const cap = (n) => Math.max(0, Math.round(n));

// What each job really looks like in Claude Code: [kind, file or words, lines on the screen]
const WORK = {
  pm: [['read', 'README.md', ['# Coffee shop launch', '', 'Menu, booking and a small game', 'Opening day: Saturday']], ['write', 'docs/plan.md', ['+ ## First version', '+ - Menu page', '+ - Booking page', '+ - Works on a phone', '+ ## Later', '+ - Loyalty card']], ['lead', 'Menu page for Leo', ['Leo: menu page', 'Sora: colours and letters', 'Nora: check on a phone']]],
  architect: [['search', 'fetch(', ['src/booking.js:12  fetch(', 'src/menu.js:8      fetch(', '2 places found']], ['write', 'docs/parts.md', ['+ menu    -> src/menu.js', '+ booking -> src/booking.js', '+ server  -> api/book.js', '+ One owner for each file']], ['read', 'package.json', ['{', '  "name": "coffee-shop",', '  "type": "module"', '}']]],
  'frontend-dev': [['write', 'menu.html', ['+ <section class="menu">', '+   <h2>Coffee</h2>', '+   <li>Flat white <b>3.50</b></li>', '+   <li>Iced latte <b>4.20</b></li>', '+ </section>']], ['write', 'src/menu.js', ['- const items = [];', '+ const items = await load("menu.json");', '+ for (const item of items) {', '+   list.append(card(item));', '+ }']], ['run', 'Open the page', ['$ npm run dev', '', '  Local: http://localhost:5173', '  ready in 312 ms']], ['read', 'design/colours.css', [':root {', '  --cream: #f6f0df;', '  --coffee: #4a2d20;', '  --leaf: #596946;', '}']]],
  'backend-dev': [['write', 'api/book.js', ['+ export async function book(req) {', '+   const { day, time, people } = req.body;', '+   if (await full(day, time)) return no();', '+   return save({ day, time, people });', '+ }']], ['run', 'Run the tests', ['$ npm test', '', '✔ books a free table', '✔ says no when it is full', '✔ needs a name', '3 passing']], ['read', 'data/tables.json', ['[', '  { "table": 1, "seats": 2 },', '  { "table": 2, "seats": 4 }', ']']]],
  'qa-verifier': [['run', 'Check everything', ['$ npm test', '✔ menu shows 14 drinks', '✔ booking works on a phone', '✔ Arabic goes right to left', '12 passing']], ['read', 'menu.html', ['<section class="menu">', '  <h2>Coffee</h2>', '  <li>Flat white <b>3.50</b></li>']], ['web', 'localhost:5173', ['Opening the page...', 'Width 390: fits', 'Buttons are big enough', 'No errors']]],
  designer: [['write', 'design/colours.css', ['+ --cream: #f6f0df;', '+ --coffee: #4a2d20;', '+ --leaf: #596946;', '+ --sun: #e9b44c;']], ['write', 'design/home.svg', ['+ <rect class="table" />', '+ <circle class="cup" />', '+ <text>Open at 7</text>']], ['read', 'docs/plan.md', ['## First version', '- Menu page', '- Booking page']]],
  specialist: [['write', 'design/motion.css', ['+ @keyframes steam {', '+   from { opacity: 0 }', '+   to { transform: translateY(-9px) }', '+ }']], ['read', 'design/home.svg', ['<circle class="cup" />', '<text>Open at 7</text>']]],
  'game-designer': [['write', 'game/rules.md', ['+ Catch 10 beans to win', '+ Three spills and you lose', '+ Faster every 20 seconds']], ['read', 'docs/plan.md', ['Small coffee game', 'One level']]],
  'gameplay-dev': [['write', 'game/play.js', ['+ if (cup.hits(bean)) {', '+   score += 1;', '+   sound.pop();', '+ }', '+ if (score === 10) win();']], ['run', 'Play a test round', ['$ npm run play', 'score 10, you win', '60 frames a second']]],
  'game-artist': [['write', 'game/art/bean.svg', ['+ <ellipse rx="9" ry="13" />', '+ <path class="line" />']], ['read', 'game/rules.md', ['Catch 10 beans to win', 'Three spills and you lose']]],
  'video-director': [['write', 'video/script.md', ['+ 0:00 The door opens', '+ 0:06 Steam from a cup', '+ 0:14 Friends at a table', '+ 0:26 Open on Saturday']], ['read', 'docs/plan.md', ['Opening video, 30 seconds']]],
  'vfx-editor': [['write', 'video/cut.json', ['+ { "shot": 1, "from": 0, "to": 6 },', '+ { "shot": 2, "from": 6, "to": 14 }']], ['run', 'Make the video', ['$ npm run video', 'frame 220 of 900', 'frame 610 of 900', 'frame 900 of 900', 'opening.mp4 saved']]],
  'sound-producer': [['write', 'video/sound.json', ['+ { "music": "guitar", "at": 0 },', '+ { "sound": "door", "at": 0.4 }']], ['run', 'Mix the sound', ['$ npm run sound', 'music  -16 LUFS', 'voice  -14 LUFS', 'mix.wav saved']]],
};
WORK.po = WORK.pm; WORK['agency-creative'] = WORK.designer; WORK.worker = WORK['frontend-dev']; WORK['overflow-dev'] = WORK['frontend-dev'];

const SAY = {
  en: { permission: 'Add a small calendar tool for the booking page', question: 'Which picture should be first on the page?', options: ['The coffee', 'The room', 'You choose'], note: 'You like warm colours and short sentences.', result: 'Your coffee shop page is ready', sum: 'The menu, the booking page, a small coffee game and a 30 second video are made.\n\nIt works on a phone and in Arabic. Booking was tested with practice tables only.', hand: ['The colours are ready for you', 'Can you look at this?', 'This part is done'], chat: (n) => `This is the practice village, so I cannot really answer. In the real one, ${n} is a worker on your own Claude plan and does what you write.`, name: 'Coffee shop launch', goal: 'A website for my coffee shop' },
  ar: { permission: 'إضافة أداة تقويم صغيرة لصفحة الحجز', question: 'أي صورة تكون الأولى في الصفحة؟', options: ['القهوة', 'المكان', 'اختر أنت'], note: 'تحب الألوان الدافئة والجمل القصيرة.', result: 'صفحة مقهاك جاهزة', sum: 'اكتملت القائمة وصفحة الحجز ولعبة قهوة صغيرة وفيديو مدته 30 ثانية.\n\nتعمل على الهاتف وبالعربية. جُرّب الحجز بطاولات تجريبية فقط.', hand: ['الألوان جاهزة لك', 'هل يمكنك مراجعة هذا؟', 'انتهى هذا الجزء'], chat: (n) => `هذه قرية للتجربة، لذلك لا أستطيع الرد فعلاً. في القرية الحقيقية يعمل ${n} باشتراكك في Claude وينفذ ما تكتبه.`, name: 'إطلاق المقهى', goal: 'موقع لمقهاي' },
};
const PAGE = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;font:16px/1.5 Georgia,serif;background:#f6f0df;color:#4a2d20}header{padding:34px 22px;background:#4a2d20;color:#f6f0df;text-align:center}h1{margin:0;font-size:34px}main{max-width:520px;margin:auto;padding:22px}li{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px dashed #a67c56}ul{padding:0}button{width:100%;padding:13px;border:0;border-radius:8px;background:#596946;color:#fff;font:inherit}</style><header><h1>Corner Coffee</h1>Open every day at 7</header><main><h2>Menu</h2><ul><li>Flat white<b>3.50</b><li>Iced latte<b>4.20</b><li>Cardamom coffee<b>3.80</b><li>Date cake<b>4.00</b></ul><button>Book a table</button></main>';

export function createDemo(lang, tell) {
  let t = SAY[lang] || SAY.en; let timer = null; let tick = 0; let n = 0; const id = (p) => `${p}${(n += 1)}`; const now = () => new Date().toISOString(); let s;
  const templates = Object.fromEntries(Object.entries(HOUSES).map(([k, [arch, team]]) => [k, { id: k, label: BUILDINGS[k][0], archStyle: arch, starterTeam: team }]));
  const person = (p) => ({ id: p.id || id('p'), name: p.name, title: p.title || JOBS[p.rolePreset]?.[0] || 'Helper', rolePreset: p.rolePreset, companyId: p.companyId, llmModel: /opus|carbon/i.test(p.llmModel) ? 'opus' : /sonnet|neon/i.test(p.llmModel) ? 'sonnet' : 'haiku', brief: p.brief || '', status: 'idle', act: null, currentActivity: '', activeFile: '', screenTitle: '', screenLines: [], paused: false, usage: { totalTokens: 0, toolCalls: 0 }, at: Math.floor(Math.random() * 3) });
  const hq = () => ({ id: 'main-hq', name: 'Main office', template: 'product_hq', archStyle: 'loft_hq', plotIndex: 0 });
  const out = (type, payload = {}) => tell({ type: 'event', event: { type, payload }, snapshot: s });
  const news = (from, k, more) => { const m = { id: id('n'), from, k, ts: now(), ...more }; s.boardMessages.unshift(m); s.boardMessages.length = Math.min(80, s.boardMessages.length); out('board:post', { message: m }); };
  const people = () => Object.values(s.agents);

  function start(plan, extra = {}) {
    const old = s || {}; const companies = { 'main-hq': hq() };
    plan.departments.filter((d) => d.enabled !== false && d.id !== 'main-hq').forEach((d) => { companies[d.id] = { id: d.id, name: BUILDINGS[d.template]?.[0] || d.name, template: d.template, archStyle: HOUSES[d.template][0], plotIndex: Object.keys(companies).length }; });
    s = { mode: 'demo', phase: 'running', connected: true, lighting: old.lighting || 'day', maxWorkers: 20, project: { name: plan.projectName, idea: plan.mission || '', lang }, companies, agents: {}, plan: { stories: plan.stories.map((x) => ({ ...x, status: 'backlog' })) }, archivedUsage: [], directChats: {}, boardMessages: [], questions: [], files: {}, result: null,
      limit: extra.limit || old.limit || { tokens: 0, five: 0 }, ask: { delete: true, install: true, online: true, outside: true, ...(extra.ask || old.ask) }, planUsage: old.planUsage || { five: 18, fiveReset: Date.now() / 1000 + 9000, week: 6, weekReset: Date.now() / 1000 + 4e5 }, trouble: null, memory: old.memory || [t.note], teams: old.teams || [], companyTemplates: templates, rolePresets: Object.fromEntries(Object.keys(JOBS).map((k) => [k, { label: JOBS[k][0] }])), buildingSlots: Array(6).fill(0) };
    plan.agents.filter((a) => a.enabled !== false && companies[a.companyId]).forEach((a) => { s.agents[a.id] = person(a); }); tick = 0; asked = new Set();
  }
  let asked = new Set();

  function work(a, quiet) {
    const list = WORK[a.rolePreset] || WORK.worker; const [k, f, lines] = list[a.at % list.length]; a.at += 1; const more = 900 + Math.random() * 2600; if (a.paused) return;
    Object.assign(a, { status: 'working', act: { k, f }, activeFile: k === 'write' || k === 'read' ? f : a.activeFile, screenTitle: k === 'run' ? 'Terminal' : f, screenLines: lines, currentActivity: f });
    a.usage = { totalTokens: cap(a.usage.totalTokens + more), toolCalls: a.usage.toolCalls + 1 }; s.planUsage.five = Math.min(96, s.planUsage.five + 0.05); s.planUsage.week = Math.min(90, s.planUsage.week + 0.008);
    if (k === 'write') { if (!s.files[f] && !quiet) news(a.id, 'file', { text: f }); s.files[f] = { by: a.id, ts: now(), n: (s.files[f]?.n || 0) + 1 }; }
  }
  const ask = (q) => { const card = { id: id('q'), ts: now(), ...q }; s.questions.push(card); news(card.worker, 'asked', { text: card.text, kind: card.kind }); out('question', { question: card }); };
  const by = (role) => people().find((a) => a.rolePreset === role && !a.paused);
  function step(x, status) { x.status = status; news(x.owner, 'step', { step: { in_progress: 'start', qa: 'check', done: 'done' }[status], storyId: x.id }); }

  function beat(quiet) {
    tick += 1; const all = s.plan.stories; const free = people().filter((a) => !a.paused); if (!free.length || !all.length) return;
    const stopped = s.questions.length && s.questions.every((q) => q.kind === 'limit'); if (stopped) return;
    const waiting = new Set(s.questions.map((q) => q.worker)); const owners = new Set(all.filter((x) => x.status === 'in_progress' || x.status === 'qa').map((x) => x.owner));
    if (tick % 4 === 1 && s.phase === 'running') { const running = all.filter((x) => x.status === 'in_progress'); const check = all.find((x) => x.status === 'qa'); if (check) { step(check, 'done'); const q = by('qa-verifier'); if (q && q.id !== check.owner) out('agent:handoff', { from: q.id, to: check.owner, text: '' }); } else if (running.length && (running.length > 1 || tick > 6)) { step(running[0], 'qa'); const q = by('qa-verifier'); if (q && q.id !== running[0].owner) out('agent:handoff', { from: running[0].owner, to: q.id, text: t.hand[2] }); } const next = all.find((x) => x.status === 'backlog'); if (next && all.filter((x) => x.status === 'in_progress').length < 3) step(next, 'in_progress'); }
    free.forEach((a, i) => { if (waiting.has(a.id)) return; const on = owners.has(a.id) || (i + Math.floor(tick / 5)) % 5 < 3; if (on) { if ((i + tick) % 2 === 0 || !a.act || a.status !== 'working') work(a, quiet); } else if (a.status === 'working') { a.status = 'waiting'; a.act = { k: 'finished' }; } });
    if (tick % 5 === 3) { const c = pick(Object.keys(s.companies)); const here = free.filter((a) => a.companyId === c); if (here.length > 1) { const a = pick(here); const b = pick(here.filter((x) => x !== a)); out('agent:handoff', { from: a.id, to: b.id, text: t.hand[tick % 2] }); } }
    const total = people().reduce((m, a) => m + a.usage.totalTokens, 0); if (!s.questions.length && ((s.limit.tokens && total > s.limit.tokens) || (s.limit.five && s.planUsage.five >= s.limit.five))) { const what = s.limit.tokens && total > s.limit.tokens ? 'tokens' : 'five'; ask({ kind: 'limit', what, worker: free[0].id, text: '', more: what === 'five' ? 10 : 50000, options: [{ id: 'more' }, { id: 'stop' }] }); }
    const dev = by('backend-dev') || by('frontend-dev'); if (tick === 9 && dev && s.ask.install && !asked.has(1)) { asked.add(1); ask({ kind: 'permission', risk: 'install', worker: dev.id, text: t.permission, detail: 'npm install small-calendar', options: [{ id: 'yes' }, { id: 'no' }] }); }
    const art = by('designer') || by('frontend-dev'); if (tick === 17 && art && !asked.has(2)) { asked.add(2); ask({ kind: 'question', worker: art.id, text: t.question, options: t.options.map((o) => ({ id: o, label: o })) }); }
    if (s.phase === 'running' && all.every((x) => x.status === 'done')) { s.phase = 'finished'; s.result = { title: t.result, summary: t.sum, open: 'index.html', page: PAGE, ts: now() }; people().forEach((a) => { a.status = 'waiting'; a.act = { k: 'finished' }; }); news(people()[0].id, 'finished'); out('plan:update', { finished: true }); play(false); return; }
    out('usage:update');
  }
  function play(on) { clearInterval(timer); timer = on ? setInterval(beat, 2600) : null; s.playing = on; }

  const DO = {
    lighting: (m) => { s.lighting = m.lighting; }, demo: (m) => { if (m.on && s.phase === 'finished') { s.plan.stories.forEach((x) => { x.status = 'backlog'; }); s.phase = 'running'; s.result = null; s.files = {}; s.boardMessages = []; tick = 0; asked = new Set(); } play(m.on); },
    apply_staffing: (m) => { start(m.payload, m.extra); news(people()[0].id, 'started'); play(true); beat(); }, chat: (m) => { const list = (s.directChats[m.agentId] ||= []); list.push({ id: id('c'), sender: 'user', text: m.message, ts: now() }); setTimeout(() => { list.push({ id: id('c'), sender: 'agent', text: t.chat(s.agents[m.agentId]?.name), ts: now() }); out('chat:message', { agentId: m.agentId }); }, 700); },
    quick: (m) => { (s.directChats[m.agentId] ||= []).push({ id: id('c'), sender: 'user', text: m.message, ts: now() }, { id: id('c'), sender: 'agent', text: m.answer, ts: now() }); },
    hire_agent: (m) => { const a = person(m.payload); s.agents[a.id] = a; out('agent:spawn', { agent: a }); news(a.id, 'joined'); }, fire_agent: (m) => { const a = s.agents[m.agentId]; if (!a) return; s.archivedUsage.push({ agentId: a.id, name: a.name, llmModel: a.llmModel, ...a.usage }); delete s.agents[a.id]; s.plan.stories.forEach((x) => { if (x.owner === a.id) x.owner = Object.keys(s.agents)[0]; }); }, bulk_fire_agents: (m) => m.agentIds.forEach((x) => DO.fire_agent({ agentId: x })),
    move_agent: (m) => { s.agents[m.agentId].companyId = m.companyId; },
    create_company: ({ payload: p }) => { const h = HOUSES[p.template]; const key = id('house'); s.companies[key] = { id: key, name: p.name, template: p.template, archStyle: h[0], plotIndex: Object.keys(s.companies).length }; if (p.spawnStarterTeam) h[1].forEach(([name, rolePreset]) => { const a = person({ name, rolePreset, companyId: key, llmModel: 'haiku', title: JOBS[rolePreset]?.[0] }); s.agents[a.id] = a; }); }, delete_company: (m) => { people().filter((a) => a.companyId === m.companyId).forEach((a) => DO.fire_agent({ agentId: a.id })); delete s.companies[m.companyId]; },
    agent_action: (m) => { const a = s.agents[m.agentId]; if (m.action === 'lounge') Object.assign(a, { paused: true, status: 'waiting' }); if (m.action === 'desk') { a.paused = false; work(a); } if (m.action === 'war_room') people().filter((x) => x.companyId === a.companyId).forEach((x) => { x.status = 'war_room'; }); if (m.action === 'handoff') out('agent:handoff', { from: a.id, to: m.to, text: t.hand[1] }); },
    answer: (m) => { const q = s.questions.find((x) => x.id === m.id); s.questions = s.questions.filter((x) => x !== q); if (q?.kind === 'limit') { if (m.answer === 'more') s.limit = q.what === 'five' ? { ...s.limit, five: Math.min(100, Math.round(s.planUsage.five) + 10) } : { ...s.limit, tokens: people().reduce((k, a) => k + a.usage.totalTokens, 0) + 50000 }; else play(false); } out('question:closed', { id: m.id, answer: m.answer }); },
    rules: (m) => { if (m.limit) s.limit = m.limit; if (m.ask) Object.assign(s.ask, m.ask); }, memory: (m) => { s.memory = m.notes; }, teams: (m) => { s.teams = m.teams; }, step: (m) => { const x = s.plan.stories.find((y) => y.id === m.id); if (x) x.title = m.title; }, clear_unread: () => {},
  };

  start(recommendStaffing({ goal: t.goal, projectType: 'full_launch', scope: 'production', budget: 'balanced', leadership: 'shared_hq' })); s.project.name = t.name; s.project.practice = true;
  s.agents.po && (s.agents.po.at = 1); step(s.plan.stories[0], 'done'); step(s.plan.stories[1], 'in_progress'); step(s.plan.stories[2], 'in_progress'); for (let i = 0; i < 5; i++) people().forEach((a) => work(a, true)); tick = 2; s.boardMessages.forEach((m, i) => { m.ts = new Date(Date.now() - 6e4 * (i + 1)).toISOString(); }); play(true);
  return { snapshot: s, send(rpc, payload = {}) { DO[rpc]?.(payload); out(rpc); return Promise.resolve(true); }, language(l) { t = SAY[l] || SAY.en; if (s.project.practice) s.project.name = t.name; }, stop: () => play(false), beat };
}
