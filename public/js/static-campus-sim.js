// Zero-backend browser sandbox simulator v4 for GitHub Pages / static hosting.
// Mirrors 6-plot 4-default-department campus (15 agents), Smart Staffer, Move, Bulk Fire, and Archived Usage.
import { recommendStaffing } from './staffing-advisor.js';

const STORAGE_KEY = 'company_campus_static_v5';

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
  { index: 0, originX: -23, originZ: -1.5, width: 19, depth: 14, doorSide: 'south' },
  { index: 1, originX: 0, originZ: -1.5, width: 18, depth: 14, doorSide: 'south' },
  { index: 2, originX: 23, originZ: -1.5, width: 18, depth: 14, doorSide: 'south' },
  { index: 3, originX: -23, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 4, originX: 0, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
  { index: 5, originX: 23, originZ: 17.5, width: 18, depth: 14, doorSide: 'north' },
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
  { x: -7.0, z: -4.6, rotY: 0.3 }, { x: -5.2, z: -4.6, rotY: 0 }, { x: -3.4, z: -4.6, rotY: -0.3 },
  { x: -7.0, z: -2.7, rotY: 2.8 }, { x: -5.2, z: -2.7, rotY: Math.PI }, { x: -3.4, z: -2.7, rotY: -2.8 },
];

const HQ_LOUNGE_LOCAL = [
  { x: -7.0, z: 3.9, rotY: 0.5 }, { x: -5.2, z: 4.7, rotY: -0.3 }, { x: -3.8, z: 3.6, rotY: 1.1 },
  { x: -6.3, z: 5.1, rotY: -2.3 }, { x: -7.6, z: 4.8, rotY: 0.9 }, { x: -3.1, z: 5.0, rotY: -1.4 },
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
  product_hq: { id: 'product_hq', label: 'Software Development HQ', archStyle: 'loft_hq', referenceArt: './assets/reference/01_company_office_cutaway.jpg', defaultPurpose: 'Shared PM & PO coordination, architecture, full-stack engineering & QA', palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' }, starterTeam: [] },
  ui_ux_agency: {
    id: 'ui_ux_agency', label: 'UI/UX Design Studio', archStyle: 'bakery_cafe', referenceArt: './assets/reference/02_seaside_bakery_cafe.jpg', defaultPurpose: 'Design systems, brand identity, wireframes & interactive prototypes', palette: { wall: '#d1c9ab', roof: '#875a3d', trim: '#754d37', accent: '#835b3f', floor: 'terracotta' },
    starterTeam: [
      { id: 'designer', name: 'Sora', title: 'UI/UX Lead', rolePreset: 'designer', department: 'UI/UX', llmModel: 'Gemini 4 Neon', activity: 'Defining design system tokens & layouts' },
      { id: 'kiki', name: 'Kiki', title: 'Brand & Visual Designer', rolePreset: 'agency-creative', department: 'UI/UX', llmModel: 'Gemini 4 Neon', activity: 'Directing brand palette & art direction' },
      { id: 'chihiro', name: 'Chihiro', title: 'Motion & Prototype Designer', rolePreset: 'specialist', department: 'UI/UX', llmModel: 'Gemini 4 Hydrogen', activity: 'Choreographing micro-interaction transitions' },
    ],
  },
  game_dev_studio: {
    id: 'game_dev_studio', label: 'Game Development Studio', archStyle: 'greenhouse', referenceArt: './assets/reference/03_treetop_greenhouse.jpg', defaultPurpose: 'Game mechanics, playable gameplay programming & 3D level art', palette: { wall: '#d4d7c0', roof: '#596946', trim: '#4e4332', accent: '#7c9e82', floor: 'cedar' },
    starterTeam: [
      { id: 'game-designer', name: 'Haku', title: 'Game Designer', rolePreset: 'game-designer', department: 'Game Dev', llmModel: 'Gemini 4 Neon', activity: 'Balancing core loop, pacing & progression' },
      { id: 'gameplay-dev', name: 'Pazu', title: 'Gameplay Programmer', rolePreset: 'gameplay-dev', department: 'Game Dev', llmModel: 'Gemini 4 Carbon', activity: 'Coding player physics, controls & state machine' },
      { id: 'game-artist', name: 'Mei', title: '3D & Level Artist', rolePreset: 'game-artist', department: 'Game Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Sculpting stylized props, shaders & levels' },
    ],
  },
  video_dev_studio: {
    id: 'video_dev_studio', label: 'Video Development Studio', archStyle: 'train_station', referenceArt: './assets/reference/04_mountain_train_station_sunset.jpg', defaultPurpose: 'Storyboarding, motion/VFX editing, trailers & audio post-production', palette: { wall: '#d1c9ab', roof: '#563e30', trim: '#44352b', accent: '#d48224', floor: 'cedar' },
    starterTeam: [
      { id: 'video-director', name: 'Howl', title: 'Video Director & Scriptwriter', rolePreset: 'video-director', department: 'Video Dev', llmModel: 'Gemini 4 Neon', activity: 'Drafting shot list, script & trailer pacing' },
      { id: 'vfx-editor', name: 'Sophie', title: 'Motion & VFX Editor', rolePreset: 'vfx-editor', department: 'Video Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Cutting timeline sequences, titles & color grade' },
      { id: 'sound-producer', name: 'Fio', title: 'Sound & Post Producer', rolePreset: 'sound-producer', department: 'Video Dev', llmModel: 'Gemini 4 Hydrogen', activity: 'Mixing voiceover, foley SFX & music stems' },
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
      { name: 'Lin', title: 'Growth Strategist', rolePreset: 'pm', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Drafting launch positioning & landing hook' },
      { name: 'Nausicaa', title: 'Brand Copywriter', rolePreset: 'agency-creative', department: 'Studio', llmModel: 'Gemini 4 Hydrogen', activity: 'Writing release story & onboarding copy' },
    ],
  },
  ai_research_lab: {
    id: 'ai_research_lab', label: 'AI Greenhouse & Research Lab', archStyle: 'greenhouse', referenceArt: './assets/reference/03_treetop_greenhouse.jpg', defaultPurpose: 'Prompt evaluations, benchmarks & experimental agent workflows', palette: { wall: '#d4d7c0', roof: '#596946', trim: '#4e4332', accent: '#7c9e82', floor: 'cedar' },
    starterTeam: [
      { name: 'Yubaba', title: 'Eval Scientist', rolePreset: 'architect', department: 'Leadership', llmModel: 'Gemini 4 Carbon', activity: 'Benchmarking agent accuracy & latency' },
      { name: 'Sheeta', title: 'Research Engineer', rolePreset: 'specialist', department: 'Engineering', llmModel: 'Gemini 4 Neon', activity: 'Curating golden evaluation datasets' },
    ],
  },
  devops_ops: {
    id: 'devops_ops', label: 'Mountain Rail DevOps Station', archStyle: 'train_station', referenceArt: './assets/reference/04_mountain_train_station_sunset.jpg', defaultPurpose: 'Deployments, observability, CI/CD pipelines & uptime SLA', palette: { wall: '#d1c9ab', roof: '#563e30', trim: '#44352b', accent: '#596946', floor: 'cedar' },
    starterTeam: [
      { name: 'Marco', title: 'SRE Lead', rolePreset: 'backend-dev', department: 'Engineering', llmModel: 'Gemini 4 Carbon', activity: 'Checking static & container readiness' },
      { name: 'Curtis', title: 'Release Engineer', rolePreset: 'worker', department: 'Engineering', llmModel: 'Gemini 4 Hydrogen', activity: 'Automating build & smoke checks' },
    ],
  },
  custom: {
    id: 'custom', label: 'Custom Cottage Company', archStyle: 'studio_cottage', referenceArt: './assets/reference/08_studio_cottage_exterior.jpg', defaultPurpose: 'Custom specialized department or third-party partner studio', palette: { wall: '#f6f0df', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' },
    starterTeam: [{ name: 'Arrietty', title: 'Partner Lead', rolePreset: 'agency-creative', department: 'Leadership', llmModel: 'Gemini 4 Neon', activity: 'Setting up custom partner workflow' }],
  },
};

const HIRE_ROLE_PRESETS = {
  pm: { label: 'Product Manager', department: 'Leadership', model: './assets/models/pm.glb', portrait: './assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  po: { label: 'Product Owner', department: 'Leadership', model: './assets/models/po.glb', portrait: './assets/portraits/po.png', accent: '#448660', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  architect: { label: 'Tech Lead / Architect', department: 'Leadership', model: './assets/models/architect.glb', portrait: './assets/portraits/architect.png', accent: '#48b2c4', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  designer: { label: 'UI/UX Designer', department: 'UI/UX', model: './assets/models/designer.glb', portrait: './assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'frontend-dev': { label: 'Frontend Developer', department: 'Software Dev', model: './assets/models/frontend-dev.glb', portrait: './assets/portraits/frontend-dev.png', accent: '#3a8a8e', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'backend-dev': { label: 'Backend Developer', department: 'Software Dev', model: './assets/models/backend-dev.glb', portrait: './assets/portraits/backend-dev.png', accent: '#4a688e', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  worker: { label: 'General Worker', department: 'Software Dev', model: './assets/models/worker.glb', portrait: './assets/portraits/worker.png', accent: '#888e4a', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
  'qa-verifier': { label: 'QA Verifier', department: 'Verification', model: './assets/models/qa-verifier.glb', portrait: './assets/portraits/qa-verifier.png', accent: '#3ea86c', screenType: 'qa', defaultModel: 'Gemini 4 Neon' },
  'overflow-dev': { label: 'Swarm Developer', department: 'Software Dev', model: './assets/models/overflow-dev.glb', portrait: './assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'code', defaultModel: 'Gemini 4 Hydrogen' },
  'agency-creative': { label: 'Brand & Visual Designer', department: 'UI/UX', model: './assets/models/agency-creative.glb', portrait: './assets/portraits/agency-creative.png', accent: '#6c926c', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  specialist: { label: 'Custom Specialist', department: 'Studio', model: './assets/models/specialist.glb', portrait: './assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'code', defaultModel: 'Gemini 4 Helium' },
  'game-designer': { label: 'Game Designer', department: 'Game Dev', model: './assets/models/overflow-dev.glb', portrait: './assets/portraits/overflow-dev.png', accent: '#4e92ba', screenType: 'design', defaultModel: 'Gemini 4 Neon' },
  'gameplay-dev': { label: 'Gameplay Programmer', department: 'Game Dev', model: './assets/models/worker.glb', portrait: './assets/portraits/worker.png', accent: '#596946', screenType: 'code', defaultModel: 'Gemini 4 Carbon' },
  'game-artist': { label: '3D & Level Artist', department: 'Game Dev', model: './assets/models/designer.glb', portrait: './assets/portraits/designer.png', accent: '#ce624c', screenType: 'design', defaultModel: 'Gemini 4 Hydrogen' },
  'video-director': { label: 'Video Director & Scriptwriter', department: 'Video Dev', model: './assets/models/pm.glb', portrait: './assets/portraits/pm.png', accent: '#d98a2b', screenType: 'prd', defaultModel: 'Gemini 4 Neon' },
  'vfx-editor': { label: 'Motion & VFX Editor', department: 'Video Dev', model: './assets/models/specialist.glb', portrait: './assets/portraits/specialist.png', accent: '#e0a84a', screenType: 'diff', defaultModel: 'Gemini 4 Hydrogen' },
  'sound-producer': { label: 'Sound & Post Producer', department: 'Video Dev', model: './assets/models/po.glb', portrait: './assets/portraits/po.png', accent: '#448660', screenType: 'terminal', defaultModel: 'Gemini 4 Hydrogen' },
};

const CORE_SPECS = [
  { id: 'pm', name: 'Elena', title: 'Product Manager', department: 'Leadership', rolePreset: 'pm', deskLocal: { x: -6.2, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Coordinating shared roadmap across all 4 departments' },
  { id: 'po', name: 'Maya', title: 'Product Owner', department: 'Leadership', rolePreset: 'po', deskLocal: { x: -2.8, z: 0.7, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Grooming Sprint stories across Software, UI/UX, Game & Video' },
  { id: 'architect', name: 'Marcus', title: 'Tech Lead / Architect', department: 'Leadership', rolePreset: 'architect', deskLocal: { x: 0.8, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', activity: 'Designing 12-tool MCP & cross-platform adapter architecture' },
  { id: 'frontend-dev', name: 'Leo', title: 'Frontend Developer', department: 'Software Dev', rolePreset: 'frontend-dev', deskLocal: { x: 4.4, z: -0.9, rotY: Math.PI }, defaultModel: 'Gemini 4 Hydrogen', activity: 'Building 6-plot Ghibli campus, Smart Staffer & Team Manager' },
  { id: 'backend-dev', name: 'Devon', title: 'Backend Developer', department: 'Software Dev', rolePreset: 'backend-dev', deskLocal: { x: 4.4, z: 2.6, rotY: Math.PI }, defaultModel: 'Gemini 4 Carbon', activity: 'Shipping Streamable HTTP + SSE Remote MCP with Bearer auth' },
  { id: 'qa-verifier', name: 'Nora', title: 'QA Verifier', department: 'Verification', rolePreset: 'qa-verifier', deskLocal: { x: 6.8, z: -2.8, rotY: Math.PI }, defaultModel: 'Gemini 4 Neon', activity: 'Auditing all 4 departments, Remote MCP & .zip release bundles' },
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
    case 'pm': return { screenType: 'prd', screenTitle: 'docs/campus-roadmap.md', screenLines: ['# 4-Department Campus PRD', '● Software Dev HQ (Shared PM & PO)', '● UI/UX Design Studio', '● Game Dev Studio', '● Video Dev Studio'] };
    case 'po': return { screenType: 'prd', screenTitle: 'backlog/sprint-03.md', screenLines: ['Sprint 03 — v2.0 Multi-Dept Campus', '[DONE] S1  6-plot cobblestone village', '[PROG] S2  Smart Grill-Me Staffer', '[PROG] S3  Quick-Fire & Team Manager', '[ QA ] S4  Remote Cloud MCP (/mcp,/sse)'] };
    case 'architect': return { screenType: 'code', screenTitle: 'server/mcp-tools.mjs', screenLines: ['export const MCP_TOOLS = [', '  // 10 core + 2 staffing tools', '  "company_recommend_staffing",', '  "company_apply_staffing",', '];'] };
    case 'designer':
    case 'agency-creative': return { screenType: 'design', screenTitle: 'ui-ux/ghibli-tokens.json', screenLines: ['PALETTE: Studio Ghibli 16-Bit', 'SWATCH #F6F0DF  Parchment Surface', 'SWATCH #44352B  Espresso Ink', 'SWATCH #875A3D  Terracotta Roof', 'SWATCH #596946  Forest Moss'] };
    case 'frontend-dev': return { screenType: 'diff', screenTitle: 'public/js/app.js', screenLines: ['+ renderInlineFireButton(row);', '+ openTeamManagerModal();', '+ openSmartStafferWizard();', '+ openDownloadPlatformModal();'] };
    case 'backend-dev': return { screenType: 'code', screenTitle: 'server/office-server.mjs', screenLines: ['POST /mcp // Streamable HTTP', 'GET  /sse // Legacy SSE MCP', 'POST /api/staffing/recommend', 'POST /api/agents/bulk-fire'] };
    case 'qa-verifier': return { screenType: 'qa', screenTitle: 'qa/v2-campus-checks.log', screenLines: ['[PASS] 11/11 GLB rigs valid', '[PASS] 4 depts / 15 agents live', '[PASS] Static GitHub Pages v2.0', '[PASS] Downloadable .zip bundles'] };
    case 'game-designer': return { screenType: 'design', screenTitle: 'game/core-loop-gdd.md', screenLines: ['# Cozy Village Platformer GDD', 'Loop: Explore -> Collect -> Upgrade', 'Controls: WASD + Jump + Glide', 'Pacing: 3-min discovery arcs'] };
    case 'gameplay-dev': return { screenType: 'code', screenTitle: 'game/player_controller.gd', screenLines: ['extends CharacterBody3D', 'const SPEED := 6.5', 'func _physics_process(delta):', '  move_and_slide()'] };
    case 'game-artist': return { screenType: 'design', screenTitle: 'game/shaders/ghibli_toon.gdshader', screenLines: ['shader_type spatial;', 'uniform vec4 ink_color = #44352B;', '// 3-band sunlit cel shading'] };
    case 'video-director': return { screenType: 'prd', screenTitle: 'video/trailer-storyboard.md', screenLines: ['# Launch Trailer — 0:45 Cut', '00:00 Aerial campus flyover', '00:12 Smart Staffer picks 4 depts', '00:24 16-Bit toggle & desk chat'] };
    case 'vfx-editor': return { screenType: 'diff', screenTitle: 'video/timeline/edit_v04.edl', screenLines: ['SHOT_01 Campus crane', '+ LUT: Ghibli_Warm_Afternoon.cube', '+ TRANS: Soft iris dissolve (12f)'] };
    case 'sound-producer': return { screenType: 'terminal', screenTitle: 'audio/mix-master.log', screenLines: ['STEM 1: Acoustic Guitar -14.2 LUFS', 'STEM 2: Kalimba         -16.8 LUFS', 'MASTER: 48kHz / 24-bit WAV [READY]'] };
    default: return { screenType: 'code', screenTitle: `notes/${slugify(title || 'specialist')}.md`, screenLines: [`# ${title || 'Specialist'} Active Brief`, 'Ready for 1-on-1 desk chat, moves,', 'and Smart Staffing updates!'] };
  }
}

function buildDefaultState() {
  const companies = {
    'main-hq': { id: 'main-hq', name: 'Software Development HQ', purpose: COMPANY_TEMPLATES.product_hq.defaultPurpose, template: 'product_hq', archStyle: 'loft_hq', plotIndex: 0, isDefault: true, palette: { ...COMPANY_TEMPLATES.product_hq.palette }, createdAt: nowIso() },
    'ui-ux-studio': { id: 'ui-ux-studio', name: 'UI/UX Design Studio', purpose: COMPANY_TEMPLATES.ui_ux_agency.defaultPurpose, template: 'ui_ux_agency', archStyle: 'bakery_cafe', plotIndex: 1, isDefault: false, palette: { ...COMPANY_TEMPLATES.ui_ux_agency.palette }, createdAt: nowIso() },
    'game-dev-studio': { id: 'game-dev-studio', name: 'Game Development Studio', purpose: COMPANY_TEMPLATES.game_dev_studio.defaultPurpose, template: 'game_dev_studio', archStyle: 'greenhouse', plotIndex: 2, isDefault: false, palette: { ...COMPANY_TEMPLATES.game_dev_studio.palette }, createdAt: nowIso() },
    'video-dev-studio': { id: 'video-dev-studio', name: 'Video Development Studio', purpose: COMPANY_TEMPLATES.video_dev_studio.defaultPurpose, template: 'video_dev_studio', archStyle: 'train_station', plotIndex: 3, isDefault: false, palette: { ...COMPANY_TEMPLATES.video_dev_studio.palette }, createdAt: nowIso() },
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
      usage: makeUsage(3200 + idx * 840, 1100 + idx * 340, 6200 + idx * 1200, 4 + idx * 2, 180 + idx * 40, s.id === 'po' ? 90 : 18, s.defaultModel),
      unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'status', text: `${s.name} settled in at Software Development HQ` }],
    };
    directChats[s.id] = [{ id: uid(), sender: 'agent', text: `Welcome to **Software Development HQ**! I'm **${s.name}** (${s.title}). Try **🔥 Fire**, **🧠 Staff**, **👥 Team**, or **⬇ Plugin** right from the bar!`, deliveryStatus: 'instant', ts: nowIso() }];
  });

  const seeds = [
    { companyId: 'ui-ux-studio', plotIndex: 1, key: 'ui_ux_agency', label: 'UI/UX Design Studio' },
    { companyId: 'game-dev-studio', plotIndex: 2, key: 'game_dev_studio', label: 'Game Development Studio' },
    { companyId: 'video-dev-studio', plotIndex: 3, key: 'video_dev_studio', label: 'Video Development Studio' },
  ];
  for (const seed of seeds) {
    COMPANY_TEMPLATES[seed.key].starterTeam.forEach((m, i) => {
      const id = m.id || slugify(m.name);
      const preset = HIRE_ROLE_PRESETS[m.rolePreset];
      const coords = allocateDesk(BUILDING_SLOTS[seed.plotIndex], i);
      const scr = defaultScreen(m.rolePreset, m.title);
      const isIdle = seed.companyId === 'ui-ux-studio' && i === 2;
      agents[id] = {
        id, name: m.name, title: m.title, department: m.department, rolePreset: m.rolePreset, companyId: seed.companyId,
        accent: preset.accent, model: preset.model, portrait: preset.portrait, ...coords,
        status: isIdle ? 'waiting' : 'working', targetZone: isIdle ? 'lounge' : 'desk', zoneSlot: i % 6,
        currentActivity: m.activity, spokenStatus: `At ${seed.label}, I'm ${m.activity.charAt(0).toLowerCase()}${m.activity.slice(1)}.`,
        activeFile: scr.screenTitle, screenType: scr.screenType, screenTitle: scr.screenTitle, screenLines: scr.screenLines,
        llmModel: m.llmModel, brief: m.activity,
        usage: makeUsage(2200 + i * 650, 840 + i * 260, 3800 + i * 800, 3 + i, 120 + i * 30, isIdle ? 110 : 15, m.llmModel),
        unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'status', text: `${m.name} joined ${seed.label}` }],
      };
      directChats[id] = [{ id: uid(), sender: 'agent', text: `Hello from **${seed.label}**! I'm **${m.name}** (${m.title}). Ask about my progress, usage, or fire/move me in **Team**!`, deliveryStatus: 'instant', ts: nowIso() }];
    });
  }

  return {
    version: 3,
    mode: 'demo',
    lighting: 'day',
    serverHealth: 'ok',
    maxWorkers: 20,
    project: { name: 'Coffee shop launch', mission: 'Coordinate Software HQ (shared PM & PO), UI/UX Studio, Game Dev Studio, and Video Dev Studio.', phase: 'Interactive Web Sandbox (v2.0)' },
    plan: {
      columns: ['backlog', 'in_progress', 'qa', 'done'],
      stories: [
        { id: 'S1', title: 'Agree on the coffee shop plan', status: 'done', owner: 'pm', companyId: 'main-hq', acceptance: ['The first version is clear', 'Everyone knows their job'] },
        { id: 'S2', title: 'Choose colours, letters and logo', status: 'qa', owner: 'designer', companyId: 'ui-ux-studio', acceptance: ['Main screens are approved'] },
        { id: 'S3', title: 'Build the menu and booking pages', status: 'in_progress', owner: 'frontend-dev', companyId: 'main-hq', acceptance: ['You can book a table', 'It works on a phone'] },
        { id: 'S4', title: 'Make a small coffee game', status: 'in_progress', owner: 'gameplay-dev', companyId: 'game-dev-studio', acceptance: ['You can win and lose'] },
        { id: 'S5', title: 'Film a 30 second opening video', status: 'backlog', owner: 'video-director', companyId: 'video-dev-studio', acceptance: ['The final video is saved'] },
        { id: 'S6', title: 'Check everything before opening day', status: 'backlog', owner: 'qa-verifier', companyId: 'main-hq', acceptance: ['All tests pass'] },
      ],
    },
    companies,
    agents,
    archivedUsage: [],
    directChats,
    boardMessages: [
      { id: uid(), from: 'pm', text: '@designer Sharing v2.0 brief across all 4 departments — welcome to the live sandbox!', ts: nowIso() },
      { id: uid(), from: 'game-designer', text: '@gameplay-dev Core loop GDD synced!', ts: nowIso() },
      { id: uid(), from: 'video-director', text: '@vfx-editor 45s launch trailer shot list ready!', ts: nowIso() },
    ],
  };
}

export function createStaticCampusSim(onEvent) {
  let state;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state = saved ? JSON.parse(saved) : buildDefaultState();
    if (!state?.companies || !state?.agents || state.version !== 3) state = buildDefaultState();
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
      if (['working', 'thinking', 'war_room', 'handoff'].includes(a.status)) workingCount++;
      if (a.targetZone === 'lounge' || a.status === 'waiting') loungeCount++;
    }
    for (const ar of state.archivedUsage || []) {
      totalTokens += ar.totalTokens || 0;
      estimatedCostUsd += ar.estimatedCostUsd || 0;
    }
    return { totalAgents: list.length, totalTokens, estimatedCostUsd: Number(estimatedCostUsd.toFixed(4)), workingCount, loungeCount, totalCompanies: Object.keys(state.companies).length };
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
    let id = payload.forcedId ? slugify(payload.forcedId) : slugify(name);
    while (state.companies[id]) id = `${id}-${Math.floor(Math.random() * 90 + 10)}`;
    const palette = { ...tpl.palette, accent: payload.accentColor || tpl.palette.accent };
    const co = { id, name, purpose: String(payload.purpose || tpl.defaultPurpose).slice(0, 140), template: tpl.id, archStyle: tpl.archStyle, plotIndex: plot.index, isDefault: false, palette, createdAt: nowIso() };
    state.companies[id] = co;
    emit('company:created', { company: co });
    if (payload.spawnStarterTeam !== false) {
      tpl.starterTeam.forEach((m) => hireAgent({ forcedId: m.id, name: m.name, companyId: id, rolePreset: m.rolePreset, title: m.title, llmModel: m.llmModel, brief: m.activity }));
    }
    const msg = { id: uid(), from: 'pm', text: `New building opened on Plot #${plot.index + 1}: **${name}** — ${co.purpose}`, ts: nowIso() };
    state.boardMessages.unshift(msg);
    emit('board:post', { message: msg });
  }

  function deleteCompany(companyId) {
    const co = state.companies[companyId];
    if (!co || co.isDefault) return;
    for (const m of Object.values(state.agents).filter((a) => a.companyId === companyId)) {
      fireAgent(m.id, `Department ${co.name} closed`);
    }
    delete state.companies[companyId];
    emit('company:removed', { companyId });
  }

  function hireAgent(payload = {}) {
    if (Object.keys(state.agents).length >= (state.maxWorkers || 20)) return;
    const co = state.companies[payload.companyId] || state.companies['main-hq'];
    const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
    const presetKey = HIRE_ROLE_PRESETS[payload.rolePreset] ? payload.rolePreset : 'specialist';
    const preset = HIRE_ROLE_PRESETS[presetKey];
    const usedSlots = new Set(Object.values(state.agents).filter((a) => a.companyId === co.id).map((a) => a.deskSlot));
    let freeSlot = 0;
    while (usedSlots.has(freeSlot) && freeSlot < BUILDING_LOCAL_DESKS.length) freeSlot++;
    const coords = allocateDesk(plot, freeSlot);
    const name = String(payload.name || 'Agent').trim().slice(0, 28);
    let id = payload.forcedId ? slugify(payload.forcedId) : slugify(name);
    while (state.agents[id]) id = `${id}-${Math.floor(Math.random() * 90 + 10)}`;
    const title = String(payload.title || preset.label).slice(0, 44);
    const brief = String(payload.brief || `Active ${preset.label.toLowerCase()} inside ${co.name}`).slice(0, 180);
    const llmModel = payload.llmModel || preset.defaultModel;
    const scr = defaultScreen(presetKey, title);
    const agent = {
      id, name, title, department: preset.department, rolePreset: presetKey, companyId: co.id,
      accent: preset.accent, model: preset.model, portrait: preset.portrait, ...coords,
      status: 'working', targetZone: 'desk', zoneSlot: freeSlot % 6,
      currentActivity: brief, spokenStatus: `Hi! I just deployed to ${co.name} as ${title}. Focus: ${brief}.`,
      activeFile: scr.screenTitle, screenType: scr.screenType, screenTitle: scr.screenTitle, screenLines: scr.screenLines,
      llmModel, brief, usage: makeUsage(120, 45, 0, 1, 5, 0, llmModel),
      unreadCount: 0, recentEvents: [{ ts: nowIso(), kind: 'spawn', text: `Deployed ${name} (${title}) to ${co.name}` }],
    };
    state.agents[id] = agent;
    state.directChats[id] = [{ id: uid(), sender: 'agent', text: `Hi! I'm **${name}** (${title}) at **${co.name}**. Ready to collaborate!`, deliveryStatus: 'instant', ts: nowIso() }];
    emit('agent:spawn', { agent });
  }

  function moveAgent(agentId, targetCompanyId) {
    const a = state.agents[agentId];
    const co = state.companies[targetCompanyId];
    if (!a || !co || a.companyId === co.id) return;
    const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
    const usedSlots = new Set(Object.values(state.agents).filter((x) => x.companyId === co.id && x.id !== agentId).map((x) => x.deskSlot));
    let freeSlot = 0;
    while (usedSlots.has(freeSlot) && freeSlot < BUILDING_LOCAL_DESKS.length) freeSlot++;
    Object.assign(a, allocateDesk(plot, freeSlot), { companyId: co.id, targetZone: 'desk', zoneSlot: freeSlot % 6 });
    a.recentEvents.unshift({ ts: nowIso(), kind: 'move', text: `Transferred to ${co.name}` });
    emit('agent:update', { agent: a });
  }

  function fireAgent(agentId, reason = 'Dismissed') {
    const a = state.agents[agentId];
    if (!a) return;
    state.archivedUsage.unshift({ agentId: a.id, id: a.id, name: a.name, companyName: state.companies[a.companyId]?.name || a.companyId, llmModel: a.llmModel, ...(a.usage || {}), reason, firedAt: nowIso() });
    delete state.agents[agentId];
    emit('agent:remove', { agentId });
    const msg = { id: uid(), from: state.agents.pm ? 'pm' : 'system', text: `🔥 Dismissed ${a.name} (${a.title}) — final usage archived (${a.usage?.totalTokens || 0} tok, $${Number(a.usage?.estimatedCostUsd || 0).toFixed(4)}).`, ts: nowIso() };
    state.boardMessages.unshift(msg);
    emit('board:post', { message: msg });
  }

  function bulkFireAgents(agentIds = [], reason = 'Bulk dismissed from Team Manager') {
    for (const id of agentIds) fireAgent(id, reason);
  }

  function applyStaffingPlan(plan = {}) {
    const depts = Array.isArray(plan.departments) ? plan.departments : [];
    const targetAgents = Array.isArray(plan.agents) ? plan.agents : [];
    const enabledDeptIds = new Set(['main-hq']);
    for (const d of depts) {
      const deptId = d.id || slugify(d.name || d.template || 'dept');
      if (d.enabled === false) {
        if (plan.closeDisabledDepartments !== false && deptId !== 'main-hq' && state.companies[deptId] && !state.companies[deptId].isDefault) {
          deleteCompany(deptId);
        }
        continue;
      }
      enabledDeptIds.add(deptId);
      if (!state.companies[deptId] && Object.keys(state.companies).length < BUILDING_SLOTS.length) {
        createCompany({ forcedId: deptId, name: d.name, purpose: d.purpose, template: d.template || 'custom', spawnStarterTeam: false });
      }
    }
    const enabledRoster = targetAgents.filter((a) => a.enabled !== false && enabledDeptIds.has(a.companyId || 'main-hq')).slice(0, state.maxWorkers || 20);
    const keepIds = new Set(enabledRoster.map((a) => slugify(a.id || a.name)));
    for (const existingId of Object.keys(state.agents)) {
      if (!keepIds.has(existingId)) fireAgent(existingId, 'Trimmed by Smart Staffing Plan');
    }
    for (const spec of enabledRoster) {
      const id = slugify(spec.id || spec.name);
      const targetCoId = state.companies[spec.companyId] ? spec.companyId : 'main-hq';
      if (state.agents[id]) {
        const ag = state.agents[id];
        if (ag.companyId !== targetCoId) moveAgent(id, targetCoId);
        if (spec.llmModel) ag.llmModel = spec.llmModel;
        if (spec.brief) { ag.brief = spec.brief; ag.currentActivity = spec.brief; }
        if (ag.usage) ag.usage.estimatedCostUsd = estimateCostUsd(ag.llmModel, ag.usage);
      } else {
        hireAgent({ forcedId: id, name: spec.name, title: spec.title, rolePreset: spec.rolePreset || 'specialist', companyId: targetCoId, llmModel: spec.llmModel, brief: spec.brief });
      }
    }
    if (plan.projectName) state.project.name = plan.projectName;
    if (plan.mission) state.project.mission = plan.mission;
    state.project.phase = `Smart Plan Applied — ${Object.keys(state.agents).length} Agents`;
    if (Array.isArray(plan.stories) && plan.stories.length) state.plan.stories = plan.stories;
    emit('state:reset', { snapshot: getSnapshot() });
  }

  function handleChat(agentId, message, forceDirective) {
    const a = state.agents[agentId];
    if (!a) return;
    if (!state.directChats[agentId]) state.directChats[agentId] = [];
    const userMsg = { id: uid(), sender: 'user', text: message, deliveryStatus: forceDirective ? 'queued' : 'instant', ts: nowIso() };
    state.directChats[agentId].push(userMsg);
    emit('chat:message', { agentId, message: userMsg });
    const q = String(message || '').toLowerCase();
    const u = a.usage || {};
    let reply;
    if (/usage|token|cost|spend|price|bill/.test(q)) {
      reply = `Live usage on **${a.llmModel}**: **${u.totalTokens || 0} tokens**, **${u.toolCalls || 0} tool calls**, **$${Number(u.estimatedCostUsd || 0).toFixed(4)}** est. cost, **${u.idleZeroTokenSeconds || 0}s** zero-token idle.`;
    } else if (/block|stuck|error|issue/.test(q)) {
      reply = `No blockers! Everything inside **${state.companies[a.companyId]?.name || a.companyId}** is green.`;
    } else if (/diff|screen|code|file/.test(q)) {
      reply = `Viewing \`${a.screenTitle}\`: \`${a.screenLines?.[0] || a.currentActivity}\`.`;
    } else {
      reply = `At **${state.companies[a.companyId]?.name || a.companyId}**, I'm **${a.status}** on: ${a.currentActivity}.`;
    }
    addUsage(a, 180, 85, 0, 0);
    const agentMsg = { id: uid(), sender: 'agent', text: reply, deliveryStatus: 'instant', ts: nowIso() };
    state.directChats[agentId].push(agentMsg);
    emit('chat:message', { agentId, message: agentMsg });
    emit('usage:update', { agentId, usage: a.usage, totals: computeStats() });
  }

  const stopSprint = () => { if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; } };

  // One demo step: the first unfinished story moves one column to the right.
  function stepSprint() {
    const ids = Object.keys(state.agents);
    if (!ids.length) return;
    const stories = state.plan?.stories || [];
    const story = stories.find((s) => s.status !== 'done');
    if (!story) {
      state.project.phase = 'All stories done';
      stopSprint();
      emit('plan:update', { stories, project: state.project, finished: true });
      return;
    }
    const person = (id, fallback) => (state.agents[id] ? id : ids[fallback % ids.length]);
    const owner = person(story.owner, sprintStep);
    const checker = person('qa-verifier', sprintStep + 1);
    const lead = person('pm', sprintStep + 2);
    sprintStep++;
    const NEXT = { backlog: 'in_progress', in_progress: 'qa', qa: 'done' };
    story.status = NEXT[story.status] || 'in_progress';
    if (story.status === 'qa') {
      const following = stories.find((s) => s.status === 'backlog');
      if (following) following.status = 'in_progress';
    }
    const [from, to, verb] = { in_progress: [owner, lead, 'Started'], qa: [owner, checker, 'Ready to check'], done: [checker, lead, 'Checked and done'] }[story.status];
    const worker = state.agents[from];
    worker.status = 'working';
    worker.currentActivity = story.title;
    state.project.phase = `${verb}: ${story.title}`;
    addUsage(worker, 650, 220, 400, 1);
    const text = `${verb}: ${story.title}`;
    const bmsg = { id: uid(), from, text, storyId: story.id, step: story.status, ts: nowIso() };
    state.boardMessages.unshift(bmsg);
    emit('plan:update', { stories, project: state.project });
    emit('agent:update', { agent: worker });
    emit('agent:handoff', { from, to, text, storyId: story.id, step: story.status });
    emit('usage:update', { agentId: from, usage: worker.usage, totals: computeStats() });
    emit('board:post', { message: bmsg });
  }

  function handleRpc(rpc, msg = {}) {
    switch (rpc) {
      case 'lighting': state.lighting = msg.lighting || 'day'; emit('lighting:change', { lighting: state.lighting }); break;
      case 'clear_unread': if (state.agents[msg.agentId]) { state.agents[msg.agentId].unreadCount = 0; persist(); } break;
      case 'create_company': createCompany(msg.payload || {}); break;
      case 'delete_company': deleteCompany(msg.companyId); break;
      case 'hire_agent': hireAgent(msg.payload || {}); break;
      case 'move_agent': moveAgent(msg.agentId, msg.companyId); break;
      case 'fire_agent': fireAgent(msg.agentId, msg.reason); break;
      case 'bulk_fire_agents': bulkFireAgents(msg.agentIds, msg.reason); break;
      case 'recommend_staffing': return recommendStaffing(msg.payload || msg.answers || {});
      case 'apply_staffing': applyStaffingPlan(msg.payload || msg.plan || {}); break;
      case 'chat': handleChat(msg.agentId, msg.message, msg.forceDirective); break;
      case 'agent_action': {
        const a = state.agents[msg.agentId];
        if (!a) break;
        if (msg.action === 'handoff') emit('agent:handoff', { from: a.id, to: msg.to || 'architect', text: `Walking over to sync with @${msg.to || 'architect'}!` });
        else { a.targetZone = msg.action || 'desk'; a.status = msg.action === 'war_room' ? 'war_room' : msg.action === 'lounge' ? 'waiting' : 'working'; emit('agent:update', { agent: a }); }
        break;
      }
      case 'demo':
        if (msg.action === 'start') { if (!sprintTimer) { stepSprint(); sprintTimer = setInterval(stepSprint, msg.intervalMs || 6500); } }
        else if (msg.action === 'reset') { if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; } state = buildDefaultState(); emit('state:reset', { snapshot: getSnapshot() }); }
        else stopSprint();
        break;
      default: break;
    }
    return undefined;
  }

  return { getSnapshot, getUsageReport, handleRpc };
}
