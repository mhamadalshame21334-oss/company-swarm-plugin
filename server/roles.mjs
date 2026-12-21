// Canonical role roster, 3D office desk/room coordinates, and persona definitions.

export const ZONE_TARGETS = {
  war_room: [
    { x: -10.8, z: -4.2, rotY: Math.PI * 0.15 },
    { x: -9.0, z: -4.2, rotY: 0 },
    { x: -7.2, z: -4.2, rotY: -Math.PI * 0.15 },
    { x: -10.8, z: -1.8, rotY: Math.PI * 0.85 },
    { x: -9.0, z: -1.8, rotY: Math.PI },
    { x: -7.2, z: -1.8, rotY: -Math.PI * 0.85 },
  ],
  lounge: [
    { x: -10.5, z: 4.5, rotY: 0.4 },
    { x: -8.6, z: 5.2, rotY: -0.3 },
    { x: -7.2, z: 3.8, rotY: 1.1 },
    { x: -9.8, z: 6.4, rotY: -2.4 },
    { x: -11.4, z: 6.1, rotY: 0.9 },
    { x: -6.4, z: 5.8, rotY: -1.4 },
  ],
};

export const CORE_ROLES = [
  {
    id: 'pm',
    name: 'Elena',
    title: 'Product Manager',
    department: 'Leadership',
    zone: 'strategy',
    accent: '#f59e0b',
    model: '/assets/models/pm.glb',
    portrait: '/assets/portraits/pm.png',
    desk: { x: -10.6, z: 0.7, rotY: Math.PI },
    chair: { x: -10.6, z: 1.42, rotY: Math.PI },
    standoff: { x: -10.6, z: 2.05 },
    screenType: 'prd',
    defaultModel: 'Gemini 4 Neon',
    voiceTone: 'strategic, concise, outcome-focused',
    defaultActivity: 'Refining Q4 launch scope & risk matrix',
  },
  {
    id: 'po',
    name: 'Maya',
    title: 'Product Owner',
    department: 'Leadership',
    zone: 'strategy',
    accent: '#10b981',
    model: '/assets/models/po.glb',
    portrait: '/assets/portraits/po.png',
    desk: { x: -7.4, z: 0.7, rotY: Math.PI },
    chair: { x: -7.4, z: 1.42, rotY: Math.PI },
    standoff: { x: -7.4, z: 2.05 },
    screenType: 'prd',
    defaultModel: 'Gemini 4 Neon',
    voiceTone: 'organized, agile-minded, checklist-driven',
    defaultActivity: 'Grooming Sprint stories & acceptance criteria',
  },
  {
    id: 'architect',
    name: 'Marcus',
    title: 'Tech Lead / Architect',
    department: 'Leadership',
    zone: 'engineering',
    accent: '#22d3ee',
    model: '/assets/models/architect.glb',
    portrait: '/assets/portraits/architect.png',
    desk: { x: -1.6, z: -0.9, rotY: Math.PI },
    chair: { x: -1.6, z: -0.18, rotY: Math.PI },
    standoff: { x: -1.6, z: 0.55 },
    screenType: 'code',
    defaultModel: 'Gemini 4 Carbon',
    voiceTone: 'calm, analytical, systems-first',
    defaultActivity: 'Reviewing module boundaries & WebSocket contract',
  },
  {
    id: 'designer',
    name: 'Sora',
    title: 'UI/UX Designer',
    department: 'Studio',
    zone: 'design',
    accent: '#f97316',
    model: '/assets/models/designer.glb',
    portrait: '/assets/portraits/designer.png',
    desk: { x: -1.2, z: -5.8, rotY: Math.PI },
    chair: { x: -1.2, z: -5.08, rotY: Math.PI },
    standoff: { x: -1.2, z: -4.4 },
    screenType: 'design',
    defaultModel: 'Gemini 4 Neon',
    voiceTone: 'visual, warm, craft-obsessed',
    defaultActivity: 'Polishing HD-2D palette tokens & responsive drawer',
  },
  {
    id: 'frontend-dev',
    name: 'Leo',
    title: 'Frontend Developer',
    department: 'Engineering',
    zone: 'engineering',
    accent: '#14b8a6',
    model: '/assets/models/frontend-dev.glb',
    portrait: '/assets/portraits/frontend-dev.png',
    desk: { x: 2.2, z: -0.9, rotY: Math.PI },
    chair: { x: 2.2, z: -0.18, rotY: Math.PI },
    standoff: { x: 2.2, z: 0.55 },
    screenType: 'diff',
    defaultModel: 'Gemini 4 Hydrogen',
    voiceTone: 'energetic, pragmatic, detail-sharp',
    defaultActivity: 'Implementing Three.js lighting & live monitor shaders',
  },
  {
    id: 'backend-dev',
    name: 'Devon',
    title: 'Backend Developer',
    department: 'Engineering',
    zone: 'engineering',
    accent: '#3b82f6',
    model: '/assets/models/backend-dev.glb',
    portrait: '/assets/portraits/backend-dev.png',
    desk: { x: 2.2, z: 3.1, rotY: Math.PI },
    chair: { x: 2.2, z: 3.82, rotY: Math.PI },
    standoff: { x: 2.2, z: 4.48 },
    screenType: 'code',
    defaultModel: 'Gemini 4 Carbon',
    voiceTone: 'steady, direct, reliability-focused',
    defaultActivity: 'Wiring MCP JSON-RPC bridge & WebSocket broadcaster',
  },
  {
    id: 'worker',
    name: 'Sam',
    title: 'General Worker',
    department: 'Engineering',
    zone: 'engineering',
    accent: '#eab308',
    model: '/assets/models/worker.glb',
    portrait: '/assets/portraits/worker.png',
    desk: { x: -1.6, z: 3.1, rotY: Math.PI },
    chair: { x: -1.6, z: 3.82, rotY: Math.PI },
    standoff: { x: -1.6, z: 4.48 },
    screenType: 'terminal',
    defaultModel: 'Gemini 4 Hydrogen',
    voiceTone: 'resourceful, hands-on, fast',
    defaultActivity: 'Running Blender GLB export & installer checks',
  },
  {
    id: 'qa-verifier',
    name: 'Nora',
    title: 'QA Verifier',
    department: 'Verification',
    zone: 'qa',
    accent: '#22c55e',
    model: '/assets/models/qa-verifier.glb',
    portrait: '/assets/portraits/qa-verifier.png',
    desk: { x: 8.6, z: -4.2, rotY: Math.PI },
    chair: { x: 8.6, z: -3.48, rotY: Math.PI },
    standoff: { x: 8.6, z: -2.75 },
    screenType: 'qa',
    defaultModel: 'Gemini 4 Neon',
    voiceTone: 'rigorous, fair, evidence-driven',
    defaultActivity: 'Verifying acceptance criteria & server rack health',
  },
];

// Up to 12 elastic overflow engineering hot-desks (total max = 8 core + 12 = 20 workers).
export const OVERFLOW_DESKS = [
  { x: 6.4, z: -0.9, rotY: Math.PI },
  { x: 10.2, z: -0.9, rotY: Math.PI },
  { x: 6.4, z: 3.1, rotY: Math.PI },
  { x: 10.2, z: 3.1, rotY: Math.PI },
  { x: 6.4, z: 6.3, rotY: Math.PI },
  { x: 10.2, z: 6.3, rotY: Math.PI },
  { x: -1.6, z: 6.3, rotY: Math.PI },
  { x: 2.2, z: 6.3, rotY: Math.PI },
  { x: 3.0, z: -5.8, rotY: Math.PI },
  { x: 5.4, z: -5.8, rotY: Math.PI },
  { x: -4.4, z: 6.3, rotY: Math.PI },
  { x: -4.4, z: 3.1, rotY: Math.PI },
];

export const CORE_ROLE_MAP = new Map(CORE_ROLES.map((r) => [r.id, r]));

export function createOverflowRoleSpec(agentId, slotIndex) {
  const idx = Math.max(0, Math.min(OVERFLOW_DESKS.length - 1, slotIndex));
  const desk = OVERFLOW_DESKS[idx];
  return {
    id: agentId,
    name: agentId.toUpperCase().replace('-', ' '),
    title: 'Elastic Swarm Developer',
    department: 'Engineering',
    zone: 'engineering',
    accent: '#38bdf8',
    model: '/assets/models/overflow-dev.glb',
    portrait: '/assets/portraits/overflow-dev.png',
    desk,
    chair: { x: desk.x, z: desk.z + 0.72, rotY: Math.PI },
    standoff: { x: desk.x, z: desk.z + 1.38 },
    screenType: 'code',
    defaultModel: 'Gemini 4 Hydrogen',
    voiceTone: 'focused, fast, collaborative',
    defaultActivity: 'Executing elastic swarm workstream',
    isOverflow: true,
    overflowSlot: idx,
  };
}

export function normalizeRoleId(raw = '') {
  const s = String(raw).trim().toLowerCase().replace(/^@/, '');
  if (!s) return 'worker';
  if (CORE_ROLE_MAP.has(s)) return s;
  if (/(product.?manager|\bpm\b)/.test(s)) return 'pm';
  if (/(product.?owner|\bpo\b)/.test(s)) return 'po';
  if (/(architect|tech.?lead|staff)/.test(s)) return 'architect';
  if (/(design|ui.?ux|\bux\b)/.test(s)) return 'designer';
  if (/(front.?end|\bfe\b|three|webgl|react|css)/.test(s)) return 'frontend-dev';
  if (/(back.?end|\bbe\b|api|server|mcp|db)/.test(s)) return 'backend-dev';
  if (/(qa|verif|test|audit)/.test(s)) return 'qa-verifier';
  if (/^dev[-_]\d+/.test(s)) return s.replace('_', '-');
  if (/(worker|general|script|ops|build)/.test(s)) return 'worker';
  return s.replace(/[^a-z0-9_-]/g, '-').slice(0, 24) || 'worker';
}
