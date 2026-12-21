// Canonical Campus building plots, company templates, role presets, and model pricing.

export const MODEL_PRICING = {
  'Gemini 4 Neon': { input: 2.5, output: 10.0, cacheRead: 0.35 },
  'Gemini 4 Carbon': { input: 1.75, output: 7.0, cacheRead: 0.25 },
  'Gemini 4 Hydrogen': { input: 0.3, output: 1.2, cacheRead: 0.05 },
  'Gemini 4 Helium': { input: 0.15, output: 0.6, cacheRead: 0.03 },
};

export function estimateCostUsd(modelName, usage = {}) {
  const tier = MODEL_PRICING[modelName] || MODEL_PRICING['Gemini 4 Hydrogen'];
  const inCost = ((usage.inputTokens || 0) / 1_000_000) * tier.input;
  const outCost = ((usage.outputTokens || 0) / 1_000_000) * tier.output;
  const cacheCost = ((usage.cacheReadTokens || 0) / 1_000_000) * tier.cacheRead;
  return Number((inCost + outCost + cacheCost).toFixed(5));
}

// 4 Architectural plots arranged along a sunlit cobblestone city-block plaza.
// Boulevard runs along z = 7.0..10.5 with wooden crosswalk bridges linking north & south plots!
export const BUILDING_SLOTS = [
  { index: 0, originX: -12.5, originZ: -1.5, width: 20, depth: 15, doorSide: 'south' },
  { index: 1, originX: 12.5, originZ: -1.5, width: 18, depth: 15, doorSide: 'south' },
  { index: 2, originX: -12.5, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 3, originX: 12.5, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
];

// Local desk slot coordinates relative to a building's (originX, originZ)
export const BUILDING_LOCAL_DESKS = [
  { x: -5.5, z: -1.4, rotY: Math.PI },
  { x: -1.9, z: -1.4, rotY: Math.PI },
  { x: 1.9, z: -1.4, rotY: Math.PI },
  { x: 5.5, z: -1.4, rotY: Math.PI },
  { x: -5.5, z: 2.3, rotY: Math.PI },
  { x: -1.9, z: 2.3, rotY: Math.PI },
  { x: 1.9, z: 2.3, rotY: Math.PI },
  { x: 5.5, z: 2.3, rotY: Math.PI },
  { x: -5.5, z: 4.8, rotY: Math.PI },
  { x: -1.9, z: 4.8, rotY: Math.PI },
  { x: 1.9, z: 4.8, rotY: Math.PI },
  { x: 5.5, z: 4.8, rotY: Math.PI },
];

export const HQ_WAR_ROOM_LOCAL = [
  { x: -7.0, z: -4.8, rotY: 0.3 },
  { x: -5.2, z: -4.8, rotY: 0 },
  { x: -3.4, z: -4.8, rotY: -0.3 },
  { x: -7.0, z: -2.8, rotY: 2.8 },
  { x: -5.2, z: -2.8, rotY: Math.PI },
  { x: -3.4, z: -2.8, rotY: -2.8 },
];

export const HQ_LOUNGE_LOCAL = [
  { x: -7.2, z: 4.1, rotY: 0.5 },
  { x: -5.4, z: 4.9, rotY: -0.3 },
  { x: -4.0, z: 3.7, rotY: 1.1 },
  { x: -6.5, z: 5.4, rotY: -2.3 },
  { x: -8.0, z: 5.1, rotY: 0.9 },
  { x: -3.3, z: 5.3, rotY: -1.4 },
];

export function worldSlotCoords(plot, local) {
  return { x: plot.originX + local.x, z: plot.originZ + local.z, rotY: local.rotY ?? Math.PI };
}

export function buildingZoneTargets(plot) {
  return {
    war_room: HQ_WAR_ROOM_LOCAL.map((pt) => worldSlotCoords(plot, pt)),
    lounge: HQ_LOUNGE_LOCAL.map((pt) => worldSlotCoords(plot, pt)),
  };
}

export const COMPANY_TEMPLATES = {
  product_hq: {
    id: 'product_hq',
    label: 'Product Engineering HQ',
    archStyle: 'loft_hq',
    referenceArt: '/assets/reference/01_company_office_cutaway.jpg',
    defaultPurpose: 'Core product engineering & /company swarm orchestration',
    palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' },
    starterTeam: [],
  },
  ui_ux_agency: {
    id: 'ui_ux_agency',
    label: 'Third-Party UI/UX Bakery & Cafe',
    archStyle: 'bakery_cafe',
    referenceArt: '/assets/reference/02_seaside_bakery_cafe.jpg',
    defaultPurpose: 'External design systems, brand identity & interactive prototypes',
    palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#754d37', accent: '#835b3f', floor: 'terracotta' },
    starterTeam: [
      { name: 'Kiki', title: 'Agency Creative Director', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Neon', activity: 'Directing brand palette & art direction' },
      { name: 'Haku', title: 'Design Systems Specialist', rolePreset: 'specialist', department: 'Studio', llmModel: 'Gemini 4 Neon', activity: 'Packaging reusable component tokens' },
      { name: 'Chihiro', title: 'UI Motion Prototyper', rolePreset: 'designer', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Choreographing micro-interaction transitions' },
    ],
  },
  security_firm: {
    id: 'security_firm',
    label: 'Security Observatory & QA Firm',
    archStyle: 'observatory',
    referenceArt: '/assets/reference/05_hilltop_library_observatory_twilight.jpg',
    defaultPurpose: 'Independent security reviews, threat modeling & compliance audits',
    palette: { wall: '#d1c9ab', roof: '#4e4332', trim: '#44352b', accent: '#7eb7c9', floor: 'tile' },
    starterTeam: [
      { name: 'Ashitaka', title: 'Security Auditor', rolePreset: 'qa-verifier', department: 'Verification', llmModel: 'Gemini 4 Carbon', activity: 'Auditing auth flows & input validation' },
      { name: 'San', title: 'Penetration Tester', rolePreset: 'specialist', department: 'Verification', llmModel: 'Gemini 4 Neon', activity: 'Scanning endpoints for edge-case exposures' },
    ],
  },
  marketing_studio: {
    id: 'marketing_studio',
    label: 'Growth Cottage Studio',
    archStyle: 'studio_cottage',
    referenceArt: '/assets/reference/08_studio_cottage_exterior.jpg',
    defaultPurpose: 'Campaign storytelling, launch copy & conversion experiments',
    palette: { wall: '#f6f0df', roof: '#875a3d', trim: '#563e30', accent: '#835b3f', floor: 'cedar' },
    starterTeam: [
      { name: 'Sophie', title: 'Growth Strategist', rolePreset: 'pm', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Drafting launch positioning & landing hook' },
      { name: 'Howl', title: 'Brand Copywriter', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Writing release story & onboarding copy' },
    ],
  },
  ai_research_lab: {
    id: 'ai_research_lab',
    label: 'AI Greenhouse & Research Lab',
    archStyle: 'greenhouse',
    referenceArt: '/assets/reference/03_treetop_greenhouse.jpg',
    defaultPurpose: 'Prompt evaluations, benchmarks & experimental agent workflows',
    palette: { wall: '#d4d7c0', roof: '#596946', trim: '#4e4332', accent: '#7c9e82', floor: 'cedar' },
    starterTeam: [
      { name: 'Pazu', title: 'Eval Scientist', rolePreset: 'architect', department: 'Leadership', llmModel: 'Gemini 4 Carbon', activity: 'Benchmarking agent accuracy & latency' },
      { name: 'Sheeta', title: 'Research Engineer', rolePreset: 'specialist', department: 'Engineering', llmModel: 'Gemini 4 Neon', activity: 'Curating golden evaluation datasets' },
    ],
  },
  devops_ops: {
    id: 'devops_ops',
    label: 'Mountain Rail DevOps Station',
    archStyle: 'train_station',
    referenceArt: '/assets/reference/04_mountain_train_station_sunset.jpg',
    defaultPurpose: 'Deployments, observability, CI/CD pipelines & uptime SLA',
    palette: { wall: '#d1c9ab', roof: '#563e30', trim: '#44352b', accent: '#596946', floor: 'cedar' },
    starterTeam: [
      { name: 'Marco', title: 'SRE Lead', rolePreset: 'backend-dev', department: 'Engineering', llmModel: 'Gemini 4 Carbon', activity: 'Checking Cloud Run container readiness' },
      { name: 'Fio', title: 'Release Engineer', rolePreset: 'worker', department: 'Engineering', llmModel: 'Gemini 4 Hydrogen', activity: 'Automating build & smoke checks' },
    ],
  },
  custom: {
    id: 'custom',
    label: 'Custom Cottage Company',
    archStyle: 'studio_cottage',
    referenceArt: '/assets/reference/08_studio_cottage_exterior.jpg',
    defaultPurpose: 'Custom specialized department or third-party partner studio',
    palette: { wall: '#f6f0df', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' },
    starterTeam: [
      { name: 'Mei', title: 'Partner Lead', rolePreset: 'agency-creative', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Setting up custom partner workflow' },
    ],
  },
};

export const HIRE_ROLE_PRESETS = {
  pm: { label: 'Product Manager', department: 'Leadership', model: '/assets/models/pm.glb', portrait: '/assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  po: { label: 'Product Owner', department: 'Leadership', model: '/assets/models/po.glb', portrait: '/assets/portraits/po.png', accent: '#448660', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  architect: { label: 'Tech Lead / Architect', department: 'Leadership', model: '/assets/models/architect.glb', portrait: '/assets/portraits/architect.png', accent: '#48b2c4', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  designer: { label: 'UI/UX Designer', department: 'Studio', model: '/assets/models/designer.glb', portrait: '/assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'frontend-dev': { label: 'Frontend Developer', department: 'Engineering', model: '/assets/models/frontend-dev.glb', portrait: '/assets/portraits/frontend-dev.png', accent: '#3a8a8e', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'backend-dev': { label: 'Backend Developer', department: 'Engineering', model: '/assets/models/backend-dev.glb', portrait: '/assets/portraits/backend-dev.png', accent: '#4a688e', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  worker: { label: 'General Worker', department: 'Engineering', model: '/assets/models/worker.glb', portrait: '/assets/portraits/worker.png', accent: '#888e4a', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
  'qa-verifier': { label: 'QA Verifier', department: 'Verification', model: '/assets/models/qa-verifier.glb', portrait: '/assets/portraits/qa-verifier.png', accent: '#3ea86c', screenType: 'qa', defaultModel: 'Gemini 4 Neon' },
  'overflow-dev': { label: 'Swarm Developer', department: 'Engineering', model: '/assets/models/overflow-dev.glb', portrait: '/assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'code', defaultModel: 'Gemini 4 Hydrogen' },
  'agency-creative': { label: 'Agency Creative', department: 'Studio', model: '/assets/models/agency-creative.glb', portrait: '/assets/portraits/agency-creative.png', accent: '#6c926c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  specialist: { label: 'Custom Specialist', department: 'Engineering', model: '/assets/models/specialist.glb', portrait: '/assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'code', defaultModel: 'Gemini 4 Helium' },
};

// Core 8 agents inside Main Product HQ (Plot 0)
const HQ_PLOT = BUILDING_SLOTS[0];
export const CORE_ROLES = [
  { id: 'pm', name: 'Elena', title: 'Product Manager', department: 'Leadership', rolePreset: 'pm', companyId: 'main-hq', deskLocal: { x: -7.0, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'warm, strategic, outcome-focused', defaultActivity: 'Refining launch roadmap & cross-company briefs' },
  { id: 'po', name: 'Maya', title: 'Product Owner', department: 'Leadership', rolePreset: 'po', companyId: 'main-hq', deskLocal: { x: -3.5, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'organized, agile-minded, checklist-driven', defaultActivity: 'Grooming Sprint stories & partner handoffs' },
  { id: 'architect', name: 'Marcus', title: 'Tech Lead / Architect', department: 'Leadership', rolePreset: 'architect', companyId: 'main-hq', deskLocal: { x: 0.5, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', voiceTone: 'calm, analytical, systems-first', defaultActivity: 'Reviewing module contracts & multi-building state' },
  { id: 'designer', name: 'Sora', title: 'UI/UX Designer', department: 'Studio', rolePreset: 'designer', companyId: 'main-hq', deskLocal: { x: 0.5, z: -4.2, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'artistic, warm, craft-obsessed', defaultActivity: 'Coordinating Ghibli palette tokens with Atelier Sora' },
  { id: 'frontend-dev', name: 'Leo', title: 'Frontend Developer', department: 'Engineering', rolePreset: 'frontend-dev', companyId: 'main-hq', deskLocal: { x: 4.1, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', voiceTone: 'energetic, pragmatic, detail-sharp', defaultActivity: 'Building Ghibli cel-shaded city-block campus' },
  { id: 'backend-dev', name: 'Devon', title: 'Backend Developer', department: 'Engineering', rolePreset: 'backend-dev', companyId: 'main-hq', deskLocal: { x: 4.1, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', voiceTone: 'steady, direct, reliability-focused', defaultActivity: 'Wiring Hire/Fire, Buildings & Usage Ledger APIs' },
  { id: 'worker', name: 'Sam', title: 'General Worker', department: 'Engineering', rolePreset: 'worker', companyId: 'main-hq', deskLocal: { x: 0.5, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', voiceTone: 'resourceful, hands-on, fast', defaultActivity: 'Running Ubuntu Blender 4.0 cel-shaded rig exports' },
  { id: 'qa-verifier', name: 'Nora', title: 'QA Verifier', department: 'Verification', rolePreset: 'qa-verifier', companyId: 'main-hq', deskLocal: { x: 7.4, z: -3.4, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'rigorous, fair, evidence-driven', defaultActivity: 'Auditing campus tests, usage totals & WebGL health' },
].map((r) => {
  const preset = HIRE_ROLE_PRESETS[r.rolePreset];
  const desk = worldSlotCoords(HQ_PLOT, r.deskLocal);
  return {
    ...r,
    accent: preset.accent,
    model: preset.model,
    portrait: preset.portrait,
    screenType: preset.screenType,
    desk,
    chair: { x: desk.x, z: desk.z + 0.72, rotY: Math.PI },
    standoff: { x: desk.x, z: desk.z + 1.4 },
  };
});

export const CORE_ROLE_MAP = new Map(CORE_ROLES.map((r) => [r.id, r]));

export function normalizeRoleId(raw = '') {
  const s = String(raw).trim().toLowerCase().replace(/^@/, '');
  if (!s) return 'worker';
  if (CORE_ROLE_MAP.has(s)) return s;
  if (/(product.?manager|\bpm\b)/.test(s)) return 'pm';
  if (/(product.?owner|\bpo\b)/.test(s)) return 'po';
  if (/(architect|tech.?lead)/.test(s)) return 'architect';
  if (/(design|ui.?ux|\bux\b)/.test(s)) return 'designer';
  if (/(front.?end|\bfe\b)/.test(s)) return 'frontend-dev';
  if (/(back.?end|\bbe\b)/.test(s)) return 'backend-dev';
  if (/(qa|verif|test|audit)/.test(s)) return 'qa-verifier';
  return s.replace(/[^a-z0-9_-]/g, '-').slice(0, 24) || 'specialist';
}

export function allocateDeskCoords(plot, deskIndex) {
  const local = BUILDING_LOCAL_DESKS[deskIndex % BUILDING_LOCAL_DESKS.length];
  const desk = worldSlotCoords(plot, local);
  return {
    desk,
    chair: { x: desk.x, z: desk.z + 0.72, rotY: Math.PI },
    standoff: { x: desk.x, z: desk.z + 1.4 },
    deskSlot: deskIndex % BUILDING_LOCAL_DESKS.length,
  };
}

export const ZONE_TARGETS = buildingZoneTargets(HQ_PLOT);
