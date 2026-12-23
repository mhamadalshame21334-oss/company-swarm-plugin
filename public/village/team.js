// The simple plan the village can make by itself: the smallest team that fits, strong AI for the people who build.
// In a real project Claude looks at the folder first and then writes a better one.
const WHO = { web_app: 'frontend-dev', backend_api: 'backend-dev', ui_design_system: 'designer', playable_game: 'gameplay-dev', '3d_art_levels': 'game-artist', promo_video: 'vfx-editor', audio_post: 'sound-producer', security_audit: 'sec-auditor' };
const PART = { web_app: 'app', backend_api: 'app', ui_design_system: 'app', security_audit: 'app', playable_game: 'game', '3d_art_levels': 'game', promo_video: 'video', audio_post: 'video' };
const MAIN = { software: 'web_app', game: 'playable_game', video: 'promo_video', design: 'ui_design_system', full_launch: 'web_app' };
const CODE = new Set(['frontend-dev', 'backend-dev', 'gameplay-dev', 'architect']);
const MAKES = new Set([...CODE, 'designer', 'kiki', 'chihiro', 'game-artist', 'vfx-editor', 'video-director', 'sound-producer', 'sec-auditor', 'qa-verifier']);

/** Which AI fits this job: 'opus', 'sonnet' or 'haiku'. */
export function modelFor(id, budget = 'balanced') {
  if (budget === 'lean') return CODE.has(id) ? 'sonnet' : 'haiku';
  if (budget === 'full') return MAKES.has(id) ? 'opus' : 'sonnet';
  return CODE.has(id) ? 'opus' : MAKES.has(id) ? 'sonnet' : 'haiku';
}

export function sizeOf({ deliverables = [], scope = 'mvp', team = 'auto' }) {
  if (team === 'small' || team === 'full') return team === 'full' ? 'large' : 'small';
  const parts = new Set(deliverables.map((d) => PART[d])).size;
  if (parts > 2 || scope === 'flagship') return 'large';
  return parts > 1 || scope === 'production' ? 'medium' : 'small';
}

/** Turns the long list of possible people into the team that is needed, with one step for everyone. `only` is a team the person picked. */
export function fitTeam(plan, answers, only) {
  const wanted = answers.deliverables?.length ? answers.deliverables : [MAIN[answers.projectType]]; const size = sizeOf({ ...answers, deliverables: wanted });
  const first = wanted.includes(MAIN[answers.projectType]) ? MAIN[answers.projectType] : wanted[0]; const order = [first, ...wanted.filter((d) => d !== first)];
  let ids;
  if (only) ids = only; else if (size === 'small') ids = [WHO[first]]; else if (size === 'medium') {
    const apart = order.filter((d, i) => order.findIndex((x) => PART[x] === PART[d]) === i); ids = [...new Set([...apart, ...order])].slice(0, 2).map((d) => WHO[d]); if (answers.scope !== 'mvp' || ids.length < 2) ids.push('qa-verifier');
  } else ids = [...(answers.team === 'full' ? plan.agents.filter((a) => a.enabled !== false).map((a) => a.id) : []), ...order.map((d) => WHO[d]), 'qa-verifier'];
  const on = new Set(['pm', ...ids]); if (!on.has('sec-auditor') && wanted.includes('security_audit') && !only && size !== 'small') on.add('sec-auditor');
  plan.agents.forEach((a) => { a.enabled = on.has(a.id); a.llmModel = modelFor(a.id, answers.budget); });
  plan.departments.forEach((d) => { d.enabled = d.id === 'main-hq' || plan.agents.some((a) => a.enabled && a.companyId === d.id); });
  const here = plan.agents.filter((a) => a.enabled && a.id !== 'pm' && a.id !== 'qa-verifier'); const checker = on.has('qa-verifier') ? 'qa-verifier' : 'pm';
  plan.stories = [...here.map((a) => ({ title: `Job: ${a.id}`, owner: a.id, companyId: a.companyId })), { title: 'Full QA', owner: checker, companyId: 'main-hq' }].map((s, i) => ({ id: `S${i + 1}`, status: 'backlog', acceptance: [], ...s }));
  plan.size = size; return plan;
}
