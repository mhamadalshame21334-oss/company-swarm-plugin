// How a company is put together: its departments (one floor each), its people, the structures you can pick, which AI fits which work,
// and who is connected to whom. The page and the local server both use this file, so they always agree.
export const DEPARTMENTS = Object.fromEntries([
  ['product_hq', 'Leadership', '#b5744e'], ['software_dev', 'Building', '#4a688e'], ['ui_ux_agency', 'Design', '#ce624c'], ['game_dev_studio', 'Game', '#596946'],
  ['video_dev_studio', 'Video', '#d48224'], ['security_firm', 'Checking', '#3e7f8c'], ['marketing_studio', 'Release', '#8a6aa0'], ['ai_research_lab', 'Research', '#7c9e82'], ['devops_ops', 'Operations', '#6b7078'], ['custom', 'Own department', '#a67c56'],
].map(([id, label, colour]) => [id, { id, label, colour, defaultPurpose: '' }]));
export const MAX_FLOORS = 8; export const MAX_AGENTS = 8;

// [id, name, title, role, department, kind of work]. hard: thinking and the most difficult part. build: the main work. easy: release and small jobs
export const CREW = [
  ['pm', 'Elena', 'Lead', 'pm', 'product_hq', 'hard'], ['architect', 'Marcus', 'Hard parts', 'architect', 'product_hq', 'hard'],
  ['frontend-dev', 'Leo', 'Page Builder', 'frontend-dev', 'software_dev', 'build'], ['backend-dev', 'Devon', 'Data Builder', 'backend-dev', 'software_dev', 'build'],
  ['designer', 'Sora', 'Screen Designer', 'designer', 'ui_ux_agency', 'build'], ['kiki', 'Kiki', 'Brand Designer', 'agency-creative', 'ui_ux_agency', 'build'], ['chihiro', 'Chihiro', 'Motion Designer', 'specialist', 'ui_ux_agency', 'build'],
  ['gameplay-dev', 'Pazu', 'Game Programmer', 'gameplay-dev', 'game_dev_studio', 'build'], ['game-artist', 'Mei', 'Game Artist', 'game-artist', 'game_dev_studio', 'build'], ['game-designer', 'Haku', 'Game Designer', 'game-designer', 'game_dev_studio', 'build'],
  ['vfx-editor', 'Sophie', 'Video Editor', 'vfx-editor', 'video_dev_studio', 'build'], ['sound-producer', 'Fio', 'Sound Producer', 'sound-producer', 'video_dev_studio', 'build'], ['video-director', 'Howl', 'Video Director', 'video-director', 'video_dev_studio', 'build'],
  ['qa-verifier', 'Nora', 'Checker', 'qa-verifier', 'security_firm', 'build'], ['sec-auditor', 'Ashitaka', 'Safety Checker', 'qa-verifier', 'security_firm', 'build'], ['release', 'Curtis', 'Release helper', 'worker', 'marketing_studio', 'easy'],
].map(([id, name, title, rolePreset, department, kind]) => ({ id, name, title, rolePreset, department, kind }));
const WHO = new Map(CREW.map((p) => [p.id, p]));

const MAKERS = { software: ['frontend-dev', 'backend-dev', 'designer'], game: ['gameplay-dev', 'game-artist', 'sound-producer', 'game-designer'], video: ['vfx-editor', 'sound-producer', 'video-director'], design: ['designer', 'kiki', 'chihiro'], full_launch: ['frontend-dev', 'designer', 'gameplay-dev', 'vfx-editor'] };
export const TYPES = Object.keys(MAKERS);
export const STRUCTURES = { solo: 1, pair: 2, line: 3, floors: 5 }; // how many people each one starts with, without the lead
export const suggested = (type) => ({ software: 'line', game: 'line', video: 'pair', design: 'pair', full_launch: 'floors' }[type] || 'line');

/** The people of a structure, the most useful first. */
export function peopleFor(type, structure, count = STRUCTURES[structure] || 3) {
  const [first, ...more] = MAKERS[type] || MAKERS.software; const all = ['architect', first, more[0], 'qa-verifier', 'release', ...more.slice(1), 'sec-auditor'];
  const start = { solo: [first], pair: [first, 'qa-verifier'], line: ['architect', first, 'release'] }[structure] || []; const list = [...new Set([...start, ...all, ...CREW.map((p) => p.id)])].filter((id) => id !== 'pm');
  return list.slice(0, Math.max(1, Math.min(MAX_AGENTS, count)));
}

// ---------- which AI does what ----------
export const LEVEL = { haiku: 0, sonnet: 1, opus: 2 }; const MODELS = Object.keys(LEVEL); export const stronger = (m) => MODELS[Math.min(2, (LEVEL[m] ?? 0) + 1)];
export const MODEL_FOR = { hard: 'opus', build: 'sonnet', easy: 'haiku' };
/** saving: 'lean' uses the least, 'balanced' gives every kind of work its own AI, 'full' lets the strongest build. */
export function modelFor(id, saving = 'balanced') {
  const kind = WHO.get(id)?.kind || 'build'; if (saving === 'lean') return kind === 'easy' ? 'haiku' : 'sonnet'; if (saving === 'full') return kind === 'easy' ? 'sonnet' : 'opus'; return MODEL_FOR[kind];
}
/** Problems in a plan that would waste the person's usage, or give hard work to an AI that is too light. Empty when all is well. */
export function wrongModels(steps, modelOf) {
  const out = []; const has = new Set(steps.map((s) => modelOf(s.owner))); const makers = steps.filter((s) => modelOf(s.owner));
  for (const s of makers) {
    const m = modelOf(s.owner); if (s.level === 'hard' && m === 'haiku' && (has.has('opus') || has.has('sonnet'))) out.push(`${s.id} is hard, but its owner works with haiku. Give it to somebody with a stronger model.`);
    if (s.level === 'easy' && m === 'opus' && has.size > 1) out.push(`${s.id} is easy, but its owner works with opus. Give it to somebody with a lighter model.`);
  }
  const top = makers.filter((s) => modelOf(s.owner) === 'opus').length; const most = Math.max(1, Math.floor(makers.length / 3));
  if (has.has('opus') && has.size > 1 && top > most) out.push(`${top} of ${makers.length} steps use opus. Opus only does the hardest part (at most ${most} here), and the others follow its example.`);
  return out;
}

// ---------- a plan the page can make by itself ----------
export const person = (id, saving) => { const p = WHO.get(id); return { ...p, companyId: p.department === 'product_hq' ? 'main-hq' : p.department, llmModel: modelFor(id, saving), brief: '', enabled: true }; };
export const floorsOf = (agents) => [...new Set(['product_hq', ...agents.map((a) => a.department || (a.companyId === 'main-hq' ? 'product_hq' : a.companyId))])].filter((d) => DEPARTMENTS[d]).map((d) => ({ id: d === 'product_hq' ? 'main-hq' : d, template: d, name: DEPARTMENTS[d].label, enabled: true }));
/** Steps for a simple plan: one for each person, in the order in which the work is handed on. */
export function simplePlan(agents) {
  const team = agents.filter((a) => a.id !== 'pm'); const order = { hard: 0, build: 1, easy: 3 }; const rank = (a) => (/qa-verifier|sec-auditor/.test(a.id) ? 2 : order[WHO.get(a.id)?.kind] ?? 1); const list = [...team].sort((a, b) => rank(a) - rank(b));
  const steps = list.map((a) => ({ title: `Job: ${a.id}`, owner: a.id, level: WHO.get(a.id)?.kind || 'build' })); if (!list.some((a) => rank(a) === 2)) steps.push({ title: 'Full QA', owner: 'pm', level: 'build' });
  return steps.map((s, i) => ({ id: `S${i + 1}`, status: 'backlog', acceptance: [], after: i ? [`S${i}`] : [], ...s }));
}

// ---------- who works with whom ----------
/** The cables of a company, only from what is really there. k: lead (gets work from), pass (hands a result to), talk (wrote to). on: right now. */
export function linksOf({ agents = {}, plan, talks = {} }, now = Date.now()) {
  const out = []; const lead = agents.pm || Object.values(agents)[0]; const steps = plan?.stories || []; const by = new Map(steps.map((s) => [s.id, s])); const seen = new Map(); const busy = (a) => !!a.run || a.status === 'working';
  const add = (a, b, k, on) => { if (a === b || !agents[a] || !agents[b]) return; const key = `${a}|${b}|${k}`; const old = seen.get(key); if (old) old.on ||= on; else { const l = { a, b, k, on: !!on }; seen.set(key, l); out.push(l); } };
  for (const a of Object.values(agents)) if (lead && a.id !== lead.id) add(lead.id, a.id, 'lead', busy(a));
  for (const s of steps) for (const id of s.after || []) { const from = by.get(id); if (from) add(from.owner, s.owner, 'pass', s.status === 'in_progress' || s.status === 'qa'); }
  for (const [key, ts] of Object.entries(talks)) { const [a, b] = key.split('|'); add(a, b, 'talk', now - ts < 120000); } return out;
}
