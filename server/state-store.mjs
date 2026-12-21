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
      return { screenType: 'prd', screenTitle: 'docs/campus-roadmap.md', screenLines: ['# Multi-Building Campus PRD', '● Main Product HQ — core app & APIs', '● Atelier Sora — 3rd-party UI/UX partner', '○ Add Security / Marketing buildings', '○ Track per-agent token & cost ledger'] };
    case 'po':
      return { screenType: 'prd', screenTitle: 'backlog/sprint-02.md', screenLines: ['Sprint 02 — Campus & Economy', '[DONE] S1  Ghibli cel-shaded character rigs', '[DONE] S2  Cobblestone multi-building plaza', '[PROG] S3  Hire & fire agents live', '[PROG] S4  Third-party agency handoffs', '[ QA ] S5  Per-agent token & USD tracker'] };
    case 'architect':
      return { screenType: 'code', screenTitle: 'server/state-store.mjs', screenLines: ['export interface CompanyBuilding {', '  id: string; plotIndex: number;', '  template: string; purpose: string;', '  palette: { wall; roof; trim; accent };', '}', '// Fire archives usage cleanly'] };
    case 'designer':
    case 'agency-creative':
      return { screenType: 'design', screenTitle: 'atelier/ghibli-tokens.json', screenLines: ['PALETTE: Warm Plaster & Terracotta', 'SWATCH #f4ebd9  Cream Plaster', 'SWATCH #c95b3c  Terracotta Roof', 'SWATCH #4c845c  Botanical Sage', 'SWATCH #d98a2b  Lantern Amber', 'STYLE: Hand-painted cel-shaded 3D'] };
    case 'frontend-dev':
      return { screenType: 'diff', screenTitle: 'public/js/scene-builder.js', screenLines: ['@@ -188,3 +188,6 @@ syncCompanies() {', '-  buildSingleRoom();', '+  for (const co of Object.values(companies)) {', '+    renderGhibliBuilding(co, plot);', '+  }', '+  renderPlazaSignposts(emptyPlots);'] };
    case 'backend-dev':
      return { screenType: 'code', screenTitle: 'server/office-server.mjs', screenLines: ['POST /api/companies       // add building', 'DELETE /api/companies/:id // remove plot', 'POST /api/agents/hire     // deploy agent', 'POST /api/agents/:id/fire // fire + archive', 'GET  /api/usage           // cost ledger'] };
    case 'worker':
      return { screenType: 'terminal', screenTitle: 'bash — ghibli-pipeline', screenLines: ['$ blender -b -P blender_build_characters.py', '[blender] Exported 11 smooth Ghibli GLBs', '[blender] 7 NLA clips baked per rig', '$ python3 verify_glb_assets.py', 'ALL 11 GLB rigs PASSED!'] };
    case 'qa-verifier':
      return { screenType: 'qa', screenTitle: 'qa/campus-checks.log', screenLines: ['QA LAB — Multi-Company Verification', '[PASS] 11/11 Ghibli GLB rigs valid', '[PASS] Hire & fire archives token spend', '[PASS] 3rd-party building spawns on plot', '[PASS] Duplex WS RPC zero 403 errors', '[RUN ] Per-agent USD calculation check'] };
    default:
      return { screenType: 'code', screenTitle: `notes/${slugify(title || 'specialist')}.md`, screenLines: [`# ${title || 'Specialist'} Active Brief`, 'Collaborating across the Ghibli campus.', 'Ready for 1-on-1 desk messages or', 'direct Antigravity swarm tasks!'] };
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
      { id: 'S1', title: 'Studio Ghibli cel-shaded 11-rig character pipeline', status: 'done', owner: 'worker', companyId: 'main-hq', acceptance: ['Smooth beveled GLB models', '11 illustrated portraits + village logo'] },
      { id: 'S2', title: 'Cobblestone city-block campus & Atelier Sora partner studio', status: 'done', owner: 'frontend-dev', companyId: 'main-hq', acceptance: ['Multi-building layout with trees & clouds', 'Clickable plot signposts'] },
      { id: 'S3', title: 'Deploy / hire new agents & fire with usage archival', status: 'in_progress', owner: 'backend-dev', companyId: 'main-hq', acceptance: ['Live spawn/remove in 3D scene', 'Fired agent usage kept in ledger'] },
      { id: 'S4', title: 'Per-agent & per-building token/cost Usage Ledger', status: 'in_progress', owner: 'architect', companyId: 'main-hq', acceptance: ['USD cost per model tier', 'Top bar & drawer badges'] },
      { id: 'S5', title: 'Brand moodboard & component system for Main HQ', status: 'in_progress', owner: 'kiki', companyId: 'atelier-sora', acceptance: ['Warm parchment tokens', 'Cross-plaza handoff to @designer'] },
      { id: 'S6', title: 'Interactive button & drawer motion specs', status: 'qa', owner: 'chihiro', companyId: 'atelier-sora', acceptance: ['Smooth spring drawer feel'] },
      { id: 'S7', title: 'End-to-end multi-building & hire/fire QA sweep', status: 'backlog', owner: 'qa-verifier', companyId: 'main-hq', acceptance: ['0 console errors', 'All 10 MCP tools pass'] },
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
        name: 'Main Product HQ',
        purpose: 'Core Product Engineering & /company Swarm HQ',
        template: 'product_hq',
        plotIndex: 0,
        isDefault: true,
        palette: { ...COMPANY_TEMPLATES.product_hq.palette },
        createdAt: nowIso(),
      },
      'atelier-sora': {
        id: 'atelier-sora',
        name: 'Atelier Sora',
        purpose: 'Third-Party UI/UX & Brand Design Agency',
        template: 'ui_ux_agency',
        plotIndex: 1,
        isDefault: false,
        palette: { ...COMPANY_TEMPLATES.ui_ux_agency.palette },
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
      const usage = makeUsage(3200 + idx * 940, 1100 + idx * 380, 6400 + idx * 1400, 4 + idx * 2, 180 + idx * 45, spec.id === 'po' ? 95 : 20, spec.defaultModel);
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
        recentEvents: [{ ts: nowIso(), kind: 'status', text: `${spec.name} settled in at Main Product HQ` }],
      };
      directChats[spec.id] = [{
        id: randomUUID(),
        sender: 'agent',
        text: `Welcome to **Main Product HQ**! I'm **${spec.name}** (${spec.title}). Ask about my progress, usage, or send me a direct task for our swarm.`,
        deliveryStatus: 'instant',
        ts: nowIso(),
      }];
      pendingDirectives[spec.id] = [];
    });

    // Populate pre-built 3rd-party UI/UX Agency (Atelier Sora) on Plot 1!
    const agencyPlot = BUILDING_SLOTS[1];
    COMPANY_TEMPLATES.ui_ux_agency.starterTeam.forEach((m, idx) => {
      const id = slugify(m.name);
      const preset = HIRE_ROLE_PRESETS[m.rolePreset] || HIRE_ROLE_PRESETS['agency-creative'];
      const coords = allocateDeskCoords(agencyPlot, idx);
      const screen = defaultScreensForRole(m.rolePreset, m.title);
      const usage = makeUsage(2400 + idx * 710, 890 + idx * 290, 4100 + idx * 920, 3 + idx, 140 + idx * 35, idx === 2 ? 120 : 15, m.llmModel);
      agents[id] = {
        id,
        name: m.name,
        title: m.title,
        department: m.department,
        rolePreset: m.rolePreset,
        companyId: 'atelier-sora',
        accent: preset.accent,
        model: preset.model,
        portrait: preset.portrait,
        desk: coords.desk,
        chair: coords.chair,
        standoff: coords.standoff,
        deskSlot: coords.deskSlot,
        isOverflow: true,
        status: idx === 2 ? 'waiting' : 'working',
        targetZone: idx === 2 ? 'lounge' : 'desk',
        zoneSlot: idx % 6,
        handoffTarget: null,
        currentActivity: m.activity,
        spokenStatus: `At Atelier Sora, I'm ${m.activity.charAt(0).toLowerCase()}${m.activity.slice(1)}.`,
        activeFile: screen.screenTitle,
        screenType: screen.screenType,
        screenTitle: screen.screenTitle,
        screenLines: screen.screenLines,
        llmModel: m.llmModel,
        voiceTone: 'creative, warm, collaborative',
        brief: m.activity,
        stepsCount: 3 + idx,
        usage,
        hiredAt: nowIso(),
        unreadCount: 0,
        lastUpdatedAt: nowIso(),
        recentEvents: [{ ts: nowIso(), kind: 'status', text: `${m.name} joined Atelier Sora (Third-Party UI/UX Agency)` }],
      };
      directChats[id] = [{
        id: randomUUID(),
        sender: 'agent',
        text: `Hello from **Atelier Sora**! I'm **${m.name}** (${m.title}). We're your external UI/UX partner right across the plaza — tell me what to design or inspect my tokens!`,
        deliveryStatus: 'instant',
        ts: nowIso(),
      }];
      pendingDirectives[id] = [];
    });

    return {
      version: 2,
      mode: 'demo',
      lighting: 'day',
      serverHealth: 'ok',
      project: {
        name: 'Ghibli Multi-Company Campus',
        workspacePath: process.cwd(),
        mission: 'Coordinate Main Product HQ, Atelier Sora (3rd-party UI/UX agency), and custom partner buildings with live usage tracking.',
        phase: 'Wave 2: Cross-Building Collaboration',
        updatedAt: nowIso(),
      },
      companies,
      plan: buildInitialPlan(),
      agents,
      archivedUsage: [],
      boardMessages: [
        { id: randomUUID(), from: 'pm', to: 'kiki', text: '@kiki Sending brief across the plaza — can Atelier Sora refresh our Ghibli loft tokens?', ts: nowIso() },
        { id: randomUUID(), from: 'kiki', to: 'designer', text: '@designer Warm parchment + terracotta palette ready in atelier/ghibli-tokens.json!', ts: nowIso() },
        { id: randomUUID(), from: 'architect', to: 'backend-dev', text: '@backend-dev Campus plots, Hire/Fire, and Usage Ledger APIs approved for build.', ts: nowIso() },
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
      if (raw && raw.version === 2 && raw.companies && raw.agents && raw.plan) {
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

  createCompany({ name, purpose, template = 'custom', accentColor = null, spawnStarterTeam = true } = {}) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Company name is required');
    const tpl = COMPANY_TEMPLATES[template] || COMPANY_TEMPLATES.custom;
    let id = slugify(cleanName);
    if (this.state.companies[id]) id = `${id}-${Date.now().toString(36).slice(-3)}`;

    // Pick first open campus plot index (0..3)
    const used = new Set(Object.values(this.state.companies).map((c) => c.plotIndex));
    let plotIndex = [0, 1, 2, 3].find((i) => !used.has(i));
    if (plotIndex === undefined) {
      throw new Error('All 4 city-block campus plots are occupied. Archive a building before adding another.');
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
    if (co.isDefault) throw new Error('Cannot remove Main Product HQ');

    // Archive and fire all agents stationed inside this building
    const members = Object.values(this.state.agents).filter((a) => a.companyId === companyId);
    for (const m of members) {
      this.fireAgent(m.id, { reason: `Building ${co.name} archived` });
    }
    delete this.state.companies[companyId];
    this.emitEvent('company:removed', { companyId });
    this.scheduleSave();
    return { removed: true, companyId, archivedAgents: members.length };
  }

  hireAgent({ name, title, rolePreset = 'specialist', companyId = 'main-hq', llmModel, brief } = {}) {
    if (Object.keys(this.state.agents).length >= this.state.maxWorkers) {
      throw new Error(`Campus limit reached (${this.state.maxWorkers} active agents). Fire an agent to free a seat.`);
    }
    const co = this.state.companies[companyId] || this.state.companies['main-hq'];
    const preset = HIRE_ROLE_PRESETS[rolePreset] || HIRE_ROLE_PRESETS.specialist;
    const cleanName = String(name || preset.label.split(' ')[0]).trim().slice(0, 28);
    let id = slugify(cleanName);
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

  fireAgent(rawId, { reason = 'Dismissed by user' } = {}) {
    const id = normalizeRoleId(rawId);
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
    this.postBoardMessage({ from: 'pm', text: `🔥 Dismissed ${ag.name} (${ag.title}) — final usage archived (${u.totalTokens.toLocaleString()} tok, $${u.estimatedCostUsd.toFixed(4)}).`, triggerHandoff: false });
    this.scheduleSave();
    return { fired: true, agentId: id, archivedRecord };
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
