import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { OfficeAudioEngine } from './audio-engine.js';
import { CharacterManager } from './character-manager.js';
import { CAMERA_PRESETS, buildOfficeScene } from './scene-builder.js';

const audio = new OfficeAudioEngine();

const els = {
  container: document.getElementById('canvas-container'),
  nameplates: document.getElementById('nameplate-layer'),
  loading: document.getElementById('loading-overlay'),
  projectName: document.getElementById('project-name'),
  projectPhase: document.getElementById('project-phase'),
  modePill: document.getElementById('mode-pill'),
  statWorking: document.getElementById('stat-working'),
  statWarRoom: document.getElementById('stat-warroom'),
  statLounge: document.getElementById('stat-lounge'),
  statStories: document.getElementById('stat-stories'),
  rosterPanel: document.getElementById('roster-panel'),
  rosterList: document.getElementById('roster-list'),
  rosterReopen: document.getElementById('roster-reopen'),
  tickerLatest: document.getElementById('ticker-latest'),
  boardDrawer: document.getElementById('board-drawer'),
  wsIndicator: document.getElementById('ws-indicator'),
  lightingSelect: document.getElementById('lighting-select'),
  btnAudio: document.getElementById('btn-audio'),
  btnPlan: document.getElementById('btn-plan'),
  btnSprint: document.getElementById('btn-sprint'),
  drawer: document.getElementById('agent-drawer'),
  drawerPortrait: document.getElementById('drawer-portrait'),
  drawerName: document.getElementById('drawer-name'),
  drawerStatus: document.getElementById('drawer-status-badge'),
  drawerRole: document.getElementById('drawer-role'),
  drawerZone: document.getElementById('drawer-zone'),
  drawerModel: document.getElementById('drawer-model'),
  drawerSteps: document.getElementById('drawer-steps'),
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
};

let snapshot = null;
let selectedAgentId = null;
let sprintRunning = false;
let cameraAnim = null;

// --- Three.js Renderer, Scene & Controls ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(...CAMERA_PRESETS.overview.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
els.container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minDistance = 4.2;
controls.maxDistance = 36;
controls.target.set(...CAMERA_PRESETS.overview.target);

const office = buildOfficeScene(scene);
const chars = new CharacterManager(scene, office.navGrid, els.nameplates, (agentId) => selectAgent(agentId));

// Smooth damped camera transition
function flyCameraTo(pos, target, duration = 0.7) {
  cameraAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...target),
    elapsed: 0,
    duration,
  };
}

// Cancel fly-to if user drags manually
controls.addEventListener('start', () => { cameraAnim = null; });

function renderTopHud() {
  if (!snapshot) return;
  els.projectName.textContent = snapshot.project?.name || 'Company 3D Swarm Office';
  els.projectPhase.textContent = snapshot.project?.phase || 'Ready';
  els.modePill.textContent = snapshot.mode === 'live' ? '● LIVE SWARM' : '● DEMO';
  els.modePill.className = `mode-pill ${snapshot.mode === 'live' ? 'live' : 'demo'}`;
  els.statWorking.textContent = String(snapshot.stats?.workingCount ?? 0);
  els.statWarRoom.textContent = String(snapshot.stats?.warRoomCount ?? 0);
  els.statLounge.textContent = String(snapshot.stats?.loungeCount ?? 0);
  els.statStories.textContent = `${snapshot.stats?.storiesDone ?? 0}/${snapshot.stats?.storiesTotal ?? 0}`;
  document.body.dataset.lighting = snapshot.lighting || 'day';
  els.lightingSelect.value = snapshot.lighting || 'day';
}

function renderRoster() {
  if (!snapshot) return;
  const groups = new Map();
  for (const ag of Object.values(snapshot.agents || {})) {
    const dep = ag.department || 'Engineering';
    if (!groups.has(dep)) groups.set(dep, []);
    groups.get(dep).push(ag);
  }
  const order = ['Leadership', 'Studio', 'Engineering', 'Verification'];
  els.rosterList.innerHTML = '';
  for (const dep of order) {
    const list = groups.get(dep);
    if (!list?.length) continue;
    const lbl = document.createElement('div');
    lbl.className = 'dept-label';
    lbl.textContent = dep;
    els.rosterList.appendChild(lbl);
    for (const ag of list) {
      const card = document.createElement('div');
      card.className = `roster-card${ag.id === selectedAgentId ? ' selected' : ''}`;
      card.dataset.agentId = ag.id;
      const unread = ag.unreadCount > 0 && ag.id !== selectedAgentId
        ? `<span class="unread-badge">${ag.unreadCount}</span>` : '';
      card.innerHTML = `
        <img class="roster-avatar pixel-art" src="${ag.portrait}" alt="${ag.name}" />
        <div class="roster-info">
          <div class="roster-top">
            <span class="roster-name">${ag.name}</span>
            <span style="display:flex;align-items:center;gap:4px">${unread}<span class="dot ${ag.status}"></span></span>
          </div>
          <div class="roster-title">${ag.title}</div>
          <div class="roster-act">${escapeHtml(ag.currentActivity || '')}</div>
        </div>`;
      card.addEventListener('click', () => selectAgent(ag.id));
      els.rosterList.appendChild(card);
    }
  }
}

function renderBoardTicker() {
  const msgs = snapshot?.boardMessages || [];
  if (!msgs.length) {
    els.tickerLatest.textContent = 'No /swarm board traffic yet.';
    return;
  }
  const top = msgs[0];
  els.tickerLatest.textContent = `@${top.from}: ${top.text}`;
  els.boardDrawer.innerHTML = msgs
    .slice(0, 16)
    .map(
      (m) => `<div class="board-item"><span class="board-from">@${escapeHtml(m.from)}</span><span>${escapeHtml(m.text)}</span></div>`,
    )
    .join('');
}

function renderMonitorLines(lines = [], type = 'code') {
  return lines
    .map((raw) => {
      const s = escapeHtml(String(raw));
      let cls = '';
      if (raw.startsWith('+ ')) cls = 'add';
      else if (raw.startsWith('- ')) cls = 'del';
      else if (raw.startsWith('@@')) cls = 'hunk';
      else if (raw.startsWith('[PASS]') || raw.includes('PASSED')) cls = 'pass';
      else if (raw.startsWith('$ ')) cls = 'cmd';
      else if (raw.startsWith('#') || type === 'prd' && raw.startsWith('Sprint')) cls = 'hdr';
      return `<span class="mon-line ${cls}">${s}</span>`;
    })
    .join('\n');
}

function renderChat(agentId) {
  const msgs = snapshot?.directChats?.[agentId] || [];
  els.chatMessages.innerHTML = msgs
    .map((m) => {
      const tagLabel =
        m.deliveryStatus === 'replied' ? '✅ Swarm Agent' :
        m.deliveryStatus === 'picked_up' ? '🔵 Picked Up' :
        m.deliveryStatus === 'queued' ? '📨 Queued for Swarm' :
        '⚡ Instant Telemetry';
      const formatted = escapeHtml(m.text)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code class="mono">$1</code>');
      return `<div class="chat-msg ${m.sender}">
        <div>${formatted}</div>
        <div class="chat-meta">
          <span class="delivery-tag ${m.deliveryStatus || 'instant'}">${tagLabel}</span>
          <span>${new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>`;
    })
    .join('');
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

function renderSelectedDrawer() {
  if (!selectedAgentId || !snapshot?.agents?.[selectedAgentId]) {
    els.drawer.classList.add('closed');
    return;
  }
  const ag = snapshot.agents[selectedAgentId];
  els.drawer.classList.remove('closed');
  els.drawerPortrait.src = ag.portrait;
  els.drawerName.textContent = ag.name;
  els.drawerStatus.textContent = ag.status.replace('_', ' ');
  els.drawerStatus.className = `status-badge ${ag.status}`;
  els.drawerRole.textContent = `${ag.title} • ${ag.department}`;
  els.drawerZone.textContent =
    ag.targetZone === 'war_room' ? 'War Room' : ag.targetZone === 'lounge' ? 'Espresso Lounge' : 'Workstation';
  els.drawerModel.textContent = ag.llmModel || 'Gemini 4';
  els.drawerSteps.textContent = `${ag.stepsCount || 0} steps`;
  els.drawerSpeech.textContent = `“${ag.spokenStatus || ag.currentActivity}”`;

  els.screenTitle.textContent = ag.screenTitle || ag.activeFile || 'workspace';
  els.screenTypeBadge.textContent = (ag.screenType || 'code').toUpperCase();
  els.screenContent.innerHTML = renderMonitorLines(ag.screenLines || [], ag.screenType);
  els.screenFileLabel.textContent = ag.activeFile || '';

  renderChat(ag.id);

  const stories = (snapshot.plan?.stories || []).filter((s) => s.owner === ag.id);
  els.drawerStories.innerHTML = stories.length
    ? stories
        .map(
          (s) => `<div class="story-card">
            <strong>${escapeHtml(s.id)} — ${escapeHtml(s.title)}</strong>
            <div class="muted" style="font-size:10px;margin-top:2px">Status: ${escapeHtml(s.status.replace('_', ' '))}</div>
            ${s.acceptance?.length ? `<ul>${s.acceptance.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
          </div>`,
        )
        .join('')
    : '<div class="muted" style="font-size:11px">No story cards assigned yet.</div>';

  els.drawerEvents.innerHTML = (ag.recentEvents || [])
    .slice(0, 10)
    .map((e) => `<div class="event-item">${escapeHtml(e.text)}</div>`)
    .join('');
}

function renderKanbanModal() {
  if (!snapshot) return;
  els.planModalMission.textContent = snapshot.project?.mission || '';
  const cols = [
    { key: 'backlog', label: 'Backlog' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'qa', label: 'In QA Verification' },
    { key: 'done', label: 'Done' },
  ];
  const stories = snapshot.plan?.stories || [];
  els.kanbanGrid.innerHTML = cols
    .map((c) => {
      const items = stories.filter((s) => s.status === c.key);
      return `<div class="kanban-col">
        <div class="kanban-col-head"><span>${c.label}</span><span>${items.length}</span></div>
        ${items
          .map((st) => {
            const owner = snapshot.agents?.[st.owner];
            return `<div class="k-card">
              <strong>${escapeHtml(st.id)}</strong> ${escapeHtml(st.title)}
              <div class="k-owner">
                ${owner ? `<img class="pixel-art" src="${owner.portrait}" alt="${owner.name}" />` : ''}
                <span>${owner ? `${owner.name} (${st.owner})` : escapeHtml(st.owner)}</span>
              </div>
            </div>`;
          })
          .join('')}
      </div>`;
    })
    .join('');
}

let wsSocket = null;
let rpcSeq = 0;

function sendRpc(rpc, payload = {}, fallbackHttp = null) {
  if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
    wsSocket.send(JSON.stringify({ rpc, reqId: ++rpcSeq, ...payload }));
    return Promise.resolve({ via: 'ws' });
  }
  if (fallbackHttp) {
    return fetch(fallbackHttp.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fallbackHttp.body || {}),
    });
  }
  return Promise.resolve({ via: 'noop' });
}

function selectAgent(agentId) {
  if (!snapshot?.agents?.[agentId]) return;
  selectedAgentId = agentId;
  chars.setSelected(agentId);
  audio.playChime(698.46, 0.03);
  snapshot.agents[agentId].unreadCount = 0;
  sendRpc('clear_unread', { agentId }, { url: `/api/agents/${encodeURIComponent(agentId)}/clear-unread` }).catch(() => {});

  const pos = chars.getActorPosition(agentId);
  if (pos) {
    flyCameraTo([pos.x + 3.6, pos.y + 3.4, pos.z + 4.8], [pos.x + 0.6, 1.05, pos.z]);
  }
  renderRoster();
  renderSelectedDrawer();
}

function applySnapshot(nextSnap) {
  snapshot = nextSnap;
  office.ensureCoreDesks(snapshot.agents || {});
  office.setLightingMood(snapshot.lighting || 'day');
  office.refreshWhiteboard(snapshot);
  chars.syncAgents(snapshot);
  renderTopHud();
  renderRoster();
  renderBoardTicker();
  renderSelectedDrawer();
  if (!els.planModal.classList.contains('hidden')) renderKanbanModal();
}

function handleRealtimeEvent(envelope) {
  if (envelope.type === 'rpc:result') return;
  if (envelope.type === 'snapshot') {
    applySnapshot(envelope.snapshot);
    return;
  }
  if (!snapshot) return;
  if (envelope.stats) snapshot.stats = envelope.stats;

  const { type, payload } = envelope.event || {};
  if (type === 'state:reset') {
    applySnapshot(payload.snapshot);
    return;
  }
  if (type === 'mode:change') {
    snapshot.mode = payload.mode;
  } else if (type === 'lighting:change') {
    snapshot.lighting = payload.lighting;
    office.setLightingMood(payload.lighting);
  } else if (type === 'plan:sync') {
    snapshot.project = payload.project;
    snapshot.plan = payload.plan;
    snapshot.serverHealth = payload.serverHealth;
    office.refreshWhiteboard(snapshot);
    if (!els.planModal.classList.contains('hidden')) renderKanbanModal();
    audio.playChime(587.33, 0.035);
  } else if (type === 'agent:update' || type === 'agent:spawn') {
    snapshot.agents[payload.agent.id] = payload.agent;
    if (payload.serverHealth) snapshot.serverHealth = payload.serverHealth;
    office.ensureCoreDesks(snapshot.agents);
    chars.syncAgents(snapshot);
  } else if (type === 'agent:remove') {
    delete snapshot.agents[payload.agentId];
    chars.syncAgents(snapshot);
  } else if (type === 'agent:handoff') {
    chars.triggerHandoff(payload.from, payload.to, payload.text);
    audio.playChime(784, 0.025);
  } else if (type === 'agent:wave') {
    chars.triggerWave(payload.agentId);
  } else if (type === 'board:post') {
    snapshot.boardMessages.unshift(payload.message);
    if (snapshot.boardMessages.length > 50) snapshot.boardMessages.length = 50;
  } else if (type === 'chat:message') {
    const { agentId, message } = payload;
    if (!snapshot.directChats[agentId]) snapshot.directChats[agentId] = [];
    snapshot.directChats[agentId].push(message);
  } else if (type === 'directive:polled') {
    for (const d of payload.directives || []) {
      const list = snapshot.directChats[d.agentId] || [];
      const m = list.find((item) => item.directiveId === d.id);
      if (m) m.deliveryStatus = 'picked_up';
    }
  } else if (type === 'directive:replied') {
    const list = snapshot.directChats[payload.agentId] || [];
    const m = list.find((item) => item.directiveId === payload.directiveId && item.sender === 'user');
    if (m) m.deliveryStatus = 'replied';
  }

  renderTopHud();
  renderRoster();
  renderBoardTicker();
  if (selectedAgentId) renderSelectedDrawer();
}

function connectWebSocket() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws`);
  wsSocket = ws;
  ws.addEventListener('open', () => {
    els.wsIndicator.className = 'ws-dot online';
  });
  ws.addEventListener('message', (ev) => {
    try {
      handleRealtimeEvent(JSON.parse(ev.data));
    } catch {
      // Ignore malformed frame
    }
  });
  ws.addEventListener('close', () => {
    if (wsSocket === ws) wsSocket = null;
    els.wsIndicator.className = 'ws-dot offline';
    setTimeout(connectWebSocket, 1800);
  });
}

// --- Raycasting for 3D Agent & Whiteboard clicks ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const targets = [...chars.pickables, ...office.interactiveObjects];
  const hits = raycaster.intersectObjects(targets, false);
  if (!hits.length) return;
  const data = hits[0].object.userData;
  if (data.interactiveType === 'agent') {
    selectAgent(data.agentId);
  } else if (data.interactiveType === 'whiteboard') {
    renderKanbanModal();
    els.planModal.classList.remove('hidden');
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...chars.pickables, ...office.interactiveObjects], false);
  renderer.domElement.style.cursor = hits.length ? 'pointer' : 'grab';
});

// --- UI Event Wiring ---
document.querySelectorAll('.room-pills .pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.room-pills .pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const preset = CAMERA_PRESETS[btn.dataset.cam] || CAMERA_PRESETS.overview;
    flyCameraTo(preset.pos, preset.target);
  });
});

els.lightingSelect.addEventListener('change', (e) => {
  const mood = e.target.value;
  office.setLightingMood(mood);
  document.body.dataset.lighting = mood;
  sendRpc('lighting', { lighting: mood }, { url: '/api/lighting', body: { lighting: mood } }).catch(() => {});
});

els.btnAudio.addEventListener('click', () => {
  const on = audio.toggle();
  els.btnAudio.textContent = on ? '🔊' : '🔇';
  els.btnAudio.setAttribute('aria-pressed', String(on));
});

els.btnPlan.addEventListener('click', () => {
  renderKanbanModal();
  els.planModal.classList.remove('hidden');
});
document.getElementById('btn-close-modal').addEventListener('click', () => els.planModal.classList.add('hidden'));
els.planModal.addEventListener('click', (e) => {
  if (e.target === els.planModal) els.planModal.classList.add('hidden');
});

els.btnSprint.addEventListener('click', async () => {
  sprintRunning = !sprintRunning;
  els.btnSprint.textContent = sprintRunning ? '⏸ Pause' : '▶ Sprint';
  els.btnSprint.classList.toggle('running', sprintRunning);
  const action = sprintRunning ? 'start' : 'stop';
  await sendRpc('demo', { action, intervalMs: 6500 }, { url: '/api/demo/simulate', body: { action, intervalMs: 6500 } }).catch(() => {});
});

document.getElementById('btn-toggle-roster').addEventListener('click', () => {
  els.rosterPanel.classList.add('collapsed');
  els.rosterReopen.classList.remove('hidden');
});
els.rosterReopen.addEventListener('click', () => {
  els.rosterPanel.classList.remove('collapsed');
  els.rosterReopen.classList.add('hidden');
});

document.getElementById('btn-board-expand').addEventListener('click', (e) => {
  const open = els.boardDrawer.classList.toggle('hidden');
  e.target.textContent = open ? 'Feed ▴' : 'Feed ▾';
});

document.getElementById('btn-close-drawer').addEventListener('click', () => {
  selectedAgentId = null;
  chars.setSelected(null);
  els.drawer.classList.add('closed');
  renderRoster();
  flyCameraTo(CAMERA_PRESETS.overview.pos, CAMERA_PRESETS.overview.target);
});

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
  chip.addEventListener('click', () => {
    els.chatInput.value = chip.dataset.q;
    els.chatForm.requestSubmit();
  });
});

els.chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!selectedAgentId) return;
  const message = els.chatInput.value.trim();
  if (!message) return;
  const forceDirective = els.chkDirective.checked;
  els.chatInput.value = '';
  try {
    await sendRpc(
      'chat',
      { agentId: selectedAgentId, message, forceDirective },
      { url: `/api/agents/${encodeURIComponent(selectedAgentId)}/chat`, body: { message, forceDirective } },
    );
    audio.playChime(880, 0.03);
  } catch {
    // WS reconnect handles transient issues
  }
});

document.querySelectorAll('[data-agent-action]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    if (!selectedAgentId) return;
    const action = btn.dataset.agentAction;
    const to = action === 'handoff' ? 'architect' : undefined;
    await sendRpc(
      'agent_action',
      { agentId: selectedAgentId, action, to },
      { url: `/api/agents/${encodeURIComponent(selectedAgentId)}/action`, body: { action, to } },
    ).catch(() => {});
  });
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// --- Main Animation Loop ---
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
  chars.update(dt, camera, window.innerWidth, window.innerHeight, snapshot?.zoneTargets);

  if (snapshot?.stats?.workingCount > 0) {
    audio.playKeyClick(snapshot.stats.workingCount);
  }

  renderer.render(scene, camera);
}

async function boot() {
  try {
    // Preload elastic worker rig & portrait up front so mid-sprint spawns never stall
    chars.loadModel('/assets/models/overflow-dev.glb').catch(() => {});
    const res = await fetch('/api/state');
    const initial = await res.json();
    applySnapshot(initial);
    connectWebSocket();
  } catch (err) {
    console.error('[company-office] Boot failed:', err);
  } finally {
    setTimeout(() => els.loading.classList.add('done'), 450);
  }
  animate();
}

boot();
