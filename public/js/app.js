import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { OfficeAudioEngine } from './audio-engine.js';
import { CharacterManager } from './character-manager.js';
import { CAMERA_PRESETS, buildOfficeScene } from './scene-builder.js';
import { createStaticCampusSim } from './static-campus-sim.js';
import { GRILL_QUESTIONS, recommendStaffing } from './staffing-advisor.js';

const relUrl = (u) => String(u || '').replace(/^\//, './');
let staticSim = null;

const audio = new OfficeAudioEngine();
const els = {
  container: document.getElementById('canvas-container'),
  nameplates: document.getElementById('nameplate-layer'),
  loading: document.getElementById('loading-overlay'),
  projectName: document.getElementById('project-name'),
  projectPhase: document.getElementById('project-phase'),
  modePill: document.getElementById('mode-pill'),
  buildingPills: document.getElementById('building-pills'),
  statTokens: document.getElementById('stat-tokens'),
  statCost: document.getElementById('stat-cost'),
  statMetrics: document.getElementById('stat-metrics'),
  rosterPanel: document.getElementById('roster-panel'),
  rosterCount: document.getElementById('roster-count'),
  rosterFilterBar: document.getElementById('roster-filter-bar'),
  rosterList: document.getElementById('roster-list'),
  rosterReopen: document.getElementById('roster-reopen'),
  tickerLatest: document.getElementById('ticker-latest'),
  boardDrawer: document.getElementById('board-drawer'),
  wsIndicator: document.getElementById('ws-indicator'),
  lightingSelect: document.getElementById('lighting-select'),
  btnAudio: document.getElementById('btn-audio'),
  btnSprint: document.getElementById('btn-sprint'),
  drawer: document.getElementById('agent-drawer'),
  drawerPortrait: document.getElementById('drawer-portrait'),
  drawerName: document.getElementById('drawer-name'),
  drawerStatus: document.getElementById('drawer-status-badge'),
  drawerRole: document.getElementById('drawer-role'),
  drawerCompany: document.getElementById('drawer-company'),
  drawerModel: document.getElementById('drawer-model'),
  btnFire: document.getElementById('btn-fire-agent'),
  auTokens: document.getElementById('au-tokens'),
  auCost: document.getElementById('au-cost'),
  auTools: document.getElementById('au-tools'),
  auIdle: document.getElementById('au-idle'),
  drawerSpeech: document.getElementById('drawer-speech'),
  screenTitle: document.getElementById('screen-title'),
  screenTypeBadge: document.getElementById('screen-type-badge'),
  screenContent: document.getElementById('screen-content'),
  screenFileLabel: document.getElementById('screen-file-label'),
  chatMessages: document.getElementById('chat-messages'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  chkDirective: document.getElementById('chk-directive'),
  drawerStories: document.getElementById('drawer-stories'),
  drawerEvents: document.getElementById('drawer-events'),
  planModal: document.getElementById('plan-modal'),
  planModalMission: document.getElementById('plan-modal-mission'),
  kanbanGrid: document.getElementById('kanban-grid'),
  hireModal: document.getElementById('hire-modal'),
  hireForm: document.getElementById('hire-form'),
  hireCompany: document.getElementById('hire-company'),
  hirePreset: document.getElementById('hire-preset'),
  buildingModal: document.getElementById('building-modal'),
  buildingForm: document.getElementById('building-form'),
  bldgTemplate: document.getElementById('bldg-template'),
  bldgPreview: document.getElementById('bldg-preview'),
  bldgColor: document.getElementById('bldg-color'),
  btnPixel: document.getElementById('btn-pixel'),
  usageModal: document.getElementById('usage-modal'),
  usageKpis: document.getElementById('usage-kpis'),
  usageCompanies: document.getElementById('usage-companies'),
  usageTbody: document.getElementById('usage-tbody'),
  teamModal: document.getElementById('team-modal'),
  teamDeptList: document.getElementById('team-dept-list'),
  teamSelectedCount: document.getElementById('team-selected-count'),
  btnBulkFire: document.getElementById('btn-bulk-fire'),
  archivedCount: document.getElementById('archived-count'),
  teamArchivedList: document.getElementById('team-archived-list'),
  stafferModal: document.getElementById('staffer-modal'),
  stafferForm: document.getElementById('staffer-form'),
  stafferReview: document.getElementById('staffer-review'),
  stfGoal: document.getElementById('stf-goal'),
  stfTypes: document.getElementById('stf-types'),
  stfDelivs: document.getElementById('stf-delivs'),
  stfScope: document.getElementById('stf-scope'),
  stfBudget: document.getElementById('stf-budget'),
  stfLeadership: document.getElementById('stf-leadership'),
  stafferSummary: document.getElementById('staffer-summary'),
  stafferDepts: document.getElementById('staffer-depts'),
  stafferAgents: document.getElementById('staffer-agents'),
  stafferStories: document.getElementById('staffer-stories'),
  downloadModal: document.getElementById('download-modal'),
  dlFullLink: document.getElementById('dl-full-link'),
  dlSkillLink: document.getElementById('dl-skill-link'),
  platformTabs: document.getElementById('platform-tabs'),
  platformSnippet: document.getElementById('platform-snippet'),
};

let snapshot = null;
let selectedAgentId = null;
let activeCompanyFilter = 'all';
let sprintRunning = false;
let fireConfirmId = null;
let rosterFireConfirmId = null;
let teamCloseDeptConfirmId = null;
let teamSelectedIds = new Set();
let stafferPlan = null;
let selectedProjectType = 'full_launch';
let cameraAnim = null;
let wsSocket = null;
let rpcSeq = 0;

function fmtTok(n = 0) { return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n); }
function fmtUsd(n = 0) { return `$${Number(n || 0).toFixed(n > 0 && n < 0.01 ? 4 : 2)}`; }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.2, 210);
camera.position.set(...CAMERA_PRESETS.campus.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
els.container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minDistance = 5;
controls.maxDistance = 92;
controls.target.set(...CAMERA_PRESETS.campus.target);
controls.addEventListener('start', () => { cameraAnim = null; });

const office = buildOfficeScene(scene);
const chars = new CharacterManager(scene, office.navGrid, els.nameplates, (id) => selectAgent(id));

function flyCameraTo(pos, target, duration = 0.72) {
  cameraAnim = { startPos: camera.position.clone(), endPos: new THREE.Vector3(...pos), startTarget: controls.target.clone(), endTarget: new THREE.Vector3(...target), elapsed: 0, duration };
}

function sendRpc(rpc, payload = {}, fallbackHttp = null) {
  if (staticSim) {
    staticSim.handleRpc(rpc, payload);
    return Promise.resolve({ via: 'static' });
  }
  if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
    wsSocket.send(JSON.stringify({ rpc, reqId: ++rpcSeq, ...payload }));
    return Promise.resolve({ via: 'ws' });
  }
  if (fallbackHttp) {
    return fetch(fallbackHttp.url, { method: fallbackHttp.method || 'POST', headers: { 'Content-Type': 'application/json' }, body: fallbackHttp.body ? JSON.stringify(fallbackHttp.body) : undefined });
  }
  return Promise.resolve();
}

function renderTopHud() {
  if (!snapshot) return;
  els.projectName.textContent = snapshot.project?.name?.slice(0, 18) || 'Studio Campus';
  els.projectPhase.textContent = snapshot.project?.phase || 'Ready';
  els.modePill.textContent = snapshot.mode === 'live' ? 'LIVE' : 'DEMO';
  els.modePill.className = `mode-pill ${snapshot.mode === 'live' ? 'live' : 'demo'}`;
  els.statTokens.textContent = fmtTok(snapshot.stats?.totalTokens || 0);
  els.statCost.textContent = fmtUsd(snapshot.stats?.estimatedCostUsd || 0);
  els.statMetrics.textContent = `${snapshot.stats?.workingCount ?? 0} act · ${snapshot.stats?.loungeCount ?? 0} idle · ${snapshot.stats?.totalCompanies ?? 0} bldg`;
  document.body.dataset.lighting = snapshot.lighting || 'day';
  els.lightingSelect.value = snapshot.lighting || 'day';

  // Dynamic building camera pills
  const companies = Object.values(snapshot.companies || {});
  els.buildingPills.innerHTML = `<button class="pill${activeCompanyFilter === 'all' ? ' active' : ''}" data-co="all">🗺 Campus</button>` +
    companies.map((c) => `<button class="pill${activeCompanyFilter === c.id ? ' active' : ''}" data-co="${esc(c.id)}" title="${esc(c.purpose)}">${esc(c.name.slice(0, 14))}</button>`).join('');
  els.buildingPills.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCompanyFilter = btn.dataset.co;
      if (activeCompanyFilter === 'all') flyCameraTo(CAMERA_PRESETS.campus.pos, CAMERA_PRESETS.campus.target);
      else {
        const cam = office.getCameraForCompany(activeCompanyFilter, snapshot);
        flyCameraTo(cam.pos, cam.target);
      }
      renderTopHud();
      renderRoster();
    });
  });
}

function renderRoster() {
  if (!snapshot) return;
  const companies = Object.values(snapshot.companies || {});
  const allAgents = Object.values(snapshot.agents || {});
  els.rosterCount.textContent = String(allAgents.length);

  els.rosterFilterBar.innerHTML = `<button class="filter-chip${activeCompanyFilter === 'all' ? ' active' : ''}" data-f="all">All (${allAgents.length})</button>` +
    companies.map((c) => {
      const cnt = allAgents.filter((a) => a.companyId === c.id).length;
      return `<button class="filter-chip${activeCompanyFilter === c.id ? ' active' : ''}" data-f="${esc(c.id)}">${esc(c.name.split(' ')[0])} (${cnt})</button>`;
    }).join('');
  els.rosterFilterBar.querySelectorAll('.filter-chip').forEach((ch) => {
    ch.addEventListener('click', () => { activeCompanyFilter = ch.dataset.f; renderTopHud(); renderRoster(); });
  });

  els.rosterList.innerHTML = '';
  for (const co of companies) {
    if (activeCompanyFilter !== 'all' && activeCompanyFilter !== co.id) continue;
    const members = allAgents.filter((a) => a.companyId === co.id);
    const lbl = document.createElement('div');
    lbl.className = 'dept-label';
    lbl.innerHTML = `<span>${esc(co.name)}</span><span>${members.length}</span>`;
    els.rosterList.appendChild(lbl);
    if (!members.length) {
      const empty = document.createElement('div');
      empty.className = 'muted';
      empty.style.cssText = 'font-size:10px;padding:4px 6px;';
      empty.textContent = 'Empty — click + Hire to deploy agents.';
      els.rosterList.appendChild(empty);
    }
    for (const ag of members) {
      const card = document.createElement('div');
      card.className = `roster-card${ag.id === selectedAgentId ? ' selected' : ''}`;
      const u = ag.usage || {};
      const unread = ag.unreadCount > 0 && ag.id !== selectedAgentId ? `<span class="unread-badge">${ag.unreadCount}</span>` : '';
      const isConfirm = rosterFireConfirmId === ag.id;
      card.innerHTML = `
        <img class="roster-avatar" src="${relUrl(ag.portrait)}" alt="${esc(ag.name)}" />
        <div class="roster-info">
          <div class="roster-top">
            <span class="roster-name">${esc(ag.name)}</span>
            <span style="display:flex;align-items:center;gap:4px">${unread}<span class="dot ${ag.status}"></span><button type="button" class="roster-fire-btn${isConfirm ? ' confirm' : ''}" data-fire-id="${esc(ag.id)}" title="Quick-fire ${esc(ag.name)}">${isConfirm ? '✓?' : '🔥'}</button></span>
          </div>
          <div class="roster-title">${esc(ag.title)}</div>
          <div class="roster-usage">⚡ ${fmtTok(u.totalTokens || 0)} · ${fmtUsd(u.estimatedCostUsd || 0)}</div>
        </div>`;
      const fireBtn = card.querySelector('.roster-fire-btn');
      fireBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (rosterFireConfirmId !== ag.id) {
          rosterFireConfirmId = ag.id;
          renderRoster();
          return;
        }
        rosterFireConfirmId = null;
        sendRpc('fire_agent', { agentId: ag.id, reason: 'Quick-fired from Campus Roster' });
        if (selectedAgentId === ag.id) { selectedAgentId = null; els.drawer.classList.add('closed'); }
        audio.playChime(392, 0.03);
      });
      card.addEventListener('click', () => selectAgent(ag.id));
      els.rosterList.appendChild(card);
    }
  }
}

function renderBoardTicker() {
  const msgs = snapshot?.boardMessages || [];
  if (!msgs.length) return;
  els.tickerLatest.textContent = `@${msgs[0].from}: ${msgs[0].text}`;
  els.boardDrawer.innerHTML = msgs.slice(0, 16).map((m) => `<div class="board-item"><span class="board-from">@${esc(m.from)}</span><span>${esc(m.text)}</span></div>`).join('');
}

function renderChat(agentId) {
  const msgs = snapshot?.directChats?.[agentId] || [];
  els.chatMessages.innerHTML = msgs.map((m) => {
    const tag = m.deliveryStatus === 'replied' ? '✅ Swarm Agent' : m.deliveryStatus === 'picked_up' ? '🔵 Picked Up' : m.deliveryStatus === 'queued' ? '📨 Queued for Swarm' : '⚡ Instant Telemetry';
    const html = esc(m.text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code class="mono">$1</code>');
    return `<div class="chat-msg ${m.sender}"><div>${html}</div><div class="chat-meta"><span class="delivery-tag ${m.deliveryStatus || 'instant'}">${tag}</span><span>${new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div></div>`;
  }).join('');
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

function renderSelectedDrawer() {
  if (!selectedAgentId || !snapshot?.agents?.[selectedAgentId]) {
    els.drawer.classList.add('closed');
    return;
  }
  const ag = snapshot.agents[selectedAgentId];
  const co = snapshot.companies?.[ag.companyId];
  const u = ag.usage || {};
  els.drawer.classList.remove('closed');
  els.drawerPortrait.src = relUrl(ag.portrait);
  els.drawerName.textContent = ag.name;
  els.drawerStatus.textContent = ag.status.replace('_', ' ');
  els.drawerStatus.className = `status-badge ${ag.status}`;
  els.drawerRole.textContent = `${ag.title} • ${ag.department}`;
  els.drawerCompany.textContent = co?.name || ag.companyId;
  els.drawerModel.textContent = ag.llmModel || 'Gemini 4';
  els.btnFire.textContent = fireConfirmId === ag.id ? 'Confirm Fire?' : '🔥 Fire';
  els.btnFire.classList.toggle('confirm', fireConfirmId === ag.id);
  els.auTokens.textContent = fmtTok(u.totalTokens || 0);
  els.auCost.textContent = fmtUsd(u.estimatedCostUsd || 0);
  els.auTools.textContent = String(u.toolCalls || 0);
  els.auIdle.textContent = `${u.idleZeroTokenSeconds || 0}s`;
  els.drawerSpeech.textContent = `“${ag.spokenStatus || ag.currentActivity}”`;
  els.screenTitle.textContent = ag.screenTitle || ag.activeFile || 'studio';
  els.screenTypeBadge.textContent = (ag.screenType || 'code').toUpperCase();
  els.screenContent.innerHTML = (ag.screenLines || []).map((l) => {
    const cls = l.startsWith('+ ') ? 'add' : l.startsWith('- ') ? 'del' : l.startsWith('[PASS]') ? 'pass' : '';
    return `<span class="mon-line ${cls}">${esc(l)}</span>`;
  }).join('\n');
  els.screenFileLabel.textContent = ag.activeFile || '';
  renderChat(ag.id);

  const stories = (snapshot.plan?.stories || []).filter((s) => s.owner === ag.id);
  els.drawerStories.innerHTML = stories.length
    ? stories.map((s) => `<div class="story-card"><strong>${esc(s.id)} — ${esc(s.title)}</strong>${s.acceptance?.length ? `<ul>${s.acceptance.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</div>`).join('')
    : '<div class="muted" style="font-size:10.5px">No story cards assigned yet.</div>';
  els.drawerEvents.innerHTML = (ag.recentEvents || []).slice(0, 8).map((e) => `<div class="event-item">${esc(e.text)}</div>`).join('');
}

function renderKanbanModal() {
  if (!snapshot) return;
  els.planModalMission.textContent = snapshot.project?.mission || '';
  const cols = [{ k: 'backlog', l: 'Backlog' }, { k: 'in_progress', l: 'In Progress' }, { k: 'qa', l: 'QA Check' }, { k: 'done', l: 'Done' }];
  const stories = snapshot.plan?.stories || [];
  els.kanbanGrid.innerHTML = cols.map((c) => {
    const items = stories.filter((s) => s.status === c.k);
    return `<div class="kanban-col"><div class="kanban-col-head"><span>${c.l}</span><span>${items.length}</span></div>${items.map((st) => {
      const owner = snapshot.agents?.[st.owner];
      return `<div class="k-card"><strong>${esc(st.id)}</strong> ${esc(st.title)}<div class="k-owner">${owner ? `<img src="${relUrl(owner.portrait)}" alt="${esc(owner.name)}" />` : ''}<span>${owner ? esc(owner.name) : esc(st.owner)}</span></div></div>`;
    }).join('')}</div>`;
  }).join('');
}

function populateModals() {
  if (!snapshot) return;
  els.hireCompany.innerHTML = Object.values(snapshot.companies || {}).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  els.hirePreset.innerHTML = Object.entries(snapshot.rolePresets || {}).map(([k, p]) => `<option value="${esc(k)}">${esc(p.label)}</option>`).join('');
  els.bldgTemplate.innerHTML = Object.entries(snapshot.companyTemplates || {}).filter(([k]) => k !== 'product_hq').map(([k, t]) => `<option value="${esc(k)}">${esc(t.label)}</option>`).join('');
  const tpl = snapshot?.companyTemplates?.[els.bldgTemplate.value];
  if (tpl?.referenceArt && els.bldgPreview) els.bldgPreview.src = relUrl(tpl.referenceArt);
}

async function openUsageModal() {
  els.usageModal.classList.remove('hidden');
  let report;
  if (staticSim) {
    report = staticSim.getUsageReport();
  } else {
    try {
      const res = await fetch('./api/usage');
      report = await res.json();
    } catch {
      return;
    }
  }
  const t = report.totals || {};
  els.usageKpis.innerHTML = `
    <div class="kpi-card"><div class="k-lbl">Campus Tokens</div><div class="k-val">${fmtTok(t.totalTokens)}</div></div>
    <div class="kpi-card"><div class="k-lbl">Est. Spend (USD)</div><div class="k-val">${fmtUsd(t.estimatedCostUsd)}</div></div>
    <div class="kpi-card"><div class="k-lbl">Tool Calls</div><div class="k-val">${t.toolCalls || 0}</div></div>
    <div class="kpi-card"><div class="k-lbl">0-Token Idle Time</div><div class="k-val">${t.idleZeroTokenSeconds || 0}s</div></div>`;
  const maxTok = Math.max(1, ...(report.companies || []).map((c) => c.totalTokens));
  els.usageCompanies.innerHTML = (report.companies || []).map((c) => `
    <div class="bar-row">
      <strong>${esc(c.companyName)} (${c.activeAgents})</strong>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((c.totalTokens / maxTok) * 100)}%;background:${esc(c.accent)}"></div></div>
      <span class="mono">${fmtTok(c.totalTokens)} · ${fmtUsd(c.estimatedCostUsd)}</span>
    </div>`).join('');
  els.usageTbody.innerHTML = (report.agents || []).map((a) => `
    <tr class="${a.archived ? 'archived' : ''}">
      <td>${esc(a.name)} ${a.archived ? '(fired)' : ''}</td>
      <td>${esc(a.companyName)}</td>
      <td>${esc(a.llmModel)}</td>
      <td class="mono">${fmtTok(a.inputTokens)} / ${fmtTok(a.outputTokens)}</td>
      <td class="mono">${fmtTok(a.cacheReadTokens)}</td>
      <td class="mono"><strong>${fmtTok(a.totalTokens)}</strong></td>
      <td class="mono">${a.toolCalls || 0}</td>
      <td class="mono">${a.idleZeroTokenSeconds || 0}s</td>
      <td class="mono"><strong>${fmtUsd(a.estimatedCostUsd)}</strong></td>
    </tr>`).join('');
}

function selectAgent(agentId) {
  if (!snapshot?.agents?.[agentId]) return;
  selectedAgentId = agentId;
  fireConfirmId = null;
  chars.setSelected(agentId);
  audio.playChime(698, 0.03);
  snapshot.agents[agentId].unreadCount = 0;
  sendRpc('clear_unread', { agentId });
  const pos = chars.getActorPosition(agentId);
  if (pos) flyCameraTo([pos.x + 3.8, pos.y + 4.2, pos.z + 5.8], [pos.x + 0.5, 1.1, pos.z]);
  renderRoster();
  renderSelectedDrawer();
}

function applySnapshot(nextSnap) {
  snapshot = nextSnap;
  office.syncCompanies(snapshot);
  office.setLightingMood(snapshot.lighting || 'day');
  office.refreshWhiteboard(snapshot);
  chars.syncAgents(snapshot);
  populateModals();
  renderTopHud();
  renderRoster();
  renderBoardTicker();
  renderSelectedDrawer();
}

function handleEvent(env) {
  if (env.type === 'rpc:result') return;
  if (env.type === 'snapshot') return applySnapshot(env.snapshot);
  if (!snapshot) return;
  if (env.stats) snapshot.stats = env.stats;
  const { type, payload } = env.event || {};
  if (type === 'state:reset') return applySnapshot(payload.snapshot);
  if (type === 'mode:change') snapshot.mode = payload.mode;
  else if (type === 'lighting:change') { snapshot.lighting = payload.lighting; office.setLightingMood(payload.lighting); }
  else if (type === 'plan:sync') { snapshot.project = payload.project; snapshot.plan = payload.plan; snapshot.serverHealth = payload.serverHealth; office.refreshWhiteboard(snapshot); }
  else if (type === 'company:created') { snapshot.companies[payload.company.id] = payload.company; office.syncCompanies(snapshot); populateModals(); }
  else if (type === 'company:removed') { delete snapshot.companies[payload.companyId]; office.syncCompanies(snapshot); populateModals(); }
  else if (type === 'agent:update' || type === 'agent:spawn') {
    snapshot.agents[payload.agent.id] = payload.agent;
    if (payload.serverHealth) snapshot.serverHealth = payload.serverHealth;
    office.syncCompanies(snapshot);
    chars.syncAgents(snapshot);
  } else if (type === 'agent:remove') {
    delete snapshot.agents[payload.agentId];
    teamSelectedIds.delete(payload.agentId);
    if (payload.archivedRecord) {
      if (!Array.isArray(snapshot.archivedUsage)) snapshot.archivedUsage = [];
      snapshot.archivedUsage.unshift(payload.archivedRecord);
    }
    if (selectedAgentId === payload.agentId) selectedAgentId = null;
    office.syncCompanies(snapshot);
    chars.syncAgents(snapshot);
  } else if (type === 'usage:update') {
    if (snapshot.agents[payload.agentId]) snapshot.agents[payload.agentId].usage = payload.usage;
    if (payload.totals) { snapshot.stats.totalTokens = payload.totals.totalTokens; snapshot.stats.estimatedCostUsd = payload.totals.estimatedCostUsd; }
  } else if (type === 'agent:handoff') { chars.triggerHandoff(payload.from, payload.to, payload.text); audio.playChime(784, 0.025); }
  else if (type === 'agent:wave') chars.triggerWave(payload.agentId);
  else if (type === 'board:post') { snapshot.boardMessages.unshift(payload.message); }
  else if (type === 'chat:message') { if (!snapshot.directChats[payload.agentId]) snapshot.directChats[payload.agentId] = []; snapshot.directChats[payload.agentId].push(payload.message); }
  else if (type === 'directive:polled') { for (const d of payload.directives || []) { const m = (snapshot.directChats[d.agentId] || []).find((i) => i.directiveId === d.id); if (m) m.deliveryStatus = 'picked_up'; } }
  else if (type === 'directive:replied') { const m = (snapshot.directChats[payload.agentId] || []).find((i) => i.directiveId === payload.directiveId && i.sender === 'user'); if (m) m.deliveryStatus = 'replied'; }

  renderTopHud();
  renderRoster();
  renderBoardTicker();
  renderSelectedDrawer();
  if (els.teamModal && !els.teamModal.classList.contains('hidden')) renderTeamModal();
}

function connectWebSocket() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws`);
  wsSocket = ws;
  ws.addEventListener('open', () => { els.wsIndicator.className = 'ws-dot online'; });
  ws.addEventListener('message', (ev) => { try { handleEvent(JSON.parse(ev.data)); } catch {} });
  ws.addEventListener('close', () => { if (wsSocket === ws) wsSocket = null; els.wsIndicator.className = 'ws-dot offline'; setTimeout(connectWebSocket, 1800); });
}

// --- Modal 5: Manage Team & Departments (Bulk Fire, Move, Close Dept) ---
function updateBulkFireBtn() {
  const n = teamSelectedIds.size;
  els.teamSelectedCount.textContent = `${n} agent(s) selected`;
  els.btnBulkFire.textContent = `🔥 Fire Selected (${n})`;
  els.btnBulkFire.disabled = n === 0;
}

function renderTeamModal() {
  if (!snapshot) return;
  const companies = Object.values(snapshot.companies || {});
  const allAgents = Object.values(snapshot.agents || {});
  els.teamDeptList.innerHTML = '';

  for (const co of companies) {
    const members = allAgents.filter((a) => a.companyId === co.id);
    const card = document.createElement('div');
    card.className = 'team-dept-card';
    const isCloseConfirm = teamCloseDeptConfirmId === co.id;
    const deptAction = co.isDefault
      ? '<span class="core-badge">Core HQ</span>'
      : `<button type="button" class="fire-btn${isCloseConfirm ? ' confirm' : ''}" data-close-dept="${esc(co.id)}">${isCloseConfirm ? 'Confirm Close?' : '🏚 Close Dept'}</button>`;
    card.innerHTML = `
      <div class="team-dept-head">
        <div>
          <strong>${esc(co.name)}</strong> (${members.length})
          <div class="team-dept-meta">${esc(co.purpose)}</div>
        </div>
        <div class="team-dept-actions">
          <button type="button" class="tiny-btn" data-hire-in="${esc(co.id)}">+ Hire Here</button>
          ${deptAction}
        </div>
      </div>
      <div class="team-dept-body"></div>`;

    card.querySelector('[data-hire-in]').addEventListener('click', () => {
      populateModals();
      els.hireCompany.value = co.id;
      els.teamModal.classList.add('hidden');
      els.hireModal.classList.remove('hidden');
    });
    const closeBtn = card.querySelector('[data-close-dept]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (teamCloseDeptConfirmId !== co.id) {
          teamCloseDeptConfirmId = co.id;
          renderTeamModal();
          return;
        }
        teamCloseDeptConfirmId = null;
        sendRpc('delete_company', { companyId: co.id });
        if (activeCompanyFilter === co.id) activeCompanyFilter = 'all';
        audio.playChime(360, 0.04);
      });
    }

    const body = card.querySelector('.team-dept-body');
    if (!members.length) {
      body.innerHTML = '<div class="muted" style="padding:8px 10px;font-size:10.5px;">No active agents in this department.</div>';
    }
    for (const ag of members) {
      const row = document.createElement('div');
      row.className = 'team-agent-row';
      const u = ag.usage || {};
      const moveOpts = companies.map((c) => `<option value="${esc(c.id)}"${c.id === ag.companyId ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
      const isFireConfirm = rosterFireConfirmId === ag.id;
      row.innerHTML = `
        <input type="checkbox" class="team-chk" data-id="${esc(ag.id)}" ${teamSelectedIds.has(ag.id) ? 'checked' : ''} />
        <img src="${relUrl(ag.portrait)}" alt="${esc(ag.name)}" />
        <div class="team-agent-info">
          <strong>${esc(ag.name)}</strong> <span style="display:inline;color:var(--ink-muted);font-size:10px;">· ${esc(ag.title)}</span>
          <span>${esc(ag.llmModel)} · ⚡ ${fmtTok(u.totalTokens || 0)} · ${fmtUsd(u.estimatedCostUsd || 0)}</span>
        </div>
        <select class="team-move-select" title="Move to another building">${moveOpts}</select>
        <button type="button" class="roster-fire-btn${isFireConfirm ? ' confirm' : ''}">${isFireConfirm ? 'Confirm?' : '🔥 Fire'}</button>`;
      row.querySelector('.team-chk').addEventListener('change', (e) => {
        if (e.target.checked) teamSelectedIds.add(ag.id);
        else teamSelectedIds.delete(ag.id);
        updateBulkFireBtn();
      });
      row.querySelector('.team-move-select').addEventListener('change', (e) => {
        sendRpc('move_agent', { agentId: ag.id, companyId: e.target.value });
        audio.playChime(659, 0.03);
      });
      row.querySelector('.roster-fire-btn').addEventListener('click', () => {
        if (rosterFireConfirmId !== ag.id) {
          rosterFireConfirmId = ag.id;
          renderTeamModal();
          return;
        }
        rosterFireConfirmId = null;
        sendRpc('fire_agent', { agentId: ag.id, reason: 'Dismissed from Team Manager' });
        audio.playChime(392, 0.03);
      });
      body.appendChild(row);
    }
    els.teamDeptList.appendChild(card);
  }

  updateBulkFireBtn();
  const archived = snapshot.archivedUsage || [];
  els.archivedCount.textContent = String(archived.length);
  els.teamArchivedList.innerHTML = archived.length
    ? archived.slice(0, 20).map((a) => `<div>• <strong>${esc(a.name)}</strong> (${esc(a.companyName || '')}) — ${fmtTok(a.totalTokens || 0)} · ${fmtUsd(a.estimatedCostUsd || 0)} <em>${esc(a.reason || '')}</em></div>`).join('')
    : '<div class="muted">No dismissed agents yet.</div>';
}

// --- Modal 6: Smart Staffer Grill-Me Wizard ---
function initStafferWizard() {
  const typeQ = GRILL_QUESTIONS.find((q) => q.id === 'projectType');
  const delivQ = GRILL_QUESTIONS.find((q) => q.id === 'deliverables');
  if (typeQ) {
    els.stfTypes.innerHTML = typeQ.options.map((o) => `<button type="button" class="staffer-pill${o.id === selectedProjectType ? ' active' : ''}" data-type="${esc(o.id)}">${esc(o.label)}<small>${esc(o.hint)}</small></button>`).join('');
    els.stfTypes.querySelectorAll('.staffer-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedProjectType = btn.dataset.type;
        els.stfTypes.querySelectorAll('.staffer-pill').forEach((b) => b.classList.toggle('active', b.dataset.type === selectedProjectType));
      });
    });
  }
  if (delivQ) {
    els.stfDelivs.innerHTML = delivQ.options.map((o) => `<label class="staffer-check"><input type="checkbox" name="stf-deliv" value="${esc(o.id)}" /><span>${esc(o.label)}</span></label>`).join('');
  }
}

function renderStafferReview() {
  if (!stafferPlan) return;
  const activeDepts = stafferPlan.departments.filter((d) => d.enabled).length;
  const activeAgents = stafferPlan.agents.filter((a) => a.enabled).length;
  els.stafferSummary.innerHTML = `
    <strong>${esc(stafferPlan.projectName)}</strong> — ${activeAgents} active agent(s) across ${activeDepts} department(s) · <strong>${esc(stafferPlan.estimatedCostTier)}</strong>
    <ul>${(stafferPlan.rationale || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`;

  els.stafferDepts.innerHTML = stafferPlan.departments.map((d, idx) => `
    <label class="staffer-check">
      <input type="checkbox" data-dept-idx="${idx}" ${d.enabled ? 'checked' : ''} ${d.id === 'main-hq' ? 'disabled' : ''} />
      <span><strong>${esc(d.name)}</strong><br/><small class="muted">${esc(d.reason)}</small></span>
    </label>`).join('');
  els.stafferDepts.querySelectorAll('[data-dept-idx]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const d = stafferPlan.departments[Number(e.target.dataset.deptIdx)];
      d.enabled = e.target.checked;
      stafferPlan.agents.forEach((a) => { if (a.companyId === d.id) a.enabled = d.enabled; });
      renderStafferReview();
    });
  });

  const modelChoices = ['Gemini 4 Neon', 'Gemini 4 Carbon', 'Gemini 4 Hydrogen', 'Gemini 4 Helium'];
  els.stafferAgents.innerHTML = stafferPlan.agents.map((a, idx) => {
    const deptName = stafferPlan.departments.find((d) => d.id === a.companyId)?.name || a.companyId;
    const opts = modelChoices.map((m) => `<option value="${m}"${m === a.llmModel ? ' selected' : ''}>${m.replace('Gemini 4 ', '')}</option>`).join('');
    return `
      <div class="staffer-agent-row">
        <input type="checkbox" data-ag-idx="${idx}" ${a.enabled ? 'checked' : ''} />
        <div class="sa-meta">
          <strong>${esc(a.name)}</strong> — ${esc(a.title)} ${a.isLeadership ? '<span class="lead-badge">LEAD</span>' : ''}
          <small>${esc(deptName)} · ${esc(a.reason)}</small>
        </div>
        <select class="team-move-select" data-ag-model="${idx}">${opts}</select>
      </div>`;
  }).join('');
  els.stafferAgents.querySelectorAll('[data-ag-idx]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      stafferPlan.agents[Number(e.target.dataset.agIdx)].enabled = e.target.checked;
      renderStafferReview();
    });
  });
  els.stafferAgents.querySelectorAll('[data-ag-model]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      stafferPlan.agents[Number(e.target.dataset.agModel)].llmModel = e.target.value;
    });
  });

  els.stafferStories.innerHTML = (stafferPlan.stories || []).map((s) => `<div class="story-card"><strong>${esc(s.id)} — ${esc(s.title)}</strong> <span class="muted">(@${esc(s.owner)})</span></div>`).join('');
}

// --- Modal 7: Download Plugin & Connect AI Platforms ---
const PLATFORM_SNIPPETS = {
  antigravity: `# macOS / Linux (Node.js 20+):
git clone https://github.com/mhamadalshame21334-oss/company-swarm-plugin.git
cd company-swarm-plugin
./install.sh --platform antigravity

# Windows (PowerShell):
git clone https://github.com/mhamadalshame21334-oss/company-swarm-plugin.git
cd company-swarm-plugin
.\\install.ps1 -Platform antigravity

# Then in any Antigravity chat run:
/company Build a cozy 3D indie game with launch trailer`,
  'claude-code': `# Install skill, plugin & MCP into Claude Code:
./install.sh --platform claude
# (or Windows: .\\install.ps1 -Platform claude)

# Or add the plugin repo directly inside Claude Code:
/plugin marketplace add https://github.com/mhamadalshame21334-oss/company-swarm-plugin
# Then invoke /company in any project!`,
  'claude-desktop': `{
  "mcpServers": {
    "company-office": {
      "command": "node",
      "args": ["/ABS/PATH/TO/company-swarm-plugin/mcp/company-mcp.mjs"]
    }
  }
}
// macOS: ~/Library/Application Support/Claude/claude_desktop_config.json
// Windows: %APPDATA%\\Claude\\claude_desktop_config.json
// Linux: ~/.config/Claude/claude_desktop_config.json`,
  cursor: `# One-line install for Cursor & Windsurf rules + MCP:
./install.sh --platform cursor
./install.sh --platform windsurf

# Or copy into your project repo:
.cursor/rules/company.mdc
.windsurf/rules/company.md
platforms/cursor-mcp.json -> ~/.cursor/mcp.json`,
  codex: `# Install /company universal skill for OpenAI Codex:
./install.sh --platform codex

# Or drop root AGENTS.md + skills/company/SKILL.md
# into any ChatGPT Project, Codex repo, or custom GPT!`,
  'remote-mcp': `# Deploy server/office-server.mjs (Render, Railway, Fly, Docker):
docker build -t company-office .
docker run -p 8080:8080 -e COMPANY_MCP_TOKEN="YOUR_SECRET" company-office

# Streamable HTTP MCP Endpoint (12 tools):
POST https://YOUR-DOMAIN/mcp
Authorization: Bearer YOUR_SECRET

# Legacy SSE MCP Endpoint:
GET https://YOUR-DOMAIN/sse?token=YOUR_SECRET`,
};

async function openDownloadModal() {
  els.downloadModal.classList.remove('hidden');
  try {
    const res = await fetch('./downloads/company-swarm-plugin-v2.0.0.zip', { method: 'HEAD' });
    if (res.ok && res.headers.get('content-type')?.includes('zip')) {
      els.dlFullLink.href = './downloads/company-swarm-plugin-v2.0.0.zip';
      els.dlFullLink.removeAttribute('target');
      els.dlFullLink.setAttribute('download', '');
    }
  } catch {}
  const activeTab = els.platformTabs.querySelector('.plat-tab.active')?.dataset.plat || 'antigravity';
  els.platformSnippet.textContent = PLATFORM_SNIPPETS[activeTab] || PLATFORM_SNIPPETS.antigravity;
}

// 3D Raycasting for Agents, Company Signboards, War Room Whiteboard & Empty Plot Signposts
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...chars.pickables, ...office.interactiveObjects], false);
  if (!hits.length) return;
  const d = hits[0].object.userData;
  if (d.interactiveType === 'agent') selectAgent(d.agentId);
  else if (d.interactiveType === 'whiteboard') { renderKanbanModal(); els.planModal.classList.remove('hidden'); }
  else if (d.interactiveType === 'empty_plot') { els.buildingModal.classList.remove('hidden'); }
  else if (d.interactiveType === 'company') {
    activeCompanyFilter = d.companyId;
    const cam = office.getCameraForCompany(d.companyId, snapshot);
    flyCameraTo(cam.pos, cam.target);
    renderTopHud(); renderRoster();
  }
});

// UI Wiring
els.lightingSelect.addEventListener('change', (e) => {
  office.setLightingMood(e.target.value);
  document.body.dataset.lighting = e.target.value;
  sendRpc('lighting', { lighting: e.target.value });
});
els.btnAudio.addEventListener('click', () => {
  const on = audio.toggle(); els.btnAudio.textContent = on ? '🔊' : '🔇'; els.btnAudio.setAttribute('aria-pressed', String(on));
});
document.getElementById('btn-plan').addEventListener('click', () => { renderKanbanModal(); els.planModal.classList.remove('hidden'); });
document.getElementById('btn-staffer').addEventListener('click', () => {
  initStafferWizard();
  els.stafferForm.classList.remove('hidden');
  els.stafferReview.classList.add('hidden');
  els.stafferModal.classList.remove('hidden');
});
document.getElementById('btn-team').addEventListener('click', () => {
  teamCloseDeptConfirmId = null;
  renderTeamModal();
  els.teamModal.classList.remove('hidden');
});
document.getElementById('btn-download').addEventListener('click', openDownloadModal);
document.getElementById('btn-hire').addEventListener('click', () => { populateModals(); els.hireModal.classList.remove('hidden'); });
document.getElementById('btn-building').addEventListener('click', () => { populateModals(); els.buildingModal.classList.remove('hidden'); });
document.getElementById('btn-usage').addEventListener('click', openUsageModal);

els.btnBulkFire.addEventListener('click', () => {
  if (!teamSelectedIds.size) return;
  const ids = [...teamSelectedIds];
  teamSelectedIds.clear();
  sendRpc('bulk_fire_agents', { agentIds: ids, reason: 'Bulk dismissed from Team Manager' });
  audio.playChime(350, 0.04);
});

els.stafferForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const deliverables = [...document.querySelectorAll('input[name="stf-deliv"]:checked')].map((el) => el.value);
  stafferPlan = recommendStaffing({
    goal: els.stfGoal.value.trim(),
    projectType: selectedProjectType,
    deliverables,
    scope: els.stfScope.value,
    budget: els.stfBudget.value,
    leadership: els.stfLeadership.value,
  });
  els.stafferForm.classList.add('hidden');
  els.stafferReview.classList.remove('hidden');
  renderStafferReview();
});
document.getElementById('btn-staffer-back').addEventListener('click', () => {
  els.stafferReview.classList.add('hidden');
  els.stafferForm.classList.remove('hidden');
});
document.getElementById('btn-staffer-apply').addEventListener('click', () => {
  if (!stafferPlan) return;
  sendRpc('apply_staffing', { payload: stafferPlan });
  els.stafferModal.classList.add('hidden');
  flyCameraTo(CAMERA_PRESETS.campus.pos, CAMERA_PRESETS.campus.target);
  audio.playChime(784, 0.05);
});

els.platformTabs.querySelectorAll('.plat-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    els.platformTabs.querySelectorAll('.plat-tab').forEach((t) => t.classList.toggle('active', t === tab));
    els.platformSnippet.textContent = PLATFORM_SNIPPETS[tab.dataset.plat] || '';
  });
});
document.getElementById('btn-copy-snippet').addEventListener('click', (e) => {
  navigator.clipboard?.writeText(els.platformSnippet.textContent || '').catch(() => {});
  e.target.textContent = 'Copied!';
  setTimeout(() => { e.target.textContent = 'Copy'; }, 1200);
});

document.querySelectorAll('[data-close-modal]').forEach((b) => {
  b.addEventListener('click', () => document.getElementById(b.dataset.closeModal).classList.add('hidden'));
});
document.querySelectorAll('.modal-backdrop').forEach((m) => {
  m.addEventListener('click', (e) => { if (e.target === m) m.classList.add('hidden'); });
});

let pixelMode = false;
function applyPixelRatio() {
  renderer.setPixelRatio(pixelMode ? 0.48 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.classList.toggle('pixel-mode', pixelMode);
  els.btnPixel?.classList.toggle('active', pixelMode);
}
els.btnPixel?.addEventListener('click', () => { pixelMode = !pixelMode; applyPixelRatio(); });

els.bldgTemplate.addEventListener('change', () => {
  const tpl = snapshot?.companyTemplates?.[els.bldgTemplate.value];
  if (tpl) {
    document.getElementById('bldg-purpose').value = tpl.defaultPurpose;
    els.bldgColor.value = tpl.palette.accent;
    if (tpl.referenceArt && els.bldgPreview) els.bldgPreview.src = relUrl(tpl.referenceArt);
  }
});

els.hireForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendRpc('hire_agent', {
    payload: {
      name: document.getElementById('hire-name').value.trim(),
      companyId: els.hireCompany.value,
      rolePreset: els.hirePreset.value,
      title: document.getElementById('hire-title').value.trim(),
      llmModel: document.getElementById('hire-model').value,
      brief: document.getElementById('hire-brief').value.trim(),
    },
  });
  els.hireForm.reset();
  els.hireModal.classList.add('hidden');
  audio.playChime(740, 0.04);
});

els.buildingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  sendRpc('create_company', {
    payload: {
      template: els.bldgTemplate.value,
      name: document.getElementById('bldg-name').value.trim(),
      purpose: document.getElementById('bldg-purpose').value.trim(),
      accentColor: els.bldgColor.value,
      spawnStarterTeam: document.getElementById('bldg-starter').checked,
    },
  });
  els.buildingForm.reset();
  els.buildingModal.classList.add('hidden');
  flyCameraTo(CAMERA_PRESETS.campus.pos, CAMERA_PRESETS.campus.target);
  audio.playChime(659, 0.05);
});

els.btnFire.addEventListener('click', () => {
  if (!selectedAgentId) return;
  if (fireConfirmId !== selectedAgentId) {
    fireConfirmId = selectedAgentId;
    renderSelectedDrawer();
    return;
  }
  const id = selectedAgentId;
  fireConfirmId = null;
  sendRpc('fire_agent', { agentId: id, reason: 'Dismissed from Campus UI' });
  els.drawer.classList.add('closed');
  audio.playChime(392, 0.03);
});

els.btnSprint.addEventListener('click', () => {
  sprintRunning = !sprintRunning;
  els.btnSprint.textContent = sprintRunning ? '⏸ Pause' : '▶ Sprint';
  els.btnSprint.classList.toggle('running', sprintRunning);
  sendRpc('demo', { action: sprintRunning ? 'start' : 'stop', intervalMs: 6500 });
});

document.getElementById('btn-toggle-roster').addEventListener('click', () => { els.rosterPanel.classList.add('collapsed'); els.rosterReopen.classList.remove('hidden'); });
els.rosterReopen.addEventListener('click', () => { els.rosterPanel.classList.remove('collapsed'); els.rosterReopen.classList.add('hidden'); });
document.getElementById('btn-board-expand').addEventListener('click', (e) => { const hidden = els.boardDrawer.classList.toggle('hidden'); e.target.textContent = hidden ? 'Feed ▴' : 'Feed ▾'; });
document.getElementById('btn-close-drawer').addEventListener('click', () => { selectedAgentId = null; fireConfirmId = null; chars.setSelected(null); els.drawer.classList.add('closed'); renderRoster(); flyCameraTo(CAMERA_PRESETS.campus.pos, CAMERA_PRESETS.campus.target); });

document.querySelectorAll('.drawer-tabs .tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.drawer-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

document.getElementById('btn-copy-mention').addEventListener('click', (e) => {
  if (!selectedAgentId) return;
  navigator.clipboard?.writeText(`@${selectedAgentId}`).catch(() => {});
  e.target.textContent = 'Copied!';
  setTimeout(() => { e.target.textContent = 'Copy @mention'; }, 1200);
});

document.querySelectorAll('.quick-prompts .chip').forEach((chip) => {
  chip.addEventListener('click', () => { els.chatInput.value = chip.dataset.q; els.chatForm.requestSubmit(); });
});

els.chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedAgentId) return;
  const message = els.chatInput.value.trim();
  if (!message) return;
  els.chatInput.value = '';
  sendRpc('chat', { agentId: selectedAgentId, message, forceDirective: els.chkDirective.checked });
  audio.playChime(880, 0.03);
});

document.querySelectorAll('[data-agent-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!selectedAgentId) return;
    const action = btn.dataset.agentAction;
    const partner = Object.keys(snapshot?.agents || {}).find((id) => id !== selectedAgentId && snapshot.agents[id].companyId !== snapshot.agents[selectedAgentId].companyId) || 'architect';
    sendRpc('agent_action', { agentId: selectedAgentId, action, to: action === 'handoff' ? partner : undefined });
  });
});

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

const clock = new THREE.Clock();
let elapsed = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  if (cameraAnim) {
    cameraAnim.elapsed += dt;
    const t = Math.min(1, cameraAnim.elapsed / cameraAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, ease);
    controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, ease);
    if (t >= 1) cameraAnim = null;
  }
  controls.update();
  office.updateEnvironment(dt, elapsed, snapshot);
  chars.update(dt, camera, window.innerWidth, window.innerHeight, snapshot?.companyZoneTargets);
  renderer.render(scene, camera);
}

async function boot() {
  try {
    chars.loadModel('./assets/models/agency-creative.glb').catch(() => {});
    chars.loadModel('./assets/models/specialist.glb').catch(() => {});
    chars.loadModel('./assets/models/overflow-dev.glb').catch(() => {});
    let initial = null;
    try {
      const res = await fetch('./api/state', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        initial = await res.json();
      }
    } catch {}
    if (initial) {
      applySnapshot(initial);
      connectWebSocket();
    } else {
      staticSim = createStaticCampusSim(handleEvent);
      applySnapshot(staticSim.getSnapshot());
      els.wsIndicator.className = 'ws-dot online';
      els.wsIndicator.title = 'Interactive Browser Sandbox (GitHub Pages)';
    }
  } catch (err) {
    console.error('[company-office] Boot failed:', err);
  } finally {
    setTimeout(() => els.loading.classList.add('done'), 420);
  }
  animate();
}
boot();
