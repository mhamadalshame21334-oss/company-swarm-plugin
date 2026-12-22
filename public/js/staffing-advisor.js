// Pure isomorphic Smart Grill-Me Staffing Advisor shared by Node server, MCP tools, and browser sandbox.

export const GRILL_QUESTIONS = [
  {
    id: 'goal',
    label: 'What are we building?',
    type: 'text',
    placeholder: 'e.g. Cozy 3D indie platformer with promo trailer & landing site',
  },
  {
    id: 'projectType',
    label: 'Primary project type',
    type: 'single',
    options: [
      { id: 'software', label: 'Software / Web App', hint: 'APIs, dashboards, SaaS, CLI' },
      { id: 'game', label: 'Game Project', hint: 'Gameplay, levels, shaders, playtesting' },
      { id: 'video', label: 'Video / Motion Production', hint: 'Script, VFX, sound, trailer' },
      { id: 'design', label: 'UI/UX & Brand System', hint: 'Design tokens, mockups, prototypes' },
      { id: 'full_launch', label: 'Full Multi-Dept Launch', hint: 'Software + UI/UX + Game + Video' },
    ],
  },
  {
    id: 'deliverables',
    label: 'Deliverables needed',
    type: 'multi',
    options: [
      { id: 'web_app', label: 'Web / App UI' },
      { id: 'backend_api', label: 'Backend & APIs' },
      { id: 'ui_design_system', label: 'UI/UX Design System' },
      { id: 'playable_game', label: 'Playable Game Loop' },
      { id: '3d_art_levels', label: '3D Art & Levels' },
      { id: 'promo_video', label: 'Promo / Demo Video' },
      { id: 'audio_post', label: 'Sound & Post-Production' },
      { id: 'security_audit', label: 'Security & QA Audit' },
    ],
  },
  {
    id: 'scope',
    label: 'Scope & polish tier',
    type: 'single',
    options: [
      { id: 'mvp', label: 'Fast MVP', hint: 'Essential crew, rapid iteration' },
      { id: 'production', label: 'Production Release', hint: 'Full core + QA coverage' },
      { id: 'flagship', label: 'Full Studio Flagship', hint: 'Cross-department launch crew' },
    ],
  },
  {
    id: 'budget',
    label: 'Token & model budget',
    type: 'single',
    options: [
      { id: 'lean', label: 'Lean Spend', hint: 'Hydrogen / Helium focus' },
      { id: 'balanced', label: 'Balanced Studio', hint: 'Neon leads, Hydrogen builders' },
      { id: 'full', label: 'Full Powerhouse', hint: 'Neon / Carbon across specialists' },
    ],
  },
  {
    id: 'leadership',
    label: 'Leadership setup',
    type: 'single',
    options: [
      { id: 'shared_hq', label: 'Shared PM & PO in HQ (Recommended)', hint: 'Elena & Maya coordinate all depts' },
      { id: 'dept_leads', label: 'Extra Dept Producers', hint: 'Adds creative/game/video producers' },
      { id: 'minimal', label: 'Minimal Leadership', hint: 'Builders-first, lean PM oversight' },
    ],
  },
];

function pickModel(roleKind, budget = 'balanced') {
  if (budget === 'lean') {
    return roleKind === 'lead' || roleKind === 'architect' ? 'Gemini 4 Hydrogen' : 'Gemini 4 Helium';
  }
  if (budget === 'full') {
    return roleKind === 'builder' ? 'Gemini 4 Carbon' : 'Gemini 4 Neon';
  }
  // balanced
  if (roleKind === 'lead') return 'Gemini 4 Neon';
  if (roleKind === 'architect' || roleKind === 'backend') return 'Gemini 4 Carbon';
  return 'Gemini 4 Hydrogen';
}

function costTierMeta(enabledCount, budget) {
  const unit = budget === 'lean' ? 0.35 : budget === 'full' ? 1.35 : 0.72;
  const est = Number((enabledCount * unit).toFixed(2));
  const label = budget === 'lean' ? 'Lean (~Low)' : budget === 'full' ? 'Full Powerhouse (~High)' : 'Balanced (~Medium)';
  return { label, estPerSprintUsd: est };
}

function deriveProjectName(goal = '', projectType = 'full_launch') {
  const clean = String(goal || '').trim();
  if (clean) {
    const short = clean.replace(/^(build|create|make|design|launch|develop)\s+(a|an|the|my)?\s*/i, '').trim();
    const words = short.split(/\s+/).slice(0, 4).join(' ');
    if (words) return words.charAt(0).toUpperCase() + words.slice(1, 36);
  }
  const map = {
    software: 'Software Product Sprint',
    game: 'Indie Game Production',
    video: 'Video & Motion Studio',
    design: 'UI/UX Design System',
    full_launch: 'Multi-Department Launch',
  };
  return map[projectType] || 'Studio Campus Project';
}

export function recommendStaffing(rawAnswers = {}) {
  const goal = String(rawAnswers.goal || '').trim();
  const projectType = ['software', 'game', 'video', 'design', 'full_launch'].includes(rawAnswers.projectType)
    ? rawAnswers.projectType
    : 'full_launch';
  const scope = ['mvp', 'production', 'flagship'].includes(rawAnswers.scope) ? rawAnswers.scope : 'production';
  const budget = ['lean', 'balanced', 'full'].includes(rawAnswers.budget) ? rawAnswers.budget : 'balanced';
  const leadership = ['shared_hq', 'dept_leads', 'minimal'].includes(rawAnswers.leadership)
    ? rawAnswers.leadership
    : 'shared_hq';
  const delivs = new Set(Array.isArray(rawAnswers.deliverables) ? rawAnswers.deliverables : []);

  // Infer helpful defaults from projectType when deliverables weren't ticked
  if (delivs.size === 0) {
    if (projectType === 'software') ['web_app', 'backend_api', 'ui_design_system'].forEach((d) => delivs.add(d));
    else if (projectType === 'game') ['playable_game', '3d_art_levels', 'ui_design_system', 'audio_post'].forEach((d) => delivs.add(d));
    else if (projectType === 'video') ['promo_video', 'audio_post', 'ui_design_system'].forEach((d) => delivs.add(d));
    else if (projectType === 'design') ['ui_design_system', 'web_app'].forEach((d) => delivs.add(d));
    else ['web_app', 'backend_api', 'ui_design_system', 'playable_game', '3d_art_levels', 'promo_video', 'audio_post'].forEach((d) => delivs.add(d));
  }

  const needSoftware = projectType === 'software' || projectType === 'full_launch' || delivs.has('web_app') || delivs.has('backend_api');
  const needUiUx = projectType === 'design' || projectType === 'full_launch' || delivs.has('ui_design_system');
  const needGame = projectType === 'game' || projectType === 'full_launch' || delivs.has('playable_game') || delivs.has('3d_art_levels');
  const needVideo = projectType === 'video' || projectType === 'full_launch' || delivs.has('promo_video') || delivs.has('audio_post');
  const needSecurity = delivs.has('security_audit');

  const rationale = [];
  if (leadership === 'shared_hq') {
    rationale.push('Shared Product Manager (Elena) and Product Owner (Maya) stay in Software Development HQ to align scope, backlog, and handoffs across every active department.');
  } else if (leadership === 'dept_leads') {
    rationale.push('Shared HQ PM/PO remain active plus extra dedicated department producer/coordinator capacity for cross-studio schedules.');
  } else {
    rationale.push('Minimal leadership mode trims PO overhead so more tokens go straight to builders while keeping optional PM coordination.');
  }

  const departments = [
    {
      id: 'main-hq',
      name: 'Software Development HQ',
      template: 'product_hq',
      purpose: 'Shared PM & PO coordination, architecture, full-stack engineering & QA',
      enabled: true,
      isDefault: true,
      reason: 'Core HQ anchors shared PM/PO leadership and engineering delivery.',
    },
    {
      id: 'ui-ux-studio',
      name: 'UI/UX Design Studio',
      template: 'ui_ux_agency',
      purpose: 'Design systems, brand identity, wireframes & interactive prototypes',
      enabled: needUiUx,
      isDefault: true,
      reason: needUiUx ? 'Enabled for visual craft, tokens, and interface design.' : 'Not required for pure headless/CLI scope — toggle on anytime.',
    },
    {
      id: 'game-dev-studio',
      name: 'Game Development Studio',
      template: 'game_dev_studio',
      purpose: 'Game mechanics, playable gameplay programming & 3D level art',
      enabled: needGame,
      isDefault: true,
      reason: needGame ? 'Enabled for game loop, mechanics, and 3D level production.' : 'Optional for non-game projects — toggle on to prototype playability.',
    },
    {
      id: 'video-dev-studio',
      name: 'Video Development Studio',
      template: 'video_dev_studio',
      purpose: 'Storyboarding, motion/VFX editing, trailers & audio post-production',
      enabled: needVideo,
      isDefault: true,
      reason: needVideo ? 'Enabled for scripts, motion editing, and audio post.' : 'Optional if no trailer/demo video is planned right now.',
    },
  ];

  if (needSecurity) {
    departments.push({
      id: 'security-firm',
      name: 'Security Observatory',
      template: 'security_firm',
      purpose: 'Independent security reviews, threat modeling & compliance audits',
      enabled: true,
      isDefault: false,
      reason: 'Added because Security & QA Audit deliverable was selected.',
    });
    rationale.push('Added Security Observatory on an open plot for independent threat modeling and endpoint verification.');
  }

  if (needGame) rationale.push('Staffed Game Development Studio with Game Designer, Gameplay Programmer, and 3D & Level Artist.');
  if (needVideo) rationale.push('Staffed Video Development Studio with Video Director/Scriptwriter, Motion & VFX Editor, and Sound & Post Producer.');
  if (needUiUx) rationale.push('Staffed UI/UX Design Studio to deliver cohesive design tokens and responsive prototypes.');
  if (needSoftware) rationale.push('Kept Software Development HQ engineers and QA active for architecture, build, and automated checks.');

  const focusCtx = goal ? ` for "${goal.slice(0, 72)}"` : '';
  const agents = [
    // Software Dev HQ (6 core)
    {
      id: 'pm', name: 'Elena', title: 'Product Manager', rolePreset: 'pm', companyId: 'main-hq',
      llmModel: pickModel('lead', budget), brief: `Coordinate roadmap & cross-department goals${focusCtx}`,
      enabled: leadership !== 'minimal' || projectType === 'full_launch',
      isLeadership: true, reason: 'Shared PM aligning all active departments.',
    },
    {
      id: 'po', name: 'Maya', title: 'Product Owner', rolePreset: 'po', companyId: 'main-hq',
      llmModel: pickModel('lead', budget), brief: `Maintain prioritized backlog & acceptance criteria${focusCtx}`,
      enabled: leadership !== 'minimal',
      isLeadership: true, reason: 'Shared PO turning goals into testable Kanban stories.',
    },
    {
      id: 'architect', name: 'Marcus', title: 'Tech Lead / Architect', rolePreset: 'architect', companyId: 'main-hq',
      llmModel: pickModel('architect', budget), brief: `Own system boundaries, APIs & module contracts${focusCtx}`,
      enabled: needSoftware || scope !== 'mvp',
      isLeadership: true, reason: 'Prevents conflicting edits and sets clean module boundaries.',
    },
    {
      id: 'frontend-dev', name: 'Leo', title: 'Frontend Developer', rolePreset: 'frontend-dev', companyId: 'main-hq',
      llmModel: pickModel('builder', budget), brief: `Implement web UI, components & responsive flows${focusCtx}`,
      enabled: delivs.has('web_app') || projectType === 'software' || projectType === 'full_launch' || (projectType === 'design' && scope !== 'mvp'),
      isLeadership: false, reason: 'Builds client-side UI and interactive views.',
    },
    {
      id: 'backend-dev', name: 'Devon', title: 'Backend Developer', rolePreset: 'backend-dev', companyId: 'main-hq',
      llmModel: pickModel('backend', budget), brief: `Build APIs, storage, auth & integrations${focusCtx}`,
      enabled: delivs.has('backend_api') || projectType === 'software' || projectType === 'full_launch',
      isLeadership: false, reason: 'Delivers server logic, data persistence, and APIs.',
    },
    {
      id: 'qa-verifier', name: 'Nora', title: 'QA Verifier', rolePreset: 'qa-verifier', companyId: 'main-hq',
      llmModel: pickModel('lead', budget), brief: `Run tests, browser checks & acceptance sign-off${focusCtx}`,
      enabled: scope !== 'mvp' || projectType === 'software' || projectType === 'full_launch' || needSecurity,
      isLeadership: false, reason: 'Validates every acceptance check before sign-off.',
    },

    // UI/UX Design Studio (3)
    {
      id: 'designer', name: 'Sora', title: 'UI/UX Lead', rolePreset: 'designer', companyId: 'ui-ux-studio',
      llmModel: pickModel('lead', budget), brief: `Define design system, UX flows & visual tokens${focusCtx}`,
      enabled: needUiUx,
      isLeadership: true, reason: 'Leads cohesive UX architecture and visual tokens.',
    },
    {
      id: 'kiki', name: 'Kiki', title: 'Brand & Visual Designer', rolePreset: 'agency-creative', companyId: 'ui-ux-studio',
      llmModel: pickModel('lead', budget), brief: `Craft art direction, palettes & illustration guides${focusCtx}`,
      enabled: needUiUx && (scope !== 'mvp' || projectType === 'design' || projectType === 'full_launch'),
      isLeadership: false, reason: 'Owns moodboards, brand identity, and visual polish.',
    },
    {
      id: 'chihiro', name: 'Chihiro', title: 'Motion & Prototype Designer', rolePreset: 'specialist', companyId: 'ui-ux-studio',
      llmModel: pickModel('builder', budget), brief: `Prototype micro-interactions & transition timing${focusCtx}`,
      enabled: needUiUx && (scope === 'flagship' || projectType === 'design' || projectType === 'full_launch'),
      isLeadership: false, reason: 'Builds click-through prototypes and motion specs.',
    },

    // Game Development Studio (3)
    {
      id: 'game-designer', name: 'Haku', title: 'Game Designer', rolePreset: 'game-designer', companyId: 'game-dev-studio',
      llmModel: pickModel('lead', budget), brief: `Design core loop, progression, balance & level beats${focusCtx}`,
      enabled: needGame,
      isLeadership: true, reason: 'Defines playable game feel, mechanics, and pacing.',
    },
    {
      id: 'gameplay-dev', name: 'Pazu', title: 'Gameplay Programmer', rolePreset: 'gameplay-dev', companyId: 'game-dev-studio',
      llmModel: pickModel('backend', budget), brief: `Code physics, controls, AI states & HUD wiring${focusCtx}`,
      enabled: needGame,
      isLeadership: false, reason: 'Implements playable mechanics and engine scripts.',
    },
    {
      id: 'game-artist', name: 'Mei', title: '3D & Level Artist', rolePreset: 'game-artist', companyId: 'game-dev-studio',
      llmModel: pickModel('builder', budget), brief: `Build stylized 3D props, biomes, lighting & shaders${focusCtx}`,
      enabled: needGame && (delivs.has('3d_art_levels') || scope !== 'mvp' || projectType === 'game' || projectType === 'full_launch'),
      isLeadership: false, reason: 'Delivers environment art, shaders, and level dressing.',
    },

    // Video Development Studio (3)
    {
      id: 'video-director', name: 'Howl', title: 'Video Director & Scriptwriter', rolePreset: 'video-director', companyId: 'video-dev-studio',
      llmModel: pickModel('lead', budget), brief: `Write script, shot list & pacing storyboard${focusCtx}`,
      enabled: needVideo,
      isLeadership: true, reason: 'Owns narrative arc, scripting, and shot direction.',
    },
    {
      id: 'vfx-editor', name: 'Sophie', title: 'Motion & VFX Editor', rolePreset: 'vfx-editor', companyId: 'video-dev-studio',
      llmModel: pickModel('builder', budget), brief: `Assemble timeline cuts, motion graphics & color grade${focusCtx}`,
      enabled: needVideo && (delivs.has('promo_video') || scope !== 'mvp' || projectType === 'video' || projectType === 'full_launch'),
      isLeadership: false, reason: 'Edits footage, transitions, titles, and VFX shots.',
    },
    {
      id: 'sound-producer', name: 'Fio', title: 'Sound & Post Producer', rolePreset: 'sound-producer', companyId: 'video-dev-studio',
      llmModel: pickModel('builder', budget), brief: `Mix voiceover, foley SFX, music stems & final export${focusCtx}`,
      enabled: needVideo && (delivs.has('audio_post') || scope === 'flagship' || projectType === 'video' || projectType === 'full_launch'),
      isLeadership: false, reason: 'Delivers crisp audio mix and final release masters.',
    },
  ];

  // Extra dept producers when user selects dedicated dept_leads mode (cap safely <= 20)
  if (leadership === 'dept_leads') {
    if (needGame) {
      agents.push({
        id: 'game-producer', name: 'San', title: 'Game Producer', rolePreset: 'po', companyId: 'game-dev-studio',
        llmModel: pickModel('lead', budget), brief: `Track milestone builds & playtest gates${focusCtx}`,
        enabled: true, isLeadership: true, reason: 'Dedicated producer requested for Game Dev.',
      });
    }
    if (needVideo) {
      agents.push({
        id: 'video-producer', name: 'Ashitaka', title: 'Post Producer', rolePreset: 'pm', companyId: 'video-dev-studio',
        llmModel: pickModel('lead', budget), brief: `Manage render schedules & deliverable sign-offs${focusCtx}`,
        enabled: true, isLeadership: true, reason: 'Dedicated producer requested for Video Dev.',
      });
    }
  }

  // Optional Security Observatory auditor
  if (needSecurity) {
    agents.push({
      id: 'sec-auditor', name: 'Marco', title: 'Security Auditor', rolePreset: 'qa-verifier', companyId: 'security-firm',
      llmModel: pickModel('architect', budget), brief: `Threat-model endpoints, auth & dependency hygiene${focusCtx}`,
      enabled: true, isLeadership: false, reason: 'Dedicated auditor for Security Observatory.',
    });
  }

  const enabledAgents = agents.filter((a) => a.enabled);
  // Enforce <= 20 cap cleanly
  const trimmedAgents = agents.slice(0, 20);
  const enabledCount = trimmedAgents.filter((a) => a.enabled).length;
  const cost = costTierMeta(enabledCount, budget);

  const pickOwner = (preferred, fallback = 'pm') => {
    for (const id of preferred) {
      if (trimmedAgents.some((a) => a.id === id && a.enabled)) return id;
    }
    return trimmedAgents.find((a) => a.id === fallback && a.enabled)?.id || trimmedAgents.find((a) => a.enabled)?.id || 'pm';
  };

  const stories = [
    {
      id: 'S1',
      title: `Scope PRD, milestones & department handoffs${focusCtx}`,
      status: 'in_progress',
      owner: pickOwner(['pm', 'po', 'architect']),
      companyId: 'main-hq',
      acceptance: ['Clear MVP vs stretch scope', 'Every department has named deliverables'],
    },
    {
      id: 'S2',
      title: 'Architecture boundaries & shared asset contracts',
      status: 'backlog',
      owner: pickOwner(['architect', 'backend-dev', 'gameplay-dev']),
      companyId: 'main-hq',
      acceptance: ['Disjoint file ownership confirmed', 'API/data schemas agreed'],
    },
  ];
  if (needUiUx) {
    stories.push({
      id: `S${stories.length + 1}`,
      title: 'Design system tokens, layouts & interactive prototype',
      status: 'backlog',
      owner: pickOwner(['designer', 'kiki', 'chihiro']),
      companyId: 'ui-ux-studio',
      acceptance: ['Palette & typography tokens locked', 'Key screens approved'],
    });
  }
  if (needSoftware) {
    stories.push({
      id: `S${stories.length + 1}`,
      title: 'Core application implementation & API integration',
      status: 'backlog',
      owner: pickOwner(['frontend-dev', 'backend-dev', 'architect']),
      companyId: 'main-hq',
      acceptance: ['End-to-end happy path works', 'Zero runtime console errors'],
    });
  }
  if (needGame) {
    stories.push({
      id: `S${stories.length + 1}`,
      title: 'Playable core game loop, physics & stylized 3D level',
      status: 'backlog',
      owner: pickOwner(['gameplay-dev', 'game-designer', 'game-artist']),
      companyId: 'game-dev-studio',
      acceptance: ['Playable win/lose loop', 'Level art & lighting pass'],
    });
  }
  if (needVideo) {
    stories.push({
      id: `S${stories.length + 1}`,
      title: 'Script, motion/VFX edit & audio-mixed release master',
      status: 'backlog',
      owner: pickOwner(['video-director', 'vfx-editor', 'sound-producer']),
      companyId: 'video-dev-studio',
      acceptance: ['Shot list approved', 'Exported HD video with balanced audio'],
    });
  }
  if (needSecurity) {
    stories.push({
      id: `S${stories.length + 1}`,
      title: 'Security threat model & endpoint hardening audit',
      status: 'backlog',
      owner: pickOwner(['sec-auditor', 'qa-verifier']),
      companyId: 'security-firm',
      acceptance: ['Auth & input validation verified', 'No high-severity findings'],
    });
  }
  stories.push({
    id: `S${stories.length + 1}`,
    title: 'Full QA sweep & acceptance-criteria sign-off',
    status: 'backlog',
    owner: pickOwner(['qa-verifier', 'po', 'architect']),
    companyId: 'main-hq',
    acceptance: ['All automated tests passing', 'Visual/functional smoke check complete'],
  });

  const activeDepts = departments.filter((d) => d.enabled);
  const projectName = deriveProjectName(goal, projectType);
  const mission = goal || `Coordinate ${activeDepts.map((d) => d.name).join(', ')} with shared HQ leadership.`;

  return {
    projectName,
    mission,
    projectType,
    scope,
    budget,
    leadership,
    summary: `Recommended ${enabledCount} agents across ${activeDepts.length} department(s) (${cost.label}, est. $${cost.estPerSprintUsd}/sprint).`,
    estimatedCostTier: cost.label,
    estimatedSprintCostUsd: cost.estPerSprintUsd,
    totalRecommendedAgents: enabledAgents.length > 20 ? 20 : enabledCount,
    rationale,
    departments,
    agents: trimmedAgents,
    stories,
  };
}
