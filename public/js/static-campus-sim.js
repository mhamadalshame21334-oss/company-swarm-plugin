// Zero-backend browser sandbox simulator for GitHub Pages / static hosting.
// Mirrors server/roles.mjs + server/state-store.mjs + server/chat-responder.mjs with localStorage persistence.

const STORAGE_KEY = 'company_campus_static_v3';

const MODEL_PRICING = {
  'Gemini 4 Neon': { input: 2.5, output: 10.0, cacheRead: 0.35 },
  'Gemini 4 Carbon': { input: 1.75, output: 7.0, cacheRead: 0.25 },
  'Gemini 4 Hydrogen': { input: 0.3, output: 1.2, cacheRead: 0.05 },
  'Gemini 4 Helium': { input: 0.15, output: 0.6, cacheRead: 0.03 },
};

function estimateCostUsd(modelName, u = {}) {
  const t = MODEL_PRICING[modelName] || MODEL_PRICING['Gemini 4 Hydrogen'];
  return Number((((u.inputTokens || 0) * t.input + (u.outputTokens || 0) * t.output + (u.cacheReadTokens || 0) * t.cacheRead) / 1_000_000).toFixed(5));
}

const BUILDING_SLOTS = [
  { index: 0, originX: -12.5, originZ: -1.5, width: 20, depth: 15, doorSide: 'south' },
  { index: 1, originX: 12.5, originZ: -1.5, width: 18, depth: 15, doorSide: 'south' },
  { index: 2, originX: -12.5, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 3, originX: 12.5, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
];

const BUILDING_LOCAL_DESKS = [
  { x: -5.5, z: -1.4, rotY: Math.PI }, { x: -1.9, z: -1.4, rotY: Math.PI },
  { x: 1.9, z: -1.4, rotY: Math.PI }, { x: 5.5, z: -1.4, rotY: Math.PI },
  { x: -5.5, z: 2.3, rotY: Math.PI }, { x: -1.9, z: 2.3, rotY: Math.PI },
  { x: 1.9, z: 2.3, rotY: Math.PI }, { x: 5.5, z: 2.3, rotY: Math.PI },
  { x: -5.5, z: 4.8, rotY: Math.PI }, { x: -1.9, z: 4.8, rotY: Math.PI },
  { x: 1.9, z: 4.8, rotY: Math.PI }, { x: 5.5, z: 4.8, rotY: Math.PI },
];

const HQ_WAR_ROOM_LOCAL = [
  { x: -7.0, z: -4.8, rotY: 0.3 }, { x: -5.2, z: -4.8, rotY: 0 }, { x: -3.4, z: -4.8, rotY: -0.3 },
  { x: -7.0, z: -2.8, rotY: 2.8 }, { x: -5.2, z: -2.8, rotY: Math.PI }, { x: -3.4, z: -2.8, rotY: -2.8 },
];

const HQ_LOUNGE_LOCAL = [
  { x: -7.2, z: 4.1, rotY: 0.5 }, { x: -5.4, z: 4.9, rotY: -0.3 }, { x: -4.0, z: 3.7, rotY: 1.1 },
  { x: -6.5, z: 5.4, rotY: -2.3 }, { x: -8.0, z: 5.1, rotY: 0.9 }, { x: -3.3, z: 5.3, rotY: -1.4 },
];

const worldSlot = (plot, l) => ({ x: plot.originX + l.x, z: plot.originZ + l.z, rotY: l.rotY ?? Math.PI });
const zoneTargetsFor = (plot) => ({
  war_room: HQ_WAR_ROOM_LOCAL.map((p) => worldSlot(plot, p)),
  lounge: HQ_LOUNGE_LOCAL.map((p) => worldSlot(plot, p)),
});
const allocateDesk = (plot, i) => {
  const desk = worldSlot(plot, BUILDING_LOCAL_DESKS[i % BUILDING_LOCAL_DESKS.length]);
  return { desk, chair: { x: desk.x, z: desk.z + 0.72, rotY: Math.PI }, standoff: { x: desk.x, z: desk.z + 1.4 }, deskSlot: i % BUILDING_LOCAL_DESKS.length };
};

const COMPANY_TEMPLATES = {
  product_hq: { id: 'product_hq', label: 'Product Engineering HQ', archStyle: 'loft_hq', referenceArt: './assets/reference/01_company_office_cutaway.jpg', defaultPurpose: 'Core product engineering & /company swarm orchestration', palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' }, starterTeam: [] },
  ui_ux_agency: {
    id: 'ui_ux_agency', label: 'Third-Party UI/UX Bakery & Cafe', archStyle: 'bakery_cafe', referenceArt: './assets/reference/02_seaside_bakery_cafe.jpg', defaultPurpose: 'External design systems, brand identity & interactive prototypes', palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#754d37', accent: '#835b3f', floor: 'terracotta' },
    starterTeam: [
      { name: 'Kiki', title: 'Agency Creative Director', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Neon', activity: 'Directing brand palette & art direction' },
      { name: 'Haku', title: 'Design Systems Specialist', rolePreset: 'specialist', department: 'Studio', llmModel: 'Gemini 4 Neon', activity: 'Packaging reusable component tokens' },
      { name: 'Chihiro', title: 'UI Motion Prototyper', rolePreset: 'designer', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Choreographing micro-interaction transitions' },
    ],
  },
  security_firm: {
    id: 'security_firm', label: 'Security Observatory & QA Firm', archStyle: 'observatory', referenceArt: './assets/reference/05_hilltop_library_observatory_twilight.jpg', defaultPurpose: 'Independent security reviews, threat modeling & compliance audits', palette: { wall: '#d1c9ab', roof: '#4e4332', trim: '#44352b', accent: '#7eb7c9', floor: 'tile' },
    starterTeam: [
      { name: 'Ashitaka', title: 'Security Auditor', rolePreset: 'qa-verifier', department: 'Verification', llmModel: 'Gemini 4 Carbon', activity: 'Auditing auth flows & input validation' },
      { name: 'San', title: 'Penetration Tester', rolePreset: 'specialist', department: 'Verification', llmModel: 'Gemini 4 Neon', activity: 'Scanning endpoints for edge-case exposures' },
    ],
  },
  marketing_studio: {
    id: 'marketing_studio', label: 'Growth Cottage Studio', archStyle: 'studio_cottage', referenceArt: './assets/reference/08_studio_cottage_exterior.jpg', defaultPurpose: 'Campaign storytelling, launch copy & conversion experiments', palette: { wall: '#f6f0df', roof: '#875a3d', trim: '#563e30', accent: '#835b3f', floor: 'cedar' },
    starterTeam: [
      { name: 'Sophie', title: 'Growth Strategist', rolePreset: 'pm', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Drafting launch positioning & landing hook' },
      { name: 'Howl', title: 'Brand Copywriter', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Writing release story & onboarding copy' },
    ],
  },
  ai_research_lab: {
    id: 'ai_research_lab', label: 'AI Greenhouse & Research Lab', archStyle: 'greenhouse', referenceArt: './assets/reference/03_treetop_greenhouse.jpg', defaultPurpose: 'Prompt evaluations, benchmarks & experimental agent workflows', palette: { wall: '#d4d7c0', roof: '#596946', trim: '#4e4332', accent: '#7c9e82', floor: 'cedar' },
    starterTeam: [
      { name: 'Pazu', title: 'Eval Scientist', rolePreset: 'architect', department: 'Leadership', llmModel: 'Gemini 4 Carbon', activity: 'Benchmarking agent accuracy & latency' },
      { name: 'Sheeta', title: 'Research Engineer', rolePreset: 'specialist', department: 'Engineering', llmModel: 'Gemini 4 Neon', activity: 'Curating golden evaluation datasets' },
    ],
  },
  devops_ops: {
    id: 'devops_ops', label: 'Mountain Rail DevOps Station', archStyle: 'train_station', referenceArt: './assets/reference/04_mountain_train_station_sunset.jpg', defaultPurpose: 'Deployments, observability, CI/CD pipelines & uptime SLA', palette: { wall: '#d1c9ab', roof: '#563e30', trim: '#44352b', accent: '#596946', floor: 'cedar' },
    starterTeam: [
      { name: 'Marco', title: 'SRE Lead', rolePreset: 'backend-dev', department: 'Engineering', llmModel: 'Gemini 4 Carbon', activity: 'Checking static & container readiness' },
      { name: 'Fio', title: 'Release Engineer', rolePreset: 'worker', department: 'Engineering', llmModel: 'Gemini 4 Hydrogen', activity: 'Automating build & smoke checks' },
    ],
  },
  custom: {
    id: 'custom', label: 'Custom Cottage Company', archStyle: 'studio_cottage', referenceArt: './assets/reference/08_studio_cottage_exterior.jpg', defaultPurpose: 'Custom specialized department or third-party partner studio', palette: { wall: '#f6f0df', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' },
    starterTeam: [{ name: 'Mei', title: 'Partner Lead', rolePreset: 'agency-creative', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Setting up custom partner workflow' }],
  },
};

const HIRE_ROLE_PRESETS = {
  pm: { label: 'Product Manager', department: 'Leadership', model: './assets/models/pm.glb', portrait: './assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  po: { label: 'Product Owner', department: 'Leadership', model: './assets/models/po.glb', portrait: './assets/portraits/po.png', accent: '#448660', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  architect: { label: 'Tech Lead / Architect', department: 'Leadership', model: './assets/models/architect.glb', portrait: './assets/portraits/architect.png', accent: '#48b2c4', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  designer: { label: 'UI/UX Designer', department: 'Studio', model: './assets/models/designer.glb', portrait: './assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'frontend-dev': { label: 'Frontend Developer', department: 'Engineering', model: './assets/models/frontend-dev.glb', portrait: './assets/portraits/frontend-dev.png', accent: '#3a8a8e', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'backend-dev': { label: 'Backend Developer', department: 'Engineering', model: './assets/models/backend-dev.glb', portrait: './assets/portraits/backend-dev.png', accent: '#4a688e', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  worker: { label: 'General Worker', department: 'Engineering', model: './assets/models/worker.glb', portrait: './assets/portraits/worker.png', accent: '#888e4a', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
  'qa-verifier': { label: 'QA Verifier', department: 'Verification', model: './assets/models/qa-verifier.glb', portrait: './assets/portraits/qa-verifier.png', accent: '#3ea86c', screenType: 'qa', defaultModel: 'Gemini 4 Neon' },
  'overflow-dev': { label: 'Swarm Developer', department: 'Engineering', model: './assets/models/overflow-dev.glb', portrait: './assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'code', defaultModel: 'Gemini 4 Hydrogen' },
  'agency-creative': { label: 'Agency Creative', department: 'Studio', model: './assets/models/agency-creative.glb', portrait: './assets/portraits/agency-creative.png', accent: '#6c926c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  specialist: { label: 'Custom Specialist', department: 'Engineering', model: './assets/models/specialist.glb', portrait: './assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'code', defaultModel: 'Gemini 4 Helium' },
};

const CORE_SPECS = [
  { id: 'pm', name: 'Elena', title: 'Product Manager', department: 'Leadership', rolePreset: 'pm', deskLocal: { x: -7.0, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Refining launch roadmap & cross-company briefs' },
  { id: 'po', name: 'Maya', title: 'Product Owner', department: 'Leadership', rolePreset: 'po', deskLocal: { x: -3.5, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Grooming Sprint stories & partner handoffs' },
  { id: 'architect', name: 'Marcus', title: 'Tech Lead / Architect', department: 'Leadership', rolePreset: 'architect', deskLocal: { x: 0.5, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', activity: 'Reviewing module contracts & multi-building state' },
  { id: 'designer', name: 'Sora', title: 'UI/UX Designer', department: 'Studio', rolePreset: 'designer', deskLocal: { x: 0.5, z: -4.2, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Coordinating Ghibli palette tokens with Atelier Sora' },
  { id: 'frontend-dev', name: 'Leo', title: 'Frontend Developer', department: 'Engineering', rolePreset: 'frontend-dev', deskLocal: { x: 4.1, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', activity: 'Building Ghibli 16-bit chibi cutaway campus' },
  { id: 'backend-dev', name: 'Devon', title: 'Backend Developer', department: 'Engineering', rolePreset: 'backend-dev', deskLocal: { x: 4.1, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', activity: 'Wiring Hire/Fire, Buildings & Usage Ledger APIs' },
  { id: 'worker', name: 'Sam', title: 'General Worker', department: 'Engineering', rolePreset: 'worker', deskLocal: { x: 0.5, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', activity: 'Running Ubuntu Blender 4.0 chibi rig exports' },
  { id: 'qa-verifier', name: 'Nora', title: 'QA Verifier', department: 'Verification', rolePreset: 'qa-verifier', deskLocal: { x: 7.4, z: -3.4, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Auditing campus tests, usage totals & WebGL health' },
];

const slugify = (s = '') => String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || `id-${Date.now().toString(36)}`;
const nowIso = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function makeUsage(inputTokens, outputTokens, cacheReadTokens, toolCalls, activeSeconds, idleZeroTokenSeconds, modelName) {
  const u = { inputTokens, outputTokens, cacheReadTokens, totalTokens: inputTokens + outputTokens + cacheReadTokens, estimatedCostUsd: 0, toolCalls, activeSeconds, idleZeroTokenSeconds };
  u.estimatedCostUsd = estimateCostUsd(modelName, u);
  return u;
}

function defaultScreen(rolePreset, title = '') {
  switch (rolePreset) {
    case 'pm': return { screenType: 'prd', screenTitle: 'docs/campus-roadmap.md', screenLines: ['# Multi-Building Campus PRD', '● Main Product HQ — core app & APIs', '● Atelier Sora — 3rd-party UI/UX partner', '○ Add Observatory / Greenhouse / Rail', '○ Track per-agent token & cost ledger'] };
    case 'po': return { screenType: 'prd', screenTitle: 'backlog/sprint-02.md', screenLines: ['Sprint 02 — Chibi Campus', '[DONE] S1  1:2 Chibi rigs & companions', '[DONE] S2  Cutaway multi-building plaza', '[PROG] S3  Hire & fire agents live', '[PROG] S4  Per-agent token & USD ledger'] };
    case 'architect': return { screenType: 'code', screenTitle: 'server/state-store.mjs', screenLines: ['export interface CompanyBuilding {', '  id: string; plotIndex: number;', '  archStyle: string; purpose: string;', '}', '// Fired agents keep archived spend'] };
    case 'designer':
    case 'agency-creative': return { screenType: 'design', screenTitle: 'atelier/STYLE_GUIDE.md', screenLines: ['PALETTE: Studio Ghibli 16-Bit', 'SWATCH #44352B  Espresso Outline', 'SWATCH #875A3D  Terracotta Brick', 'SWATCH #596946  Forest Moss', 'SWATCH #F6F0DF  Cream Canvas'] };
    case 'frontend-dev': return { screenType: 'diff', screenTitle: 'public/js/scene-builder.js', screenLines: ['+ addArchedWindow();', '+ spawnCompanion(cat.glb);', '+ spawnCompanion(owl.glb);', '+ toggle16BitPixelMode();'] };
    case 'backend-dev': return { screenType: 'code', screenTitle: 'server/office-server.mjs', screenLines: ['POST /api/companies', 'POST /api/agents/hire', 'POST /api/agents/:id/fire', 'GET  /api/usage'] };
    case 'worker': return { screenType: 'terminal', screenTitle: 'bash — ghibli-pipeline', screenLines: ['$ blender -b -P blender_build_characters.py', '11/11 chibi rigs + 2 companions OK', '[PASS] #44352B inverted hull baked'] };
    case 'qa-verifier': return { screenType: 'qa', screenTitle: 'qa/campus-checks.log', screenLines: ['[PASS] 11/11 GLB rigs valid', '[PASS] 2/2 cat & owl rigs valid', '[PASS] 6/6 plugin tests passing', '[PASS] Static GitHub Pages ready'] };
    default: return { screenType: 'code', screenTitle: `notes/${slugify(title || 'specialist')}.md`, screenLines: [`# ${title || 'Specialist'} Active Brief`, 'Ready for 1-on-1 desk chat, building', 'handoffs, and live token tracking!'] };
  }
}

function buildDefaultState() {
  const companies = {
    'main-hq': { id: 'main-hq', name: 'Main Product HQ', purpose: 'Core Product Engineering & /company Swarm HQ', template: 'product_hq', archStyle: 'loft_hq', plotIndex: 0, isDefault: true, palette: { ...COMPANY_TEMPLATES.product_hq.palette }, createdAt: nowIso() },
    'atelier-sora': { id: 'atelier-sora', name: 'Atelier Sora', purpose: 'Third-Party UI/UX & Bakery Design Agency', template: 'ui_ux_agency', archStyle: 'bakery_cafe', plotIndex: 1, isDefault: false, palette: { ...COMPANY_TEMPLATES.ui_ux_agency.palette }, createdAt: nowIso() },
  };
  const agents = {};
  const directChats = {};

  CORE_SPECS.forEach((s, idx) => {
    const preset = HIRE_ROLE_PRESETS[s.rolePreset];
    const desk = worldSlot(BUILDING_SLOTS[0], s.deskLocal);
    const scr = defaultScreen(s.rolePreset, s.title);
    const status = s.id === 'pm' || s.id === 'po' ? 'war_room' : 'working';
    agents[s.id] = {
      id: s.id, name: s.name, title: s.title, department: s.department, rolePreset: s.rolePreset, companyId: 'main-hq',
      accent: preset.accent, model: preset.model, portrait: preset.portrait, desk,
      chair: { x: desk.x, z: desk.z + 0.72, rotY: Math.PI }, standoff: { x: desk.x, z: desk.z + 1.4 },
      deskSlot: idx, status, targetZone: status === 'war_room' ? 'war_room' : 'desk', zoneSlot: idx % 6,
      currentActivity: s.activity, spokenStatus: `Right now I'm ${s.activity.charAt(0).toLowerCase()}${s.activity.slice(1)}.`,
      activeFile: scr.screenTitle, screenType: scr.screenType, screenTitle: scr.screenTitle, screenLines: scr.screenLines,
      llmModel: s.defaultModel, brief: s.activity,
      usage: makeUsage(3200 + idx * 940, 1100 + idx * 380, 6400 + idx * 1400, 4 + idx * 2, 180 + idx * 45, s.id === 'po' ? 95 : 20, s.defaultModel),
      unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'status', text: `${s.name} settled in at Main Product HQ` }],
    };
    directChats[s.id] = [{ id: uid(), sender: 'agent', text: `Welcome to **Main Product HQ**! I'm **${s.name}** (${s.title}). Ask about my status, token usage, or test hiring/building right in this browser sandbox!`, deliveryStatus: 'instant', ts: nowIso() }];
  });

  COMPANY_TEMPLATES.ui_ux_agency.starterTeam.forEach((m, i) => {
    const id = slugify(m.name);
    const preset = HIRE_ROLE_PRESETS[m.rolePreset];
    const coords = allocateDesk(BUILDING_SLOTS[1], i);
    const scr = defaultScreen(m.rolePreset, m.title);
    agents[id] = {
      id, name: m.name, title: m.title, department: m.department, rolePreset: m.rolePreset, companyId: 'atelier-sora',
      accent: preset.accent, model: preset.model, portrait: preset.portrait, ...coords,
      status: i === 2 ? 'waiting' : 'working', targetZone: i === 2 ? 'lounge' : 'desk', zoneSlot: i,
      currentActivity: m.activity, spokenStatus: `At Atelier Sora, I'm ${m.activity.charAt(0).toLowerCase()}${m.activity.slice(1)}.`,
      activeFile: scr.screenTitle, screenType: scr.screenType, screenTitle: scr.screenTitle, screenLines: scr.screenLines,
      llmModel: m.llmModel, brief: m.activity,
      usage: makeUsage(2400 + i * 700, 900 + i * 280, 4100 + i * 900, 3 + i, 140 + i * 30, i === 2 ? 120 : 15, m.llmModel),
      unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'status', text: `${m.name} joined Atelier Sora` }],
    };
    directChats[id] = [{ id: uid(), sender: 'agent', text: `Hello from **Atelier Sora**! I'm **${m.name}** (${m.title}). We're your external UI/UX bakery & studio across the plaza — ask about my work or tokens!`, deliveryStatus: 'instant', ts: nowIso() }];
  });

  return {
    version: 2,
    mode: 'demo',
    lighting: 'day',
    serverHealth: 'ok',
    project: { name: 'Ghibli Multi-Company Campus', mission: 'Interactive Studio Ghibli 16-bit chibi campus (GitHub Pages Sandbox)', phase: 'Interactive Web Sandbox' },
    plan: {
      columns: ['backlog', 'in_progress', 'qa', 'done'],
      stories: [
        { id: 'S1', title: '1:2 chibi rigs with #44352B espresso outlines', status: 'done', owner: 'worker', companyId: 'main-hq', acceptance: ['11/11 role GLBs', 'Calico cat & owl companions'] },
        { id: 'S2', title: 'Cutaway multi-building plaza & 16-Bit mode', status: 'done', owner: 'frontend-dev', companyId: 'main-hq', acceptance: ['Arched windows & brick oven', 'Nearest-neighbor pixel toggle'] },
        { id: 'S3', title: 'Hire/fire agents & Usage Cost Ledger', status: 'in_progress', owner: 'backend-dev', companyId: 'main-hq', acceptance: ['Archived spend for dismissed agents'] },
        { id: 'S4', title: 'Bakery & UI token handoffs', status: 'in_progress', owner: 'kiki', companyId: 'atelier-sora', acceptance: ['Cross-plaza collaboration'] },
        { id: 'S5', title: 'Public GitHub Pages static release', status: 'qa', owner: 'qa-verifier', companyId: 'main-hq', acceptance: ['Zero 404s & zero backend required'] },
      ],
    },
    companies,
    agents,
    archivedUsage: [],
    directChats,
    boardMessages: [{ id: uid(), from: 'pm', text: '@kiki Sending brief across the plaza — welcome to the interactive GitHub Pages campus!', ts: nowIso() }],
  };
}

export function createStaticCampusSim(onEvent) {
  let state;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state = saved ? JSON.parse(saved) : buildDefaultState();
    if (!state?.companies || !state?.agents) state = buildDefaultState();
  } catch {
    state = buildDefaultState();
  }

  let sprintTimer = null;
  let sprintStep = 0;

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function computeStats() {
    const list = Object.values(state.agents);
    let totalTokens = 0, estimatedCostUsd = 0, workingCount = 0, loungeCount = 0;
    for (const a of list) {
      totalTokens += a.usage?.totalTokens || 0;
      estimatedCostUsd += a.usage?.estimatedCostUsd || 0;
      if (['working', 'thinking', 'war_room'].includes(a.status)) workingCount++;
      if (a.targetZone === 'lounge' || a.status === 'waiting') loungeCount++;
    }
    for (const ar of state.archivedUsage || []) {
      totalTokens += ar.totalTokens || 0;
      estimatedCostUsd += ar.estimatedCostUsd || 0;
    }
    return { totalTokens, estimatedCostUsd: Number(estimatedCostUsd.toFixed(4)), workingCount, loungeCount, totalCompanies: Object.keys(state.companies).length };
  }

  function emit(type, payload) {
    persist();
    onEvent?.({ type: 'event', event: { type, payload }, stats: computeStats() });
  }

  function getSnapshot() {
    const companyZoneTargets = {};
    for (const co of Object.values(state.companies)) {
      const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
      if (plot) companyZoneTargets[co.id] = zoneTargetsFor(plot);
    }
    const copy = typeof structuredClone === 'function' ? structuredClone(state) : JSON.parse(JSON.stringify(state));
    return { ...copy, buildingSlots: BUILDING_SLOTS, companyTemplates: COMPANY_TEMPLATES, rolePresets: HIRE_ROLE_PRESETS, companyZoneTargets, stats: computeStats() };
  }

  function getUsageReport() {
    const totals = { totalTokens: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, estimatedCostUsd: 0, toolCalls: 0, idleZeroTokenSeconds: 0 };
    const byCo = {};
    for (const co of Object.values(state.companies)) {
      byCo[co.id] = { companyId: co.id, companyName: co.name, accent: co.palette?.accent || '#a67c56', activeAgents: 0, totalTokens: 0, estimatedCostUsd: 0 };
    }
    const rows = [];
    for (const a of Object.values(state.agents)) {
      const u = a.usage || {};
      const co = byCo[a.companyId];
      if (co) { co.activeAgents++; co.totalTokens += u.totalTokens || 0; co.estimatedCostUsd += u.estimatedCostUsd || 0; }
      totals.totalTokens += u.totalTokens || 0; totals.inputTokens += u.inputTokens || 0; totals.outputTokens += u.outputTokens || 0;
      totals.cacheReadTokens += u.cacheReadTokens || 0; totals.estimatedCostUsd += u.estimatedCostUsd || 0;
      totals.toolCalls += u.toolCalls || 0; totals.idleZeroTokenSeconds += u.idleZeroTokenSeconds || 0;
      rows.push({ agentId: a.id, name: a.name, companyName: state.companies[a.companyId]?.name || a.companyId, llmModel: a.llmModel, ...u, archived: false });
    }
    for (const ar of state.archivedUsage || []) {
      totals.totalTokens += ar.totalTokens || 0; totals.inputTokens += ar.inputTokens || 0; totals.outputTokens += ar.outputTokens || 0;
      totals.cacheReadTokens += ar.cacheReadTokens || 0; totals.estimatedCostUsd += ar.estimatedCostUsd || 0;
      totals.toolCalls += ar.toolCalls || 0; totals.idleZeroTokenSeconds += ar.idleZeroTokenSeconds || 0;
      rows.push({ ...ar, archived: true });
    }
    rows.sort((a, b) => (b.totalTokens || 0) - (a.totalTokens || 0));
    totals.estimatedCostUsd = Number(totals.estimatedCostUsd.toFixed(4));
    return { totals, companies: Object.values(byCo), agents: rows };
  }

  function addUsage(agent, inTok, outTok, cacheTok = 0, tools = 0) {
    const u = agent.usage || { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0, estimatedCostUsd: 0, toolCalls: 0, activeSeconds: 0, idleZeroTokenSeconds: 0 };
    u.inputTokens += inTok; u.outputTokens += outTok; u.cacheReadTokens += cacheTok;
    u.totalTokens = u.inputTokens + u.outputTokens + u.cacheReadTokens;
    u.toolCalls += tools; u.activeSeconds += 4;
    u.estimatedCostUsd = estimateCostUsd(agent.llmModel, u);
    agent.usage = u;
  }

  function createCompany(payload = {}) {
    const used = new Set(Object.values(state.companies).map((c) => c.plotIndex));
    const plot = BUILDING_SLOTS.find((p) => !used.has(p.index));
    if (!plot) return;
    const tpl = COMPANY_TEMPLATES[payload.template] || COMPANY_TEMPLATES.custom;
    const name = String(payload.name || tpl.label).trim().slice(0, 48);
    let id = slugify(name);
    while (state.companies[id]) id = `${id}-${Math.floor(Math.random() * 90 + 10)}`;
    const palette = { ...tpl.palette, accent: payload.accentColor || tpl.palette.accent };
    const co = { id, name, purpose: String(payload.purpose || tpl.defaultPurpose).slice(0, 140), template: tpl.id, archStyle: tpl.archStyle, plotIndex: plot.index, isDefault: false, palette, createdAt: nowIso() };
    state.companies[id] = co;
    emit('company:created', { company: co });
    if (payload.spawnStarterTeam !== false) {
      tpl.starterTeam.forEach((m) => hireAgent({ name: m.name, companyId: id, rolePreset: m.rolePreset, title: m.title, llmModel: m.llmModel, brief: m.activity }));
    }
    const msg = { id: uid(), from: 'pm', text: `New building opened on Plot #${plot.index + 1}: **${name}** — ${co.purpose}`, ts: nowIso() };
    state.boardMessages.unshift(msg);
    emit('board:post', { message: msg });
  }

  function hireAgent(payload = {}) {
    const co = state.companies[payload.companyId] || state.companies['main-hq'];
    const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
    const presetKey = HIRE_ROLE_PRESETS[payload.rolePreset] ? payload.rolePreset : 'specialist';
    const preset = HIRE_ROLE_PRESETS[presetKey];
    const existing = Object.values(state.agents).filter((a) => a.companyId === co.id).length;
    const coords = allocateDesk(plot, existing);
    const name = String(payload.name || 'Agent').trim().slice(0, 28);
    let id = slugify(name);
    while (state.agents[id]) id = `${id}-${Math.floor(Math.random() * 90 + 10)}`;
    const title = String(payload.title || preset.label).slice(0, 44);
    const brief = String(payload.brief || `Active ${preset.label.toLowerCase()} inside ${co.name}`).slice(0, 180);
    const llmModel = payload.llmModel || preset.defaultModel;
    const scr = defaultScreen(presetKey, title);
    const agent = {
      id, name, title, department: preset.department, rolePreset: presetKey, companyId: co.id,
      accent: preset.accent, model: preset.model, portrait: preset.portrait, ...coords,
      status: 'working', targetZone: 'desk', zoneSlot: existing % 6,
      currentActivity: brief, spokenStatus: `Hi! I just deployed to ${co.name} as ${title}. Focus: ${brief}.`,
      activeFile: scr.screenTitle, screenType: scr.screenType, screenTitle: scr.screenTitle, screenLines: scr.screenLines,
      llmModel, brief, usage: makeUsage(120, 45, 0, 1, 5, 0, llmModel),
      unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'spawn', text: `Deployed ${name} (${title}) to ${co.name}` }],
    };
    state.agents[id] = agent;
    state.directChats[id] = [{ id: uid(), sender: 'agent', text: `Hi! I'm **${name}** (${title}) at **${co.name}**. Ready to collaborate!`, deliveryStatus: 'instant', ts: nowIso() }];
    emit('agent:spawn', { agent });
  }

  function fireAgent(agentId, reason = 'Dismissed') {
    const a = state.agents[agentId];
    if (!a) return;
    state.archivedUsage.push({ agentId: a.id, name: a.name, companyName: state.companies[a.companyId]?.name || a.companyId, llmModel: a.llmModel, ...(a.usage || {}), reason, firedAt: nowIso() });
    delete state.agents[agentId];
    emit('agent:remove', { agentId });
    const msg = { id: uid(), from: 'pm', text: `Dismissed ${a.name} (${a.title}) — final usage archived (${a.usage?.totalTokens || 0} tok, $${Number(a.usage?.estimatedCostUsd || 0).toFixed(4)}).`, ts: nowIso() };
    state.boardMessages.unshift(msg);
    emit('board:post', { message: msg });
  }

  function handleChat(agentId, message, forceDirective) {
    const a = state.agents[agentId];
    if (!a) return;
    if (!state.directChats[agentId]) state.directChats[agentId] = [];
    const userMsg = { id: uid(), sender: 'user', text: message, deliveryStatus: forceDirective ? 'queued' : 'instant', ts: nowIso() };
    state.directChats[agentId].push(userMsg);
    emit('chat:message', { agentId, message: userMsg });

    const q = String(message || '').toLowerCase();
    let reply;
    const u = a.usage || {};
    if (/usage|token|cost|spend|price|bill/.test(q)) {
      reply = `Here's my live usage ledger on **${a.llmModel}**: **${u.totalTokens || 0} total tokens** (${u.inputTokens || 0} in / ${u.outputTokens || 0} out / ${u.cacheReadTokens || 0} cached), **${u.toolCalls || 0} tool calls**, **$${Number(u.estimatedCostUsd || 0).toFixed(4)}** estimated cost, and **${u.idleZeroTokenSeconds || 0}s** idling at zero tokens!`;
    } else if (/block|stuck|error|issue/.test(q)) {
      reply = `No blockers right now! Everything inside **${state.companies[a.companyId]?.name || a.companyId}** is green and running smoothly.`;
    } else if (/diff|screen|code|file/.test(q)) {
      reply = `I'm currently inspecting \`${a.screenTitle}\` — top line: \`${a.screenLines?.[0] || a.currentActivity}\`.`;
    } else {
      reply = `At **${state.companies[a.companyId]?.name || a.companyId}**, I'm currently **${a.status}** on: ${a.currentActivity}. ${forceDirective ? 'Queued your directive in this browser sandbox!' : ''}`;
    }
    addUsage(a, 180, 85, 0, 0);
    const agentMsg = { id: uid(), sender: 'agent', text: reply, deliveryStatus: 'instant', ts: nowIso() };
    state.directChats[agentId].push(agentMsg);
    emit('chat:message', { agentId, message: agentMsg });
    emit('usage:update', { agentId, usage: a.usage, totals: computeStats() });
  }

  function stepSprint() {
    const ids = Object.keys(state.agents);
    if (!ids.length) return;
    const phases = [
      { phase: 'Wave 1: War Room Kickoff & Planning', from: 'pm', to: 'kiki', text: '@kiki Sending brief across the plaza — can Atelier Sora refresh our Ghibli loft tokens?' },
      { phase: 'Wave 2: Cross-Building Collaboration', from: 'kiki', to: 'designer', text: '@designer Swatches & typography ready from Atelier Sora!' },
      { phase: 'Wave 3: Implementation & Live QA', from: 'frontend-dev', to: 'qa-verifier', text: '@qa-verifier New 16-bit cutaway props deployed — ready for checks!' },
      { phase: 'Wave 4: Green Verification & Tea Break', from: 'qa-verifier', to: 'pm', text: '@pm Campus green across all buildings! All checks pass.' },
    ];
    const p = phases[sprintStep++ % phases.length];
    state.project.phase = p.phase;
    const actorId = state.agents[p.from] ? p.from : ids[sprintStep % ids.length];
    const targetId = state.agents[p.to] ? p.to : ids[(sprintStep + 1) % ids.length];
    const a = state.agents[actorId];
    addUsage(a, 650, 220, 400, 1);
    const bmsg = { id: uid(), from: actorId, text: p.text, ts: nowIso() };
    state.boardMessages.unshift(bmsg);
    emit('agent:handoff', { from: actorId, to: targetId, text: p.text });
    emit('usage:update', { agentId: actorId, usage: a.usage, totals: computeStats() });
    emit('board:post', { message: bmsg });
  }

  function handleRpc(rpc, msg = {}) {
    switch (rpc) {
      case 'lighting':
        state.lighting = msg.lighting || 'day';
        emit('lighting:change', { lighting: state.lighting });
        break;
      case 'clear_unread':
        if (state.agents[msg.agentId]) { state.agents[msg.agentId].unreadCount = 0; persist(); }
        break;
      case 'create_company':
        createCompany(msg.payload || {});
        break;
      case 'hire_agent':
        hireAgent(msg.payload || {});
        break;
      case 'fire_agent':
        fireAgent(msg.agentId, msg.reason);
        break;
      case 'chat':
        handleChat(msg.agentId, msg.message, msg.forceDirective);
        break;
      case 'agent_action': {
        const a = state.agents[msg.agentId];
        if (!a) break;
        if (msg.action === 'handoff') {
          emit('agent:handoff', { from: a.id, to: msg.to || 'architect', text: `Walking over to sync with @${msg.to || 'architect'}!` });
        } else {
          a.targetZone = msg.action || 'desk';
          a.status = msg.action === 'war_room' ? 'war_room' : msg.action === 'lounge' ? 'waiting' : 'working';
          emit('agent:update', { agent: a });
        }
        break;
      }
      case 'demo':
        if (msg.action === 'start') {
          if (!sprintTimer) { stepSprint(); sprintTimer = setInterval(stepSprint, msg.intervalMs || 6500); }
        } else {
          if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; }
        }
        break;
      default:
        break;
    }
  }

  return { getSnapshot, getUsageReport, handleRpc };
}
