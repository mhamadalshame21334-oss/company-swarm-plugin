import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  BUILDING_LOCAL_DESKS,
  BUILDING_SLOTS,
  COMPANY_TEMPLATES,
  CORE_ROLES,
  HIRE_ROLE_PRESETS,
  allocateDeskCoords,
  buildingZoneTargets,
  estimateCostUsd,
  normalizeRoleId,
} from './roles.mjs';

export function resolveDataDir(customDir) {
  return customDir || process.env.PLUGIN_DATA || path.join(os.homedir(), '.gemini', 'company-office');
}

function nowIso() {
  return new Date().toISOString();
}

function slugify(str = '') {
  return String(str).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || `co-${Date.now().toString(36)}`;
}

function defaultScreensForRole(rolePreset, title = '') {
  switch (rolePreset) {
    case 'pm':
      return { screenType: 'prd', screenTitle: 'docs/campus-roadmap.md', screenLines: ['# 4-Department Campus PRD', '● Software Dev HQ (Shared PM & PO)', '● UI/UX Design Studio — Tokens & Flows', '● Game Dev Studio — Loop & 3D Levels', '● Video Dev Studio — Trailer & Audio'] };
    case 'po':
      return { screenType: 'prd', screenTitle: 'backlog/sprint-03.md', screenLines: ['Sprint 03 — v2.0 Multi-Dept Campus', '[DONE] S1  6-plot cobblestone village', '[PROG] S2  Smart Grill-Me Staffer', '[PROG] S3  Quick-Fire & Team Manager', '[ QA ] S4  Remote Cloud MCP (/mcp,/sse)', '[BACK] S5  Release .zip bundles (v2.0)'] };
    case 'architect':
      return { screenType: 'code', screenTitle: 'server/mcp-tools.mjs', screenLines: ['export const MCP_TOOLS = [', '  // 10 core + 2 smart staffing tools', '  "company_recommend_staffing",', '  "company_apply_staffing",', ']; // Shared by stdio, HTTP & SSE'] };
    case 'designer':
    case 'agency-creative':
      return { screenType: 'design', screenTitle: 'ui-ux/ghibli-tokens.json', screenLines: ['PALETTE: Studio Ghibli 16-Bit', 'SWATCH #F6F0DF  Parchment Surface', 'SWATCH #44352B  Espresso Ink', 'SWATCH #875A3D  Terracotta Roof', 'SWATCH #596946  Forest Moss'] };
    case 'frontend-dev':
      return { screenType: 'diff', screenTitle: 'public/js/app.js', screenLines: ['+ renderInlineFireButton(rosterRow);', '+ openTeamManagerModal();', '+ openSmartStafferWizard();', '+ openDownloadPlatformModal();'] };
    case 'backend-dev':
      return { screenType: 'code', screenTitle: 'server/office-server.mjs', screenLines: ['POST /mcp           // Streamable HTTP', 'GET  /sse           // Legacy SSE MCP', 'POST /api/staffing/recommend', 'POST /api/staffing/apply', 'POST /api/agents/bulk-fire'] };
    case 'worker':
      return { screenType: 'terminal', screenTitle: 'bash — ghibli-pipeline', screenLines: ['$ blender -b -P blender_build_characters.py', '[blender] Exported 11 smooth Ghibli GLBs', '[blender] 7 NLA clips baked per rig', '$ python3 verify_glb_assets.py', 'ALL 11 GLB rigs PASSED!'] };
    case 'qa-verifier':
      return { screenType: 'qa', screenTitle: 'qa/v2-campus-checks.log', screenLines: ['QA LAB — v2.0 Verification', '[PASS] 11/11 Ghibli GLB rigs valid', '[PASS] 4 default depts / 15 agents', '[PASS] Inline Fire & bulk dismissal', '[RUN ] Remote /mcp Bearer auth check'] };
    case 'game-designer':
      return { screenType: 'design', screenTitle: 'game/core-loop-gdd.md', screenLines: ['# Cozy Village Platformer GDD', 'Loop: Explore -> Collect -> Upgrade', 'Controls: WASD + Jump + Glide', 'Pacing: 3-min discovery arcs', 'Balance: Zero punishing soft-locks'] };
    case 'gameplay-dev':
      return { screenType: 'code', screenTitle: 'game/player_controller.gd', screenLines: ['extends CharacterBody3D', 'const SPEED := 6.5', 'const JUMP_VEL := 9.2', 'func _physics_process(delta):', '  move_and_slide()'] };
    case 'game-artist':
      return { screenType: 'design', screenTitle: 'game/shaders/ghibli_toon.gdshader', screenLines: ['shader_type spatial;', 'uniform vec4 ink_color = #44352B;', 'void light() {', '  float ndl = smoothstep(0.4,0.45,NdotL);', '} // 3-band sunlit cel shading'] };
    case 'video-director':
      return { screenType: 'prd', screenTitle: 'video/trailer-storyboard.md', screenLines: ['# Launch Trailer — 0:45 Cut', '00:00  Sunlit aerial campus flyover', '00:12  Smart Staffer picks 4 depts', '00:24  16-Bit pixel toggle & chat', '00:38  Title card + GitHub Release'] };
    case 'vfx-editor':
      return { screenType: 'diff', screenTitle: 'video/timeline/edit_v04.edl', screenLines: ['[00:00-00:12] SHOT_01  Campus crane', '+ LUT: Ghibli_Warm_Afternoon.cube', '+ TRANS: Soft iris dissolve (12f)', '[00:12-00:24] SHOT_02  HUD callouts', '+ SFX: Chime_Bell_Warm.wav (-6dB)'] };
    case 'sound-producer':
      return { screenType: 'terminal', screenTitle: 'audio/mix-master.log', screenLines: ['STEM 1: Acoustic Guitar   -14.2 LUFS', 'STEM 2: Kalimba Melodies  -16.8 LUFS', 'STEM 3: Foley & Wind      -24.0 LUFS', 'STEM 4: Voiceover Guide   -14.0 LUFS', 'MASTER: 48kHz / 24-bit WAV [READY]'] };
    default:
      return { screenType: 'code', screenTitle: `notes/${slugify(title || 'specialist')}.md`, screenLines: [`# ${title || 'Specialist'} Active Brief`, 'Collaborating across the Ghibli campus.', 'Ready for 1-on-1 desk messages or', 'direct AI swarm tasks!'] };
  }
}

function makeUsage(inputTokens = 0, outputTokens = 0, cacheReadTokens = 0, toolCalls = 0, activeSeconds = 0, idleZeroTokenSeconds = 0, modelName = 'Gemini 4 Hydrogen') {
  const u = { inputTokens, outputTokens, cacheReadTokens, totalTokens: inputTokens + outputTokens + cacheReadTokens, estimatedCostUsd: 0, toolCalls, activeSeconds, idleZeroTokenSeconds };
  u.estimatedCostUsd = estimateCostUsd(modelName, u);
  return u;
}

function buildInitialPlan() {
  return {
    columns: ['backlog', 'in_progress', 'qa', 'done'],
    stories: [
      { id: 'S1', title: '6-plot Ghibli campus with 4 active default departments', status: 'done', owner: 'frontend-dev', companyId: 'main-hq', acceptance: ['Software HQ, UI/UX, Game Dev & Video Dev live', '2 open plots reserved for + Bldg'] },
      { id: 'S2', title: 'Smart Grill-Me Staffer & interactive staffing plan', status: 'in_progress', owner: 'pm', companyId: 'main-hq', acceptance: ['Adaptive interview wizard', 'Editable checkboxes apply live'] },
      { id: 'S3', title: 'Inline Quick-Fire & Manage Team bulk controls', status: 'in_progress', owner: 'frontend-dev', companyId: 'main-hq', acceptance: ['Fire button on every roster row', 'Move building & close department'] },
      { id: 'S4', title: 'UI/UX design tokens, palettes & motion prototypes', status: 'in_progress', owner: 'designer', companyId: 'ui-ux-studio', acceptance: ['Parchment tokens locked', 'Shared across all studios'] },
      { id: 'S5', title: 'Playable core game loop & 3D stylized level blockout', status: 'in_progress', owner: 'game-designer', companyId: 'game-dev-studio', acceptance: ['GDD loop approved', 'Level lighting pass queued'] },
      { id: 'S6', title: 'Launch trailer script, VFX edit & audio mix stems', status: 'qa', owner: 'video-director', companyId: 'video-dev-studio', acceptance: ['Storyboard timed', 'Master audio -14 LUFS'] },
      { id: 'S7', title: 'Remote /mcp + /sse auth & multi-platform .zip release', status: 'backlog', owner: 'qa-verifier', companyId: 'main-hq', acceptance: ['12/12 MCP tools verified', 'Both .zip packs pass integrity test'] },
    ],
  };
}

export class CompanyStateStore extends EventEmitter {
  constructor(dataDir) {
    super();
    this.dataDir = resolveDataDir(dataDir);
    this.stateFile = path.join(this.dataDir, 'state.json');
    this.saveTimer = null;
    this.state = this.createDefaultState();
    this.loadFromDisk();
  }

  createDefaultState() {
    const companies = {
      'main-hq': {
        id: 'main-hq',
        name: 'Software Development HQ',
        purpose: COMPANY_TEMPLATES.product_hq.defaultPurpose,
        template: 'product_hq',
        archStyle: COMPANY_TEMPLATES.product_hq.archStyle,
        plotIndex: 0,
        isDefault: true,
        palette: { ...COMPANY_TEMPLATES.product_hq.palette },
        createdAt: nowIso(),
      },
      'ui-ux-studio': {
        id: 'ui-ux-studio',
        name: 'UI/UX Design Studio',
        purpose: COMPANY_TEMPLATES.ui_ux_agency.defaultPurpose,
        template: 'ui_ux_agency',
        archStyle: COMPANY_TEMPLATES.ui_ux_agency.archStyle,
        plotIndex: 1,
        isDefault: false,
        palette: { ...COMPANY_TEMPLATES.ui_ux_agency.palette },
        createdAt: nowIso(),
      },
      'game-dev-studio': {
        id: 'game-dev-studio',
        name: 'Game Development Studio',
        purpose: COMPANY_TEMPLATES.game_dev_studio.defaultPurpose,
        template: 'game_dev_studio',
        archStyle: COMPANY_TEMPLATES.game_dev_studio.archStyle,
        plotIndex: 2,
        isDefault: false,
        palette: { ...COMPANY_TEMPLATES.game_dev_studio.palette },
        createdAt: nowIso(),
      },
      'video-dev-studio': {
        id: 'video-dev-studio',
        name: 'Video Development Studio',
        purpose: COMPANY_TEMPLATES.video_dev_studio.defaultPurpose,
        template: 'video_dev_studio',
        archStyle: COMPANY_TEMPLATES.video_dev_studio.archStyle,
        plotIndex: 3,
        isDefault: false,
        palette: { ...COMPANY_TEMPLATES.video_dev_studio.palette },
        createdAt: nowIso(),
      },
    };

    const agents = {};
    const directChats = {};
    const pendingDirectives = {};

    CORE_ROLES.forEach((spec, idx) => {
      const screen = defaultScreensForRole(spec.rolePreset, spec.title);
      const status = spec.id === 'pm' || spec.id === 'po' ? 'war_room' : 'working';
      const targetZone = status === 'war_room' ? 'war_room' : 'desk';
      const usage = makeUsage(3200 + idx * 840, 1100 + idx * 340, 6200 + idx * 1200, 4 + idx * 2, 180 + idx * 40, spec.id === 'po' ? 90 : 18, spec.defaultModel);
      agents[spec.id] = {
        id: spec.id,
        name: spec.name,
        title: spec.title,
        department: spec.department,
        rolePreset: spec.rolePreset,
        companyId: spec.companyId,
        accent: spec.accent,
        model: spec.model,
        portrait: spec.portrait,
        desk: spec.desk,
        chair: spec.chair,
        standoff: spec.standoff,
        deskSlot: idx,
        isOverflow: false,
        status,
        targetZone,
        zoneSlot: idx % 6,
        handoffTarget: null,
        currentActivity: spec.defaultActivity,
        spokenStatus: `Right now I'm ${spec.defaultActivity.charAt(0).toLowerCase()}${spec.defaultActivity.slice(1)}.`,
        activeFile: screen.screenTitle,
        screenType: screen.screenType,
        screenTitle: screen.screenTitle,
        screenLines: screen.screenLines,
        llmModel: spec.defaultModel,
        voiceTone: spec.voiceTone,
        brief: spec.defaultActivity,
        stepsCount: 4 + idx * 2,
        usage,
        hiredAt: nowIso(),
        unreadCount: 0,
        lastUpdatedAt: nowIso(),
        recentEvents: [{ ts: nowIso(), kind: 'status', text: `${spec.name} settled in at Software Development HQ` }],
      };
      directChats[spec.id] = [{
        id: randomUUID(),
        sender: 'agent',
        text: `Welcome to **Software Development HQ**! I'm **${spec.name}** (${spec.title}). Ask about my progress, usage, or send me a direct task for our swarm.`,
        deliveryStatus: 'instant',
        ts: nowIso(),
      }];
      pendingDirectives[spec.id] = [];
    });

    const deptSeeds = [
      { companyId: 'ui-ux-studio', plotIndex: 1, templateKey: 'ui_ux_agency', label: 'UI/UX Design Studio' },
      { companyId: 'game-dev-studio', plotIndex: 2, templateKey: 'game_dev_studio', label: 'Game Development Studio' },
      { companyId: 'video-dev-studio', plotIndex: 3, templateKey: 'video_dev_studio', label: 'Video Development Studio' },
    ];

    for (const seed of deptSeeds) {
      const plot = BUILDING_SLOTS[seed.plotIndex];
      COMPANY_TEMPLATES[seed.templateKey].starterTeam.forEach((m, idx) => {
        const id = m.id || slugify(m.name);
        const preset = HIRE_ROLE_PRESETS[m.rolePreset] || HIRE_ROLE_PRESETS.specialist;
        const coords = allocateDeskCoords(plot, idx);
        const screen = defaultScreensForRole(m.rolePreset, m.title);
        const isIdle = seed.companyId === 'ui-ux-studio' && idx === 2;
        const usage = makeUsage(2200 + idx * 650, 840 + idx * 260, 3800 + idx * 800, 3 + idx, 120 + idx * 30, isIdle ? 110 : 15, m.llmModel);
        agents[id] = {
          id,
          name: m.name,
          title: m.title,
          department: m.department,
          rolePreset: m.rolePreset,
          companyId: seed.companyId,
          accent: preset.accent,
          model: preset.model,
          portrait: preset.portrait,
          desk: coords.desk,
          chair: coords.chair,
          standoff: coords.standoff,
          deskSlot: coords.deskSlot,
          isOverflow: false,
          status: isIdle ? 'waiting' : 'working',
          targetZone: isIdle ? 'lounge' : 'desk',
          zoneSlot: idx % 6,
          handoffTarget: null,
          currentActivity: m.activity,
          spokenStatus: `At ${seed.label}, I'm ${m.activity.charAt(0).toLowerCase()}${m.activity.slice(1)}.`,
          activeFile: screen.screenTitle,
          screenType: screen.screenType,
          screenTitle: screen.screenTitle,
          screenLines: screen.screenLines,
          llmModel: m.llmModel,
          voiceTone: 'creative, focused, collaborative',
          brief: m.activity,
          stepsCount: 3 + idx,
          usage,
          hiredAt: nowIso(),
          unreadCount: 0,
          lastUpdatedAt: nowIso(),
          recentEvents: [{ ts: nowIso(), kind: 'status', text: `${m.name} joined ${seed.label}` }],
        };
        directChats[id] = [{
          id: randomUUID(),
          sender: 'agent',
          text: `Hello from **${seed.label}**! I'm **${m.name}** (${m.title}). Ask about my work, token spend, or send me a direct task!`,
          deliveryStatus: 'instant',
          ts: nowIso(),
        }];
        pendingDirectives[id] = [];
      });
    }

    return {
      version: 3,
      mode: 'demo',
      lighting: 'day',
      serverHealth: 'ok',
      project: {
        name: 'Ghibli 4-Dept Campus',
        workspacePath: process.cwd(),
        mission: 'Coordinate Software Dev HQ (shared PM & PO), UI/UX Design Studio, Game Dev Studio, and Video Dev Studio with Smart Staffing & Remote MCP.',
        phase: 'Wave 2: 4 Departments Active',
        updatedAt: nowIso(),
      },
      companies,
      plan: buildInitialPlan(),
      agents,
      archivedUsage: [],
      boardMessages: [
        { id: randomUUID(), from: 'pm', to: 'designer', text: '@designer Sharing v2.0 brief across the plaza — tokens ready for Software, Game & Video?', ts: nowIso() },
        { id: randomUUID(), from: 'game-designer', to: 'gameplay-dev', text: '@gameplay-dev Core loop GDD synced — ready to wire physics & controls!', ts: nowIso() },
        { id: randomUUID(), from: 'video-director', to: 'vfx-editor', text: '@vfx-editor 45s trailer storyboard locked — ready for timeline cuts!', ts: nowIso() },
      ],
      directChats,
      pendingDirectives,
      maxWorkers: 20,
    };
  }

  loadFromDisk() {
    try {
      if (!fs.existsSync(this.stateFile)) return;
      const raw = JSON.parse(fs.readFileSync(this.stateFile, 'utf8'));
      if (raw && raw.version === 3 && raw.companies && raw.agents && raw.plan) {
        this.state = { ...this.createDefaultState(), ...raw };
      }
    } catch {
      // Keep clean default state
    }
  }

  scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 180);
  }

  saveNow() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tmp = `${this.stateFile}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, this.stateFile);
    } catch {
      try {
        fs.mkdirSync(this.dataDir, { recursive: true });
        fs.writeFileSync(this.stateFile, JSON.stringify(this.state, null, 2), 'utf8');
      } catch {
        // Non-fatal in read-only sandboxes
      }
    }
  }

  getUsageReport() {
    const byCompany = {};
    for (const co of Object.values(this.state.companies)) {
      byCompany[co.id] = {
        companyId: co.id,
        companyName: co.name,
        purpose: co.purpose,
        accent: co.palette?.accent || '#d98a2b',
        activeAgents: 0,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
        toolCalls: 0,
        activeSeconds: 0,
        idleZeroTokenSeconds: 0,
      };
    }

    const activeRows = [];
    for (const ag of Object.values(this.state.agents)) {
      const u = ag.usage || makeUsage(0, 0, 0, 0, 0, 0, ag.llmModel);
      const row = {
        id: ag.id,
        name: ag.name,
        title: ag.title,
        companyId: ag.companyId,
        companyName: this.state.companies[ag.companyId]?.name || ag.companyId,
        llmModel: ag.llmModel,
        status: ag.status,
        portrait: ag.portrait,
        archived: false,
        ...u,
      };
      activeRows.push(row);
      const bucket = byCompany[ag.companyId];
      if (bucket) {
        bucket.activeAgents += 1;
        bucket.inputTokens += u.inputTokens || 0;
        bucket.outputTokens += u.outputTokens || 0;
        bucket.cacheReadTokens += u.cacheReadTokens || 0;
        bucket.totalTokens += u.totalTokens || 0;
        bucket.estimatedCostUsd += u.estimatedCostUsd || 0;
        bucket.toolCalls += u.toolCalls || 0;
        bucket.activeSeconds += u.activeSeconds || 0;
        bucket.idleZeroTokenSeconds += u.idleZeroTokenSeconds || 0;
      }
    }

    for (const arch of this.state.archivedUsage || []) {
      const bucket = byCompany[arch.companyId];
      if (bucket) {
        bucket.inputTokens += arch.inputTokens || 0;
        bucket.outputTokens += arch.outputTokens || 0;
        bucket.cacheReadTokens += arch.cacheReadTokens || 0;
        bucket.totalTokens += arch.totalTokens || 0;
        bucket.estimatedCostUsd += arch.estimatedCostUsd || 0;
        bucket.toolCalls += arch.toolCalls || 0;
        bucket.activeSeconds += arch.activeSeconds || 0;
        bucket.idleZeroTokenSeconds += arch.idleZeroTokenSeconds || 0;
      }
    }

    const companies = Object.values(byCompany).map((b) => ({
      ...b,
      estimatedCostUsd: Number(b.estimatedCostUsd.toFixed(4)),
    }));
    const totals = companies.reduce(
      (acc, c) => ({
        inputTokens: acc.inputTokens + c.inputTokens,
        outputTokens: acc.outputTokens + c.outputTokens,
        cacheReadTokens: acc.cacheReadTokens + c.cacheReadTokens,
        totalTokens: acc.totalTokens + c.totalTokens,
        estimatedCostUsd: acc.estimatedCostUsd + c.estimatedCostUsd,
        toolCalls: acc.toolCalls + c.toolCalls,
        activeSeconds: acc.activeSeconds + c.activeSeconds,
        idleZeroTokenSeconds: acc.idleZeroTokenSeconds + c.idleZeroTokenSeconds,
      }),
      { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0, estimatedCostUsd: 0, toolCalls: 0, activeSeconds: 0, idleZeroTokenSeconds: 0 },
    );
    totals.estimatedCostUsd = Number(totals.estimatedCostUsd.toFixed(4));

    const allAgents = [
      ...activeRows.sort((a, b) => b.totalTokens - a.totalTokens),
      ...(this.state.archivedUsage || []).map((a) => ({ ...a, archived: true })),
    ];

    return { totals, companies, agents: allAgents };
  }

  getSnapshot() {
    const agentList = Object.values(this.state.agents);
    const usage = this.getUsageReport();
    const companyZoneTargets = {};
    for (const co of Object.values(this.state.companies)) {
      const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
      companyZoneTargets[co.id] = buildingZoneTargets(plot);
    }
    return {
      ...this.state,
      stats: {
        totalAgents: agentList.length,
        totalCompanies: Object.keys(this.state.companies).length,
        workingCount: agentList.filter((a) => ['working', 'thinking', 'handoff'].includes(a.status)).length,
        warRoomCount: agentList.filter((a) => a.status === 'war_room' || a.targetZone === 'war_room').length,
        loungeCount: agentList.filter((a) => a.status === 'waiting' || a.targetZone === 'lounge').length,
        storiesDone: this.state.plan.stories.filter((s) => s.status === 'done').length,
        storiesTotal: this.state.plan.stories.length,
        pendingDirectivesTotal: Object.values(this.state.pendingDirectives).reduce(
          (sum, list) => sum + list.filter((d) => d.status === 'queued').length,
          0,
        ),
        totalTokens: usage.totals.totalTokens,
        estimatedCostUsd: usage.totals.estimatedCostUsd,
      },
      usageSummary: usage.totals,
      buildingSlots: BUILDING_SLOTS,
      companyTemplates: COMPANY_TEMPLATES,
      rolePresets: HIRE_ROLE_PRESETS,
      companyZoneTargets,
      zoneTargets: companyZoneTargets['main-hq'] || buildingZoneTargets(BUILDING_SLOTS[0]),
    };
  }

  recordUsage(rawAgentId, delta = {}) {
    const id = normalizeRoleId(rawAgentId);
    const ag = this.state.agents[id];
    if (!ag) return null;
    if (!ag.usage) ag.usage = makeUsage(0, 0, 0, 0, 0, 0, ag.llmModel);
    ag.usage.inputTokens += Number(delta.inputTokens || 0);
    ag.usage.outputTokens += Number(delta.outputTokens || 0);
    ag.usage.cacheReadTokens += Number(delta.cacheReadTokens || 0);
    ag.usage.totalTokens = ag.usage.inputTokens + ag.usage.outputTokens + ag.usage.cacheReadTokens;
    ag.usage.toolCalls += Number(delta.toolCalls || 0);
    ag.usage.activeSeconds += Number(delta.activeSeconds || 0);
    ag.usage.idleZeroTokenSeconds += Number(delta.idleZeroTokenSeconds || 0);
    ag.usage.estimatedCostUsd = estimateCostUsd(ag.llmModel, ag.usage);
    this.emitEvent('usage:update', { agentId: id, usage: ag.usage, totals: this.getUsageReport().totals });
    this.scheduleSave();
    return ag.usage;
  }

  createCompany({ name, purpose, template = 'custom', accentColor = null, spawnStarterTeam = true, forcedId = null } = {}) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Company name is required');
    const tpl = COMPANY_TEMPLATES[template] || COMPANY_TEMPLATES.custom;
    let id = forcedId ? slugify(forcedId) : slugify(cleanName);
    if (this.state.companies[id]) id = `${id}-${Date.now().toString(36).slice(-3)}`;

    // Pick first open campus plot index (0..5)
    const used = new Set(Object.values(this.state.companies).map((c) => c.plotIndex));
    const plotIndex = BUILDING_SLOTS.map((s) => s.index).find((i) => !used.has(i));
    if (plotIndex === undefined) {
      throw new Error('All 6 campus plots are occupied. Close a department building before adding another.');
    }

    const palette = { ...tpl.palette };
    if (accentColor && /^#[0-9a-f]{6}$/i.test(accentColor)) {
      palette.accent = accentColor;
      palette.roof = accentColor;
    }

    const company = {
      id,
      name: cleanName.slice(0, 48),
      purpose: String(purpose || tpl.defaultPurpose).slice(0, 140),
      template: tpl.id,
      archStyle: tpl.archStyle,
      plotIndex,
      isDefault: false,
      palette,
      createdAt: nowIso(),
    };
    this.state.companies[id] = company;
    this.emitEvent('company:created', { company });

    const spawned = [];
    if (spawnStarterTeam && tpl.starterTeam?.length) {
      for (const m of tpl.starterTeam) {
        if (Object.keys(this.state.agents).length >= this.state.maxWorkers) break;
        spawned.push(this.hireAgent({
          forcedId: m.id || null,
          name: m.name,
          title: m.title,
          rolePreset: m.rolePreset,
          companyId: id,
          llmModel: m.llmModel,
          brief: m.activity,
        }));
      }
    }

    this.postBoardMessage({
      from: spawned[0]?.id || 'pm',
      text: `🏢 New building opened on Plot #${plotIndex + 1}: **${company.name}** — ${company.purpose}`,
      triggerHandoff: false,
    });
    this.scheduleSave();
    return { company, spawnedAgents: spawned };
  }

  deleteCompany(companyId) {
    const co = this.state.companies[companyId];
    if (!co) throw new Error(`Company not found: ${companyId}`);
    if (co.isDefault) throw new Error('Cannot remove Software Development HQ');

    // Archive and fire all agents stationed inside this building
    const members = Object.values(this.state.agents).filter((a) => a.companyId === companyId);
    for (const m of members) {
      this.fireAgent(m.id, { reason: `Department ${co.name} closed` });
    }
    delete this.state.companies[companyId];
    this.emitEvent('company:removed', { companyId });
    this.scheduleSave();
    return { removed: true, companyId, archivedAgents: members.length };
  }

  hireAgent({ name, title, rolePreset = 'specialist', companyId = 'main-hq', llmModel, brief, forcedId = null } = {}) {
    if (Object.keys(this.state.agents).length >= this.state.maxWorkers) {
      throw new Error(`Campus limit reached (${this.state.maxWorkers} active agents). Fire an agent to free a seat.`);
    }
    const co = this.state.companies[companyId] || this.state.companies['main-hq'];
    const preset = HIRE_ROLE_PRESETS[rolePreset] || HIRE_ROLE_PRESETS.specialist;
    const cleanName = String(name || preset.label.split(' ')[0]).trim().slice(0, 28);
    let id = forcedId ? slugify(forcedId) : slugify(cleanName);
    if (this.state.agents[id]) id = `${id}-${Math.random().toString(36).slice(2, 5)}`;

    const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
    const usedSlots = new Set(
      Object.values(this.state.agents).filter((a) => a.companyId === co.id).map((a) => a.deskSlot),
    );
    let freeSlot = 0;
    while (usedSlots.has(freeSlot) && freeSlot < BUILDING_LOCAL_DESKS.length) freeSlot++;
    const coords = allocateDeskCoords(plot, freeSlot);
    const chosenModel = llmModel || preset.defaultModel;
    const cleanTitle = String(title || preset.label).slice(0, 44);
    const cleanBrief = String(brief || `Active specialist inside ${co.name}`).slice(0, 180);
    const screen = defaultScreensForRole(rolePreset, cleanTitle);

    const agent = {
      id,
      name: cleanName,
      title: cleanTitle,
      department: preset.department,
      rolePreset,
      companyId: co.id,
      accent: preset.accent,
      model: preset.model,
      portrait: preset.portrait,
      desk: coords.desk,
      chair: coords.chair,
      standoff: coords.standoff,
      deskSlot: coords.deskSlot,
      isOverflow: true,
      status: 'working',
      targetZone: 'desk',
      zoneSlot: freeSlot % 6,
      handoffTarget: null,
      currentActivity: cleanBrief,
      spokenStatus: `Hi! I just deployed to **${co.name}** as ${cleanTitle}. My focus: ${cleanBrief}.`,
      activeFile: screen.screenTitle,
      screenType: screen.screenType,
      screenTitle: screen.screenTitle,
      screenLines: screen.screenLines,
      llmModel: chosenModel,
      voiceTone: 'enthusiastic, capable, collaborative',
      brief: cleanBrief,
      stepsCount: 1,
      usage: makeUsage(120, 45, 0, 1, 5, 0, chosenModel),
      hiredAt: nowIso(),
      unreadCount: 0,
      lastUpdatedAt: nowIso(),
      recentEvents: [{ ts: nowIso(), kind: 'status', text: `${cleanName} deployed to ${co.name} (${cleanTitle})` }],
    };

    this.state.agents[id] = agent;
    this.state.directChats[id] = [{
      id: randomUUID(),
      sender: 'agent',
      text: `Hi! I'm **${cleanName}** (${cleanTitle}), newly deployed to **${co.name}**. Ask what I'm doing or assign me a task anytime!`,
      deliveryStatus: 'instant',
      ts: nowIso(),
    }];
    this.state.pendingDirectives[id] = [];

    this.emitEvent('agent:spawn', { agent });
    this.postBoardMessage({ from: id, text: `✨ Deployed @${id} (${cleanTitle}) into ${co.name}.`, triggerHandoff: false });
    this.scheduleSave();
    return agent;
  }

  moveAgent(rawId, targetCompanyId) {
    const id = this.state.agents[rawId] ? rawId : normalizeRoleId(rawId);
    const ag = this.state.agents[id];
    if (!ag) throw new Error(`Agent not found: ${rawId}`);
    const co = this.state.companies[targetCompanyId];
    if (!co) throw new Error(`Target department not found: ${targetCompanyId}`);
    if (ag.companyId === co.id) return ag;

    const plot = BUILDING_SLOTS[co.plotIndex % BUILDING_SLOTS.length];
    const usedSlots = new Set(
      Object.values(this.state.agents).filter((a) => a.companyId === co.id && a.id !== id).map((a) => a.deskSlot),
    );
    let freeSlot = 0;
    while (usedSlots.has(freeSlot) && freeSlot < BUILDING_LOCAL_DESKS.length) freeSlot++;
    const coords = allocateDeskCoords(plot, freeSlot);

    const prevCoName = this.state.companies[ag.companyId]?.name || ag.companyId;
    ag.companyId = co.id;
    ag.desk = coords.desk;
    ag.chair = coords.chair;
    ag.standoff = coords.standoff;
    ag.deskSlot = coords.deskSlot;
    ag.targetZone = 'desk';
    ag.zoneSlot = freeSlot % 6;
    ag.lastUpdatedAt = nowIso();
    ag.recentEvents.unshift({ ts: ag.lastUpdatedAt, kind: 'move', text: `Moved from ${prevCoName} to ${co.name}` });
    if (ag.recentEvents.length > 24) ag.recentEvents.length = 24;

    this.emitEvent('agent:update', { agent: ag, serverHealth: this.state.serverHealth });
    this.postBoardMessage({ from: id, text: `🚶 Transferred from ${prevCoName} to **${co.name}**.`, triggerHandoff: false });
    this.scheduleSave();
    return ag;
  }

  fireAgent(rawId, { reason = 'Dismissed by user' } = {}) {
    const id = this.state.agents[rawId] ? rawId : normalizeRoleId(rawId);
    const ag = this.state.agents[id];
    if (!ag) throw new Error(`Agent not found: ${rawId}`);
    const u = ag.usage || makeUsage(0, 0, 0, 0, 0, 0, ag.llmModel);
    const archivedRecord = {
      id: ag.id,
      name: ag.name,
      title: ag.title,
      companyId: ag.companyId,
      companyName: this.state.companies[ag.companyId]?.name || ag.companyId,
      llmModel: ag.llmModel,
      status: 'fired',
      portrait: ag.portrait,
      firedAt: nowIso(),
      reason,
      ...u,
    };
    if (!Array.isArray(this.state.archivedUsage)) this.state.archivedUsage = [];
    this.state.archivedUsage.unshift(archivedRecord);
    if (this.state.archivedUsage.length > 50) this.state.archivedUsage.length = 50;

    delete this.state.agents[id];
    delete this.state.pendingDirectives[id];
    this.emitEvent('agent:remove', { agentId: id, archivedRecord });
    const poster = this.state.agents.pm ? 'pm' : 'system';
    this.postBoardMessage({ from: poster, text: `🔥 Dismissed ${ag.name} (${ag.title}) — final usage archived (${u.totalTokens.toLocaleString()} tok, $${u.estimatedCostUsd.toFixed(4)}).`, triggerHandoff: false });
    this.scheduleSave();
    return { fired: true, agentId: id, archivedRecord };
  }

  bulkFireAgents(agentIds = [], reason = 'Bulk dismissed from Team Manager') {
    const list = Array.isArray(agentIds) ? agentIds : [];
    const fired = [];
    for (const rawId of list) {
      if (this.state.agents[rawId] || this.state.agents[normalizeRoleId(rawId)]) {
        fired.push(this.fireAgent(rawId, { reason }));
      }
    }
    return { firedCount: fired.length, fired };
  }

  applyStaffingPlan(plan = {}) {
    const depts = Array.isArray(plan.departments) ? plan.departments : [];
    const targetAgents = Array.isArray(plan.agents) ? plan.agents : [];
    const closeDisabled = plan.closeDisabledDepartments !== false;

    const hired = [];
    const fired = [];

    // 1. Open enabled departments (if missing and a plot is open)
    const enabledDeptIds = new Set(['main-hq']);
    for (const d of depts) {
      const deptId = d.id || slugify(d.name || d.template || 'dept');
      if (d.enabled === false) {
        if (closeDisabled && deptId !== 'main-hq' && this.state.companies[deptId] && !this.state.companies[deptId].isDefault) {
          this.deleteCompany(deptId);
        }
        continue;
      }
      enabledDeptIds.add(deptId);
      if (!this.state.companies[deptId]) {
        const usedPlots = new Set(Object.values(this.state.companies).map((c) => c.plotIndex));
        if (usedPlots.size < BUILDING_SLOTS.length) {
          this.createCompany({
            forcedId: deptId,
            name: d.name || COMPANY_TEMPLATES[d.template]?.label || deptId,
            purpose: d.purpose,
            template: d.template || 'custom',
            spawnStarterTeam: false,
          });
        }
      }
    }

    // 2. Build enabled agent list capped at maxWorkers
    const enabledRoster = targetAgents
      .filter((a) => a.enabled !== false && enabledDeptIds.has(a.companyId || 'main-hq'))
      .slice(0, this.state.maxWorkers);
    const keepIds = new Set(enabledRoster.map((a) => slugify(a.id || a.name)));

    // 3. Fire excess agents not in the target plan (archiving usage cleanly)
    for (const existingId of Object.keys(this.state.agents)) {
      if (!keepIds.has(existingId)) {
        const res = this.fireAgent(existingId, { reason: 'Trimmed by Smart Staffing Plan' });
        fired.push(res.agentId);
      }
    }

    // 4. Keep/update matching agents or hire missing ones
    for (const spec of enabledRoster) {
      const id = slugify(spec.id || spec.name);
      const targetCoId = this.state.companies[spec.companyId] ? spec.companyId : 'main-hq';
      if (this.state.agents[id]) {
        const ag = this.state.agents[id];
        if (ag.companyId !== targetCoId) this.moveAgent(id, targetCoId);
        if (spec.llmModel) ag.llmModel = spec.llmModel;
        if (spec.title) ag.title = String(spec.title).slice(0, 44);
        if (spec.brief) {
          ag.brief = String(spec.brief).slice(0, 180);
          ag.currentActivity = ag.brief;
        }
        if (ag.usage) ag.usage.estimatedCostUsd = estimateCostUsd(ag.llmModel, ag.usage);
        ag.lastUpdatedAt = nowIso();
      } else if (Object.keys(this.state.agents).length < this.state.maxWorkers) {
        const created = this.hireAgent({
          forcedId: id,
          name: spec.name,
          title: spec.title,
          rolePreset: spec.rolePreset || 'specialist',
          companyId: targetCoId,
          llmModel: spec.llmModel,
          brief: spec.brief,
        });
        hired.push(created.id);
      }
    }

    // 5. Sync project & Kanban stories
    if (plan.projectName || plan.mission || (Array.isArray(plan.stories) && plan.stories.length)) {
      this.syncPlan({
        name: plan.projectName || this.state.project.name,
        mission: plan.mission || this.state.project.mission,
        phase: `Smart Plan Applied — ${Object.keys(this.state.agents).length} Agents`,
        stories: plan.stories,
        live: false,
      });
    }

    const snapshot = this.getSnapshot();
    this.emitEvent('state:reset', { snapshot });
    this.postBoardMessage({
      from: this.state.agents.pm ? 'pm' : (Object.keys(this.state.agents)[0] || 'system'),
      text: `🧠 Smart Staffing Plan applied: ${Object.keys(this.state.companies).length} active department(s), ${Object.keys(this.state.agents).length} active agent(s) (+${hired.length} hired, -${fired.length} archived).`,
      triggerHandoff: false,
    });
    this.scheduleSave();
    return {
      applied: true,
      activeCompanies: Object.keys(this.state.companies).length,
      activeAgents: Object.keys(this.state.agents).length,
      hired,
      fired,
      snapshot,
    };
  }

  ensureAgent(rawId, meta = {}) {
    const id = normalizeRoleId(rawId);
    if (this.state.agents[id]) return this.state.agents[id];
    return this.hireAgent({
      name: meta.name || id.toUpperCase(),
      title: meta.title || 'Swarm Developer',
      rolePreset: meta.rolePreset || 'overflow-dev',
      companyId: meta.companyId || 'main-hq',
      llmModel: meta.model || meta.llmModel,
      brief: meta.brief || 'Executing elastic swarm workstream',
    });
  }

  removeOverflowAgent(rawId) {
    const id = normalizeRoleId(rawId);
    if (!this.state.agents[id]?.isOverflow) return false;
    this.fireAgent(id, { reason: 'Elastic slice completed' });
    return true;
  }

  setMode(mode) {
    if (this.state.mode === mode) return;
    this.state.mode = mode;
    this.emitEvent('mode:change', { mode });
    this.scheduleSave();
  }

  setLighting(lighting) {
    if (!['day', 'golden', 'night'].includes(lighting)) return;
    this.state.lighting = lighting;
    this.emitEvent('lighting:change', { lighting });
    this.scheduleSave();
  }

  syncPlan({ name, mission, phase, workspacePath, stories, live = false } = {}) {
    if (live) this.setMode('live');
    if (name) this.state.project.name = String(name).slice(0, 90);
    if (mission) this.state.project.mission = String(mission).slice(0, 320);
    if (phase) this.state.project.phase = String(phase).slice(0, 90);
    if (workspacePath) this.state.project.workspacePath = String(workspacePath);
    this.state.project.updatedAt = nowIso();
    if (Array.isArray(stories) && stories.length > 0) {
      this.state.plan.stories = stories.slice(0, 40).map((s, idx) => ({
        id: String(s.id || `S${idx + 1}`).slice(0, 12),
        title: String(s.title || 'Untitled story').slice(0, 120),
        status: ['backlog', 'in_progress', 'qa', 'done'].includes(s.status) ? s.status : 'backlog',
        owner: normalizeRoleId(s.owner || 'worker'),
        companyId: s.companyId || 'main-hq',
        acceptance: Array.isArray(s.acceptance) ? s.acceptance.slice(0, 6).map(String) : [],
      }));
    }
    this.recomputeServerHealth();
    this.emitEvent('plan:sync', { project: this.state.project, plan: this.state.plan, serverHealth: this.state.serverHealth });
    this.scheduleSave();
    return { project: this.state.project, plan: this.state.plan };
  }

  updateAgent(rawId, patch = {}, { live = false } = {}) {
    if (live) this.setMode('live');
    const agent = this.ensureAgent(rawId, patch);
    if (patch.status && ['working', 'thinking', 'walking', 'war_room', 'handoff', 'waiting', 'error'].includes(patch.status)) {
      agent.status = patch.status;
    }
    if (patch.targetZone && ['desk', 'war_room', 'lounge', 'handoff'].includes(patch.targetZone)) {
      agent.targetZone = patch.targetZone;
    } else if (patch.status === 'war_room') {
      agent.targetZone = 'war_room';
    } else if (patch.status === 'waiting') {
      agent.targetZone = 'lounge';
    } else if (patch.status === 'working' || patch.status === 'thinking') {
      agent.targetZone = 'desk';
    }
    if (patch.currentActivity) {
      agent.currentActivity = String(patch.currentActivity).slice(0, 180);
      if (!patch.spokenStatus) {
        agent.spokenStatus = `Right now I'm ${agent.currentActivity.charAt(0).toLowerCase()}${agent.currentActivity.slice(1)}.`;
      }
    }
    if (patch.spokenStatus) agent.spokenStatus = String(patch.spokenStatus).slice(0, 320);
    if (patch.activeFile) {
      agent.activeFile = String(patch.activeFile).slice(0, 180);
      agent.screenTitle = agent.activeFile;
    }
    if (patch.screenType && ['code', 'diff', 'terminal', 'prd', 'design', 'qa'].includes(patch.screenType)) {
      agent.screenType = patch.screenType;
    }
    if (patch.screenTitle) agent.screenTitle = String(patch.screenTitle).slice(0, 140);
    if (Array.isArray(patch.screenLines)) agent.screenLines = patch.screenLines.slice(0, 28).map((l) => String(l).slice(0, 140));
    if (patch.llmModel) {
      agent.llmModel = String(patch.llmModel).slice(0, 40);
      if (agent.usage) agent.usage.estimatedCostUsd = estimateCostUsd(agent.llmModel, agent.usage);
    }
    if (typeof patch.incrementStep === 'number' && patch.incrementStep > 0) {
      agent.stepsCount += patch.incrementStep;
      this.recordUsage(agent.id, {
        inputTokens: 640 * patch.incrementStep,
        outputTokens: 210 * patch.incrementStep,
        cacheReadTokens: 1200 * patch.incrementStep,
        toolCalls: patch.incrementStep,
        activeSeconds: 18 * patch.incrementStep,
      });
    } else if (agent.status === 'waiting') {
      this.recordUsage(agent.id, { idleZeroTokenSeconds: 10 });
    }

    agent.lastUpdatedAt = nowIso();
    const eventText = patch.eventText || patch.currentActivity;
    if (eventText) {
      agent.recentEvents.unshift({ ts: agent.lastUpdatedAt, kind: agent.status, text: String(eventText).slice(0, 200) });
      if (agent.recentEvents.length > 24) agent.recentEvents.length = 24;
    }
    this.recomputeServerHealth();
    this.emitEvent('agent:update', { agent, serverHealth: this.state.serverHealth });
    this.scheduleSave();
    return agent;
  }

  postBoardMessage({ from, to = null, text, triggerHandoff = true, live = false }) {
    if (live) this.setMode('live');
    const fromId = normalizeRoleId(from);
    const toId = to ? normalizeRoleId(to) : null;
    const msg = { id: randomUUID(), from: fromId, to: toId, text: String(text || '').slice(0, 320), ts: nowIso() };
    this.state.boardMessages.unshift(msg);
    if (this.state.boardMessages.length > 60) this.state.boardMessages.length = 60;
    this.emitEvent('board:post', { message: msg });
    if (triggerHandoff && toId && toId !== fromId && this.state.agents[toId] && this.state.agents[fromId]) {
      this.emitEvent('agent:handoff', { from: fromId, to: toId, text: msg.text });
    }
    this.scheduleSave();
    return msg;
  }

  appendChatMessage(rawAgentId, { sender, text, deliveryStatus = 'instant', directiveId = null }) {
    const id = normalizeRoleId(rawAgentId);
    const ag = this.state.agents[id];
    if (!ag) throw new Error(`Agent not found: ${rawAgentId}`);
    if (!this.state.directChats[id]) this.state.directChats[id] = [];
    const entry = { id: randomUUID(), sender, text: String(text || '').slice(0, 1200), deliveryStatus, directiveId, ts: nowIso() };
    this.state.directChats[id].push(entry);
    if (this.state.directChats[id].length > 80) this.state.directChats[id] = this.state.directChats[id].slice(-80);
    if (sender === 'agent') {
      ag.unreadCount = (ag.unreadCount || 0) + 1;
      if (deliveryStatus === 'instant') {
        this.recordUsage(id, { inputTokens: 180, outputTokens: 85, activeSeconds: 2 });
      }
    }
    this.emitEvent('chat:message', { agentId: id, message: entry });
    this.scheduleSave();
    return entry;
  }

  clearUnread(rawAgentId) {
    const id = normalizeRoleId(rawAgentId);
    if (this.state.agents[id]) {
      this.state.agents[id].unreadCount = 0;
      this.scheduleSave();
    }
  }

  queueDirective(rawAgentId, text) {
    const id = normalizeRoleId(rawAgentId);
    if (!this.state.agents[id]) throw new Error(`Agent not found: ${rawAgentId}`);
    if (!this.state.pendingDirectives[id]) this.state.pendingDirectives[id] = [];
    const directive = { id: `dir-${randomUUID().slice(0, 8)}`, agentId: id, text: String(text || '').slice(0, 1000), status: 'queued', createdAt: nowIso(), pickedUpAt: null, repliedAt: null, reply: null };
    this.state.pendingDirectives[id].push(directive);
    this.emitEvent('directive:queued', { agentId: id, directive });
    this.scheduleSave();
    return directive;
  }

  pollDirectives(rawAgentId = '*') {
    const targetAll = !rawAgentId || rawAgentId === '*';
    const picked = [];
    const keys = targetAll ? Object.keys(this.state.pendingDirectives) : [normalizeRoleId(rawAgentId)];
    for (const k of keys) {
      for (const d of this.state.pendingDirectives[k] || []) {
        if (d.status === 'queued') {
          d.status = 'picked_up';
          d.pickedUpAt = nowIso();
          picked.push({ ...d });
          const msg = (this.state.directChats[k] || []).find((m) => m.directiveId === d.id);
          if (msg) msg.deliveryStatus = 'picked_up';
        }
      }
    }
    if (picked.length > 0) {
      this.emitEvent('directive:polled', { directives: picked });
      this.scheduleSave();
    }
    return picked;
  }

  replyDirective(rawAgentId, directiveId, replyText) {
    const id = normalizeRoleId(rawAgentId);
    let found = (this.state.pendingDirectives[id] || []).find((d) => d.id === directiveId);
    if (!found && directiveId) {
      for (const arr of Object.values(this.state.pendingDirectives)) {
        const hit = arr.find((d) => d.id === directiveId);
        if (hit) { found = hit; break; }
      }
    }
    const targetId = found ? found.agentId : id;
    if (found) {
      found.status = 'replied';
      found.repliedAt = nowIso();
      found.reply = String(replyText || '');
      const umsg = (this.state.directChats[targetId] || []).find((m) => m.directiveId === found.id);
      if (umsg) umsg.deliveryStatus = 'replied';
    }
    const agentMsg = this.appendChatMessage(targetId, {
      sender: 'agent',
      text: String(replyText || 'Done — directive executed.'),
      deliveryStatus: 'replied',
      directiveId: found ? found.id : directiveId || null,
    });
    this.recordUsage(targetId, { inputTokens: 920, outputTokens: 320, cacheReadTokens: 1600, toolCalls: 2, activeSeconds: 20 });
    this.emitEvent('directive:replied', { agentId: targetId, directiveId: found ? found.id : directiveId, message: agentMsg });
    this.scheduleSave();
    return { directive: found || null, message: agentMsg };
  }

  recomputeServerHealth() {
    const list = Object.values(this.state.agents);
    if (list.some((a) => a.status === 'error')) this.state.serverHealth = 'error';
    else if (this.state.plan.stories.some((s) => s.status === 'qa')) this.state.serverHealth = 'testing';
    else this.state.serverHealth = 'ok';
  }

  emitEvent(type, payload) {
    this.emit('event', { type, payload, ts: nowIso() });
  }
}
