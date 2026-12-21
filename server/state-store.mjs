import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  CORE_ROLES,
  OVERFLOW_DESKS,
  ZONE_TARGETS,
  createOverflowRoleSpec,
  normalizeRoleId,
} from './roles.mjs';

export function resolveDataDir(customDir) {
  return customDir || process.env.PLUGIN_DATA || path.join(os.homedir(), '.gemini', 'company-office');
}

function nowIso() {
  return new Date().toISOString();
}

function buildInitialPlan() {
  return {
    columns: ['backlog', 'in_progress', 'qa', 'done'],
    stories: [
      {
        id: 'S1',
        title: 'Define /company 3-wave swarm workflow & role briefs',
        status: 'done',
        owner: 'pm',
        acceptance: ['SKILL.md exposes /company slash command', 'Covers PM, PO, Architect, Designer, Devs, Worker, QA'],
      },
      {
        id: 'S2',
        title: 'Sync Kanban stories & acceptance checklists to War Room',
        status: 'done',
        owner: 'po',
        acceptance: ['Whiteboard canvas updates live', 'Stories assign owners & criteria'],
      },
      {
        id: 'S3',
        title: 'Finalize MCP bridge & RFC-6455 WebSocket telemetry',
        status: 'in_progress',
        owner: 'architect',
        acceptance: ['Zero runtime npm deps', 'Auto-starts server on port 4747'],
      },
      {
        id: 'S4',
        title: 'HD-2D voxel lighting, Day/Golden/Night moods & HUD polish',
        status: 'in_progress',
        owner: 'designer',
        acceptance: ['High-contrast warm glass panels', 'Smooth camera transitions'],
      },
      {
        id: 'S5',
        title: 'A* character choreography & live 3D dual-monitor screens',
        status: 'in_progress',
        owner: 'frontend-dev',
        acceptance: ['Walks around desks & walls', 'Live code diff & terminal textures'],
      },
      {
        id: 'S6',
        title: '1-on-1 private desk chat & real agent directive queue',
        status: 'in_progress',
        owner: 'backend-dev',
        acceptance: ['<150ms instant status Q&A', 'Queued directives poll & reply via MCP'],
      },
      {
        id: 'S7',
        title: 'Cross-platform Windows/Linux installers & GLB pipeline',
        status: 'qa',
        owner: 'worker',
        acceptance: ['install.ps1 & install.sh tested', '9 rigged GLBs with 7 clips each'],
      },
      {
        id: 'S8',
        title: 'End-to-end automated tests & live WebGL verification',
        status: 'backlog',
        owner: 'qa-verifier',
        acceptance: ['node --test passes 100%', 'Zero browser WebGL/console errors'],
      },
    ],
  };
}

function defaultScreensForRole(roleId) {
  switch (roleId) {
    case 'pm':
      return {
        screenType: 'prd',
        screenTitle: 'docs/product-roadmap.md',
        screenLines: [
          '# /company 3D Swarm Office — PRD',
          'Goal: Watch & steer real Antigravity agents',
          'in a living HD-2D voxel-pixel office.',
          '',
          '✓ Wave 1: War Room discovery (PM/PO/Arch/UX)',
          '● Wave 2: Parallel build (FE/BE/Worker)',
          '○ Wave 3: QA Lab verification & ship',
        ],
      };
    case 'po':
      return {
        screenType: 'prd',
        screenTitle: 'backlog/sprint-01.md',
        screenLines: [
          'Sprint 01 — 8 Stories Tracked',
          '[DONE] S1  /company skill & briefs',
          '[DONE] S2  War Room Kanban sync',
          '[PROG] S5  A* floor navigation + monitors',
          '[PROG] S6  Dual-mode 1-on-1 desk chat',
          '[ QA ] S7  Blender GLBs + installers',
          '[NEXT] S8  Browser E2E & release check',
        ],
      };
    case 'architect':
      return {
        screenType: 'code',
        screenTitle: 'architecture/contracts.ts',
        screenLines: [
          'export interface AgentTelemetry {',
          '  id: string; // pm | po | frontend-dev...',
          '  status: "working" | "war_room" | "waiting";',
          '  activeFile: string;',
          '  targetZone: "desk" | "war_room" | "lounge";',
          '  pendingDirectives: Directive[];',
          '}',
        ],
      };
    case 'designer':
      return {
        screenType: 'design',
        screenTitle: 'tokens/hd2d-palette.json',
        screenLines: [
          'THEME: Warm Espresso Loft + Slate Glass',
          'SWATCH #f59e0b  Amber   (PM / Lamp Glow)',
          'SWATCH #10b981  Emerald (PO / QA Pass)',
          'SWATCH #22d3ee  Cyan    (Architect / LED)',
          'SWATCH #f97316  Coral   (Design Studio)',
          'SWATCH #14b8a6  Teal    (Frontend Dev)',
          'MOTION: Damped spring camera + 24fps voxel',
        ],
      };
    case 'frontend-dev':
      return {
        screenType: 'diff',
        screenTitle: 'public/js/character-manager.js',
        screenLines: [
          '@@ -142,5 +142,7 @@ updateAgent(agent) {',
          '-  mesh.position.set(target.x, 0, target.z);',
          '+  const path = findPathAStar(this.grid, cur, target);',
          '+  if (path.length > 1) {',
          '+    this.playClip(actor, "Walk");',
          '+    actor.waypoints = path;',
          '+  }',
        ],
      };
    case 'backend-dev':
      return {
        screenType: 'code',
        screenTitle: 'mcp/company-mcp.mjs',
        screenLines: [
          'case "company_poll_direct_messages": {',
          '  const res = await fetch(`${API}/directives/poll`, {',
          '    method: "POST",',
          '    body: JSON.stringify({ agentId }),',
          '  });',
          '  return toolResult(await res.json());',
          '}',
        ],
      };
    case 'worker':
      return {
        screenType: 'terminal',
        screenTitle: 'bash — ubuntu-pipeline',
        screenLines: [
          '$ blender -b -P blender_build_characters.py',
          '[blender] Exported pm.glb (7 NLA clips)',
          '[blender] Exported frontend-dev.glb (7 clips)',
          '[blender] Exported qa-verifier.glb (7 clips)',
          '$ python3 verify_glb_assets.py',
          'ALL 9 GLB rigs, 7 clips each PASSED!',
          '▌',
        ],
      };
    case 'qa-verifier':
      return {
        screenType: 'qa',
        screenTitle: 'qa/acceptance-matrix.log',
        screenLines: [
          'QA SUITE — Live Rack Telemetry',
          '[PASS] Plugin manifest & hooks.json valid',
          '[PASS] Hook stdout strictly "{}" protojson',
          '[PASS] MCP 6/6 tools JSON-RPC roundtrip',
          '[PASS] GLB binary header + 7 clips x9',
          '[RUN ] 1-on-1 desk chat latency <150ms',
          '[PEND] Browser WebGL zero console errors',
        ],
      };
    default:
      return {
        screenType: 'code',
        screenTitle: 'src/swarm-slice.mjs',
        screenLines: [
          '// Elastic swarm worker active slice',
          'export async function runTask(ctx) {',
          '  await ctx.verify();',
          '  return { ok: true };',
          '}',
        ],
      };
  }
}

function buildInitialAgent(spec, index) {
  const screen = defaultScreensForRole(spec.id);
  const initialStatus =
    spec.id === 'pm' || spec.id === 'po'
      ? 'war_room'
      : spec.id === 'qa-verifier'
        ? 'working'
        : spec.id === 'designer'
          ? 'thinking'
          : 'working';
  const targetZone =
    initialStatus === 'war_room' ? 'war_room' : 'desk';
  return {
    id: spec.id,
    name: spec.name,
    title: spec.title,
    department: spec.department,
    accent: spec.accent,
    model: spec.model,
    portrait: spec.portrait,
    desk: spec.desk,
    chair: spec.chair,
    standoff: spec.standoff,
    isOverflow: Boolean(spec.isOverflow),
    overflowSlot: spec.overflowSlot ?? null,
    status: initialStatus,
    targetZone,
    zoneSlot: index % 6,
    handoffTarget: null,
    currentActivity: spec.defaultActivity,
    spokenStatus: `Right now I'm ${spec.defaultActivity.charAt(0).toLowerCase()}${spec.defaultActivity.slice(1)}.`,
    activeFile: screen.screenTitle,
    screenType: screen.screenType,
    screenTitle: screen.screenTitle,
    screenLines: screen.screenLines,
    llmModel: spec.defaultModel,
    voiceTone: spec.voiceTone,
    stepsCount: 3 + index * 2,
    tokensEstimate: 4200 + index * 1150,
    unreadCount: 0,
    lastUpdatedAt: nowIso(),
    recentEvents: [
      {
        ts: nowIso(),
        kind: 'status',
        text: `${spec.name} checked into ${spec.department} (${spec.defaultActivity})`,
      },
    ],
  };
}

export class CompanyStateStore extends EventEmitter {
  constructor(dataDir) {
    super();
    this.dataDir = resolveDataDir(dataDir);
    this.stateFile = path.join(this.dataDir, 'state.json');
    this.eventsFile = path.join(this.dataDir, 'events.jsonl');
    this.saveTimer = null;
    this.state = this.createDefaultState();
    this.loadFromDisk();
  }

  createDefaultState() {
    const agents = {};
    CORE_ROLES.forEach((spec, idx) => {
      agents[spec.id] = buildInitialAgent(spec, idx);
    });

    const directChats = {};
    const pendingDirectives = {};
    for (const r of CORE_ROLES) {
      directChats[r.id] = [
        {
          id: randomUUID(),
          sender: 'agent',
          text: `Hey! I'm ${r.name} (${r.title}). Click around my screen or ask me anything — I can report my live progress immediately or take a direct task for our Antigravity swarm.`,
          deliveryStatus: 'instant',
          ts: nowIso(),
        },
      ];
      pendingDirectives[r.id] = [];
    }

    return {
      version: 1,
      mode: 'demo',
      lighting: 'day',
      serverHealth: 'ok',
      project: {
        name: 'Company 3D Swarm Office',
        workspacePath: process.cwd(),
        mission: 'Build & verify the cross-platform /company Antigravity plugin and live 3D voxel-pixel office.',
        phase: 'Wave 2: Parallel Department Execution',
        updatedAt: nowIso(),
      },
      plan: buildInitialPlan(),
      agents,
      boardMessages: [
        {
          id: randomUUID(),
          from: 'pm',
          to: 'po',
          text: '@po PRD locked in War Room — please break down Sprint 01 stories & acceptance criteria.',
          ts: nowIso(),
        },
        {
          id: randomUUID(),
          from: 'po',
          to: 'architect',
          text: '@architect Synced S1–S8 to the Kanban whiteboard. Ready for module boundaries.',
          ts: nowIso(),
        },
        {
          id: randomUUID(),
          from: 'architect',
          to: 'frontend-dev',
          text: '@frontend-dev Contracts finalized in contracts.ts — green light for A* movement & live monitors.',
          ts: nowIso(),
        },
        {
          id: randomUUID(),
          from: 'backend-dev',
          to: 'qa-verifier',
          text: '@qa-verifier MCP bridge and 1-on-1 desk inbox endpoints are ready for smoke tests.',
          ts: nowIso(),
        },
      ],
      directChats,
      pendingDirectives,
      overflowCount: 0,
      maxWorkers: CORE_ROLES.length + OVERFLOW_DESKS.length,
    };
  }

  loadFromDisk() {
    try {
      if (!fs.existsSync(this.stateFile)) return;
      const raw = JSON.parse(fs.readFileSync(this.stateFile, 'utf8'));
      if (raw && raw.version === 1 && raw.agents && raw.plan) {
        this.state = {
          ...this.createDefaultState(),
          ...raw,
        };
      }
    } catch {
      // Keep clean default state if state.json is corrupt or unreadable
    }
  }

  scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 150);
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
        // Ignore non-fatal disk persistence errors in restricted sandboxes
      }
    }
  }

  getSnapshot() {
    const agentList = Object.values(this.state.agents);
    const workingCount = agentList.filter((a) => ['working', 'thinking', 'handoff'].includes(a.status)).length;
    const warRoomCount = agentList.filter((a) => a.status === 'war_room' || a.targetZone === 'war_room').length;
    const loungeCount = agentList.filter((a) => a.status === 'waiting' || a.targetZone === 'lounge').length;
    const storiesDone = this.state.plan.stories.filter((s) => s.status === 'done').length;
    return {
      ...this.state,
      stats: {
        totalAgents: agentList.length,
        workingCount,
        warRoomCount,
        loungeCount,
        storiesDone,
        storiesTotal: this.state.plan.stories.length,
        pendingDirectivesTotal: Object.values(this.state.pendingDirectives).reduce(
          (sum, list) => sum + list.filter((d) => d.status === 'queued').length,
          0,
        ),
      },
      zoneTargets: ZONE_TARGETS,
    };
  }

  ensureAgent(rawId, meta = {}) {
    const id = normalizeRoleId(rawId);
    if (this.state.agents[id]) return this.state.agents[id];
    // Respect 20-worker limit
    const existingOverflow = Object.values(this.state.agents).filter((a) => a.isOverflow);
    if (existingOverflow.length >= OVERFLOW_DESKS.length) {
      return this.state.agents.worker;
    }
    const spec = createOverflowRoleSpec(id, existingOverflow.length);
    if (meta.name) spec.name = String(meta.name).slice(0, 28);
    if (meta.title) spec.title = String(meta.title).slice(0, 42);
    if (meta.model) spec.defaultModel = String(meta.model).slice(0, 32);
    const agent = buildInitialAgent(spec, CORE_ROLES.length + existingOverflow.length);
    agent.status = 'working';
    agent.targetZone = 'desk';
    this.state.agents[id] = agent;
    this.state.directChats[id] = [
      {
        id: randomUUID(),
        sender: 'agent',
        text: `Hey! I just spun up on overflow desk #${existingOverflow.length + 1} (${agent.title}). Ask me what slice I'm working on or send me a direct task!`,
        deliveryStatus: 'instant',
        ts: nowIso(),
      },
    ];
    this.state.pendingDirectives[id] = [];
    this.state.overflowCount = existingOverflow.length + 1;
    this.emitEvent('agent:spawn', { agent });
    this.scheduleSave();
    return agent;
  }

  removeOverflowAgent(rawId) {
    const id = normalizeRoleId(rawId);
    const agent = this.state.agents[id];
    if (!agent || !agent.isOverflow) return false;
    delete this.state.agents[id];
    this.state.overflowCount = Object.values(this.state.agents).filter((a) => a.isOverflow).length;
    this.emitEvent('agent:remove', { agentId: id });
    this.scheduleSave();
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
        acceptance: Array.isArray(s.acceptance) ? s.acceptance.slice(0, 6).map(String) : [],
      }));
    }

    // Update QA server health based on any error agents
    this.recomputeServerHealth();
    this.emitEvent('plan:sync', {
      project: this.state.project,
      plan: this.state.plan,
      serverHealth: this.state.serverHealth,
    });
    this.scheduleSave();
    return { project: this.state.project, plan: this.state.plan };
  }

  updateAgent(rawId, patch = {}, { live = false } = {}) {
    if (live) this.setMode('live');
    const agent = this.ensureAgent(rawId, patch);
    const prevStatus = agent.status;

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

    if (patch.handoffTarget !== undefined) {
      agent.handoffTarget = patch.handoffTarget ? normalizeRoleId(patch.handoffTarget) : null;
    }
    if (patch.currentActivity) {
      agent.currentActivity = String(patch.currentActivity).slice(0, 180);
    }
    if (patch.spokenStatus) {
      agent.spokenStatus = String(patch.spokenStatus).slice(0, 320);
    } else if (patch.currentActivity && patch.currentActivity !== prevStatus) {
      agent.spokenStatus = `Right now I'm ${agent.currentActivity.charAt(0).toLowerCase()}${agent.currentActivity.slice(1)}.`;
    }
    if (patch.activeFile) {
      agent.activeFile = String(patch.activeFile).slice(0, 180);
      agent.screenTitle = agent.activeFile;
    }
    if (patch.screenType && ['code', 'diff', 'terminal', 'prd', 'design', 'qa'].includes(patch.screenType)) {
      agent.screenType = patch.screenType;
    }
    if (patch.screenTitle) {
      agent.screenTitle = String(patch.screenTitle).slice(0, 140);
    }
    if (Array.isArray(patch.screenLines)) {
      agent.screenLines = patch.screenLines.slice(0, 28).map((l) => String(l).slice(0, 140));
    }
    if (patch.llmModel) {
      agent.llmModel = String(patch.llmModel).slice(0, 40);
    }
    if (typeof patch.incrementStep === 'number' && patch.incrementStep > 0) {
      agent.stepsCount += patch.incrementStep;
    }
    if (typeof patch.tokensDelta === 'number' && patch.tokensDelta > 0) {
      agent.tokensEstimate += patch.tokensDelta;
    }

    agent.lastUpdatedAt = nowIso();

    const eventText = patch.eventText || (patch.currentActivity ? patch.currentActivity : null);
    if (eventText) {
      agent.recentEvents.unshift({
        ts: agent.lastUpdatedAt,
        kind: patch.eventKind || agent.status,
        text: String(eventText).slice(0, 200),
      });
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
    this.ensureAgent(fromId);
    if (toId && this.state.agents[toId]) {
      // ensure known recipient
    }
    const msg = {
      id: randomUUID(),
      from: fromId,
      to: toId,
      text: String(text || '').slice(0, 320),
      ts: nowIso(),
    };
    this.state.boardMessages.unshift(msg);
    if (this.state.boardMessages.length > 50) this.state.boardMessages.length = 50;

    this.emitEvent('board:post', { message: msg });
    if (triggerHandoff && toId && toId !== fromId && this.state.agents[toId]) {
      this.emitEvent('agent:handoff', { from: fromId, to: toId, text: msg.text });
    }
    this.scheduleSave();
    return msg;
  }

  appendChatMessage(rawAgentId, { sender, text, deliveryStatus = 'instant', directiveId = null }) {
    const id = normalizeRoleId(rawAgentId);
    this.ensureAgent(id);
    if (!this.state.directChats[id]) this.state.directChats[id] = [];
    const entry = {
      id: randomUUID(),
      sender,
      text: String(text || '').slice(0, 1200),
      deliveryStatus,
      directiveId,
      ts: nowIso(),
    };
    this.state.directChats[id].push(entry);
    if (this.state.directChats[id].length > 80) {
      this.state.directChats[id] = this.state.directChats[id].slice(-80);
    }
    if (sender === 'agent') {
      this.state.agents[id].unreadCount = (this.state.agents[id].unreadCount || 0) + 1;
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
    this.ensureAgent(id);
    if (!this.state.pendingDirectives[id]) this.state.pendingDirectives[id] = [];
    const directive = {
      id: `dir-${randomUUID().slice(0, 8)}`,
      agentId: id,
      text: String(text || '').slice(0, 1000),
      status: 'queued',
      createdAt: nowIso(),
      pickedUpAt: null,
      repliedAt: null,
      reply: null,
    };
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
      const list = this.state.pendingDirectives[k] || [];
      for (const d of list) {
        if (d.status === 'queued') {
          d.status = 'picked_up';
          d.pickedUpAt = nowIso();
          picked.push({ ...d });
          // Update linked chat message badge
          const chats = this.state.directChats[k] || [];
          const msg = chats.find((m) => m.directiveId === d.id);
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
    this.ensureAgent(id);
    const list = this.state.pendingDirectives[id] || [];
    let found = list.find((d) => d.id === directiveId);
    if (!found && directiveId) {
      // Search across all agents just in case
      for (const arr of Object.values(this.state.pendingDirectives)) {
        const hit = arr.find((d) => d.id === directiveId);
        if (hit) {
          found = hit;
          break;
        }
      }
    }
    if (found) {
      found.status = 'replied';
      found.repliedAt = nowIso();
      found.reply = String(replyText || '');
      const chats = this.state.directChats[found.agentId] || [];
      const userMsg = chats.find((m) => m.directiveId === found.id);
      if (userMsg) userMsg.deliveryStatus = 'replied';
    }
    const agentMsg = this.appendChatMessage(found ? found.agentId : id, {
      sender: 'agent',
      text: String(replyText || 'Done — directive executed.'),
      deliveryStatus: 'replied',
      directiveId: found ? found.id : directiveId || null,
    });
    this.emitEvent('directive:replied', {
      agentId: found ? found.agentId : id,
      directiveId: found ? found.id : directiveId,
      message: agentMsg,
    });
    this.scheduleSave();
    return { directive: found || null, message: agentMsg };
  }

  recomputeServerHealth() {
    const list = Object.values(this.state.agents);
    if (list.some((a) => a.status === 'error')) {
      this.state.serverHealth = 'error';
    } else if (this.state.plan.stories.some((s) => s.status === 'qa')) {
      this.state.serverHealth = 'testing';
    } else {
      this.state.serverHealth = 'ok';
    }
  }

  emitEvent(type, payload) {
    this.emit('event', { type, payload, ts: nowIso() });
  }
}
