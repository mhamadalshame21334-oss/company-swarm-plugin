// Canonical 6-plot Campus building slots, 4 default department templates, role presets, and model pricing.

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

// 6 Architectural plots arranged in a 3x2 sunlit cobblestone plaza.
// Boulevard runs along z = 8.2 with two vertical cobblestone avenues at x = -11.5 and x = 11.5.
export const BUILDING_SLOTS = [
  { index: 0, originX: -23, originZ: -1.5, width: 19, depth: 14, doorSide: 'south' },
  { index: 1, originX: 0, originZ: -1.5, width: 18, depth: 14, doorSide: 'south' },
  { index: 2, originX: 23, originZ: -1.5, width: 18, depth: 14, doorSide: 'south' },
  { index: 3, originX: -23, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 4, originX: 0, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 5, originX: 23, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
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
  { x: -7.0, z: -4.6, rotY: 0.3 },
  { x: -5.2, z: -4.6, rotY: 0 },
  { x: -3.4, z: -4.6, rotY: -0.3 },
  { x: -7.0, z: -2.7, rotY: 2.8 },
  { x: -5.2, z: -2.7, rotY: Math.PI },
  { x: -3.4, z: -2.7, rotY: -2.8 },
];

export const HQ_LOUNGE_LOCAL = [
  { x: -7.0, z: 3.9, rotY: 0.5 },
  { x: -5.2, z: 4.7, rotY: -0.3 },
  { x: -3.8, z: 3.6, rotY: 1.1 },
  { x: -6.3, z: 5.1, rotY: -2.3 },
  { x: -7.6, z: 4.8, rotY: 0.9 },
  { x: -3.1, z: 5.0, rotY: -1.4 },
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
    label: 'Software Development HQ',
    archStyle: 'loft_hq',
    referenceArt: '/assets/reference/01_company_office_cutaway.jpg',
    defaultPurpose: 'Shared PM & PO coordination, architecture, full-stack engineering & QA',
    palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' },
    starterTeam: [],
  },
  ui_ux_agency: {
    id: 'ui_ux_agency',
    label: 'UI/UX Design Studio',
    archStyle: 'bakery_cafe',
    referenceArt: '/assets/reference/02_seaside_bakery_cafe.jpg',
    defaultPurpose: 'Design systems, brand identity, wireframes & interactive prototypes',
    palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#754d37', accent: '#835b3f', floor: 'terracotta' },
    starterTeam: [
      { id: 'designer', name: 'Sora', title: 'UI/UX Lead', rolePreset: 'designer', department: 'UI/UX', llmModel: 'Gemini 4 Neon', activity: 'Defining design system tokens & layouts' },
      { id: 'kiki', name: 'Kiki', title: 'Brand & Visual Designer', rolePreset: 'agency-creative', department: 'UI/UX', llmModel: 'Gemini 4 Neon', activity: 'Directing brand palette & art direction' },
      { id: 'chihiro', name: 'Chihiro', title: 'Motion & Prototype Designer', rolePreset: 'specialist', department: 'UI/UX', llmModel: 'Gemini 4 Hydrogen', activity: 'Choreographing micro-interaction transitions' },
    ],
  },
  game_dev_studio: {
    id: 'game_dev_studio',
    label: 'Game Development Studio',
    archStyle: 'greenhouse',
    referenceArt: '/assets/reference/03_treetop_greenhouse.jpg',
    defaultPurpose: 'Game mechanics, playable gameplay programming & 3D level art',
    palette: { wall: '#d4d7c0', roof: '#596946', trim: '#4e4332', accent: '#7c9e82', floor: 'cedar' },
    starterTeam: [
      { id: 'game-designer', name: 'Haku', title: 'Game Designer', rolePreset: 'game-designer', department: 'Game Dev', llmModel: 'Gemini 4 Neon', activity: 'Balancing core loop, pacing & progression' },
      { id: 'gameplay-dev', name: 'Pazu', title: 'Gameplay Programmer', rolePreset: 'gameplay-dev', department: 'Game Dev', llmModel: 'Gemini 4 Carbon', activity: 'Coding player physics, controls & state machine' },
      { id: 'game-artist', name: 'Mei', title: '3D & Level Artist', rolePreset: 'game-artist', department: 'Game Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Sculpting stylized props, shaders & levels' },
    ],
  },
  video_dev_studio: {
    id: 'video_dev_studio',
    label: 'Video Development Studio',
    archStyle: 'train_station',
    referenceArt: '/assets/reference/04_mountain_train_station_sunset.jpg',
    defaultPurpose: 'Storyboarding, motion/VFX editing, trailers & audio post-production',
    palette: { wall: '#d1c9ab', roof: '#563e30', trim: '#44352b', accent: '#d48224', floor: 'cedar' },
    starterTeam: [
      { id: 'video-director', name: 'Howl', title: 'Video Director & Scriptwriter', rolePreset: 'video-director', department: 'Video Dev', llmModel: 'Gemini 4 Neon', activity: 'Drafting shot list, script & trailer pacing' },
      { id: 'vfx-editor', name: 'Sophie', title: 'Motion & VFX Editor', rolePreset: 'vfx-editor', department: 'Video Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Cutting timeline sequences, titles & color grade' },
      { id: 'sound-producer', name: 'Fio', title: 'Sound & Post Producer', rolePreset: 'sound-producer', department: 'Video Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Mixing voiceover, foley SFX & music stems' },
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
      { name: 'Lin', title: 'Growth Strategist', rolePreset: 'pm', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Drafting launch positioning & landing hook' },
      { name: 'Nausicaa', title: 'Brand Copywriter', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Writing release story & onboarding copy' },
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
      { name: 'Yubaba', title: 'Eval Scientist', rolePreset: 'architect', department: 'Leadership', llmModel: 'Gemini 4 Carbon', activity: 'Benchmarking agent accuracy & latency' },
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
      { name: 'Marco', title: 'SRE Lead', rolePreset: 'backend-dev', department: 'Engineering', llmModel: 'Gemini 4 Carbon', activity: 'Checking Cloud & container readiness' },
      { name: 'Curtis', title: 'Release Engineer', rolePreset: 'worker', department: 'Engineering', llmModel: 'Gemini 4 Hydrogen', activity: 'Automating build & smoke checks' },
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
      { name: 'Arrietty', title: 'Partner Lead', rolePreset: 'agency-creative', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Setting up custom partner workflow' },
    ],
  },
};

export const HIRE_ROLE_PRESETS = {
  pm: { label: 'Product Manager', department: 'Leadership', model: '/assets/models/pm.glb', portrait: '/assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  po: { label: 'Product Owner', department: 'Leadership', model: '/assets/models/po.glb', portrait: '/assets/portraits/po.png', accent: '#448660', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  architect: { label: 'Tech Lead / Architect', department: 'Leadership', model: '/assets/models/architect.glb', portrait: '/assets/portraits/architect.png', accent: '#48b2c4', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  designer: { label: 'UI/UX Designer', department: 'UI/UX', model: '/assets/models/designer.glb', portrait: '/assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'frontend-dev': { label: 'Frontend Developer', department: 'Software Dev', model: '/assets/models/frontend-dev.glb', portrait: '/assets/portraits/frontend-dev.png', accent: '#3a8a8e', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'backend-dev': { label: 'Backend Developer', department: 'Software Dev', model: '/assets/models/backend-dev.glb', portrait: '/assets/portraits/backend-dev.png', accent: '#4a688e', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  worker: { label: 'General Worker', department: 'Software Dev', model: '/assets/models/worker.glb', portrait: '/assets/portraits/worker.png', accent: '#888e4a', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
  'qa-verifier': { label: 'QA Verifier', department: 'Verification', model: '/assets/models/qa-verifier.glb', portrait: '/assets/portraits/qa-verifier.png', accent: '#3ea86c', screenType: 'qa', defaultModel: 'Gemini 4 Neon' },
  'overflow-dev': { label: 'Swarm Developer', department: 'Software Dev', model: '/assets/models/overflow-dev.glb', portrait: '/assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'code', defaultModel: 'Gemini 4 Hydrogen' },
  'agency-creative': { label: 'Brand & Visual Designer', department: 'UI/UX', model: '/assets/models/agency-creative.glb', portrait: '/assets/portraits/agency-creative.png', accent: '#6c926c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  specialist: { label: 'Custom Specialist', department: 'Studio', model: '/assets/models/specialist.glb', portrait: '/assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'code', defaultModel: 'Gemini 4 Helium' },
  'game-designer': { label: 'Game Designer', department: 'Game Dev', model: '/assets/models/overflow-dev.glb', portrait: '/assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'gameplay-dev': { label: 'Gameplay Programmer', department: 'Game Dev', model: '/assets/models/worker.glb', portrait: '/assets/portraits/worker.png', accent: '#596946', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  'game-artist': { label: '3D & Level Artist', department: 'Game Dev', model: '/assets/models/designer.glb', portrait: '/assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Hydrogen' },
  'video-director': { label: 'Video Director & Scriptwriter', department: 'Video Dev', model: '/assets/models/pm.glb', portrait: '/assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  'vfx-editor': { label: 'Motion & VFX Editor', department: 'Video Dev', model: '/assets/models/specialist.glb', portrait: '/assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'sound-producer': { label: 'Sound & Post Producer', department: 'Video Dev', model: '/assets/models/po.glb', portrait: '/assets/portraits/po.png', accent: '#448660', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
};

// Core 6 agents inside Software Development HQ (Plot 0), including shared PM & PO
const HQ_PLOT = BUILDING_SLOTS[0];
export const CORE_ROLES = [
  { id: 'pm', name: 'Elena', title: 'Product Manager', department: 'Leadership', rolePreset: 'pm', companyId: 'main-hq', deskLocal: { x: -6.2, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'warm, strategic, outcome-focused', defaultActivity: 'Coordinating shared roadmap across all 4 departments' },
  { id: 'po', name: 'Maya', title: 'Product Owner', department: 'Leadership', rolePreset: 'po', companyId: 'main-hq', deskLocal: { x: -2.8, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'organized, agile-minded, checklist-driven', defaultActivity: 'Grooming Sprint stories across Software, UI/UX, Game & Video' },
  { id: 'architect', name: 'Marcus', title: 'Tech Lead / Architect', department: 'Leadership', rolePreset: 'architect', companyId: 'main-hq', deskLocal: { x: 0.8, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', voiceTone: 'calm, analytical, systems-first', defaultActivity: 'Designing 12-tool MCP & cross-platform adapter architecture' },
  { id: 'frontend-dev', name: 'Leo', title: 'Frontend Developer', department: 'Software Dev', rolePreset: 'frontend-dev', companyId: 'main-hq', deskLocal: { x: 4.4, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', voiceTone: 'energetic, pragmatic, detail-sharp', defaultActivity: 'Building 6-plot Ghibli campus, Smart Staffer & Team Manager' },
  { id: 'backend-dev', name: 'Devon', title: 'Backend Developer', department: 'Software Dev', rolePreset: 'backend-dev', companyId: 'main-hq', deskLocal: { x: 4.4, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', voiceTone: 'steady, direct, reliability-focused', defaultActivity: 'Shipping Streamable HTTP + SSE Remote MCP with Bearer auth' },
  { id: 'qa-verifier', name: 'Nora', title: 'QA Verifier', department: 'Verification', rolePreset: 'qa-verifier', companyId: 'main-hq', deskLocal: { x: 6.8, z: -2.8, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', voiceTone: 'rigorous, fair, evidence-driven', defaultActivity: 'Auditing all 4 departments, Remote MCP & .zip release bundles' },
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
  if (HIRE_ROLE_PRESETS[s]) return s;
  if (/(product.?manager|\bpm\b)/.test(s)) return 'pm';
  if (/(product.?owner|\bpo\b)/.test(s)) return 'po';
  if (/(architect|tech.?lead)/.test(s)) return 'architect';
  if (/(game.?design)/.test(s)) return 'game-designer';
  if (/(gameplay|game.?dev|unity|godot|unreal)/.test(s)) return 'gameplay-dev';
  if (/(level.?art|3d.?art|game.?art)/.test(s)) return 'game-artist';
  if (/(video.?dir|script)/.test(s)) return 'video-director';
  if (/(vfx|motion.?edit|video.?edit)/.test(s)) return 'vfx-editor';
  if (/(sound|audio|post.?prod)/.test(s)) return 'sound-producer';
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
