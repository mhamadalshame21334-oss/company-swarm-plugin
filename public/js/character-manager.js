import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createToonGradientMap } from './pixel-textures.js';

function findPathAStar(grid, startWorld, goalWorld) {
  const start = grid.worldToGrid(startWorld.x, startWorld.z);
  let target = grid.worldToGrid(goalWorld.x, goalWorld.z);
  if (grid.isBlocked(target.gx, target.gz)) {
    for (let r = 1; r <= 4; r++) {
      let found = null;
      for (let dz = -r; dz <= r && !found; dz++) {
        for (let dx = -r; dx <= r && !found; dx++) {
          if (!grid.isBlocked(target.gx + dx, target.gz + dz)) found = { gx: target.gx + dx, gz: target.gz + dz };
        }
      }
      if (found) { target = found; break; }
    }
  }
  const key = (x, z) => z * grid.w + x;
  const sK = key(start.gx, start.gz);
  const gK = key(target.gx, target.gz);
  if (sK === gK) return [{ x: goalWorld.x, z: goalWorld.z }];

  const open = [sK];
  const openSet = new Set(open);
  const came = new Map();
  const gScore = new Map([[sK, 0]]);
  const fScore = new Map([[sK, Math.hypot(target.gx - start.gx, target.gz - start.gz)]]);
  const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4], [-1, 1, 1.4], [1, -1, 1.4], [-1, -1, 1.4]];
  let iter = 0;
  while (open.length && iter++ < 2500) {
    let bi = 0; let bf = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) { const f = fScore.get(open[i]) ?? Infinity; if (f < bf) { bf = f; bi = i; } }
    const cur = open.splice(bi, 1)[0]; openSet.delete(cur);
    if (cur === gK) {
      const pts = []; let c = cur;
      while (c !== undefined) { pts.push(grid.gridToWorld(c % grid.w, Math.floor(c / grid.w))); c = came.get(c); }
      pts.reverse(); pts[pts.length - 1] = { x: goalWorld.x, z: goalWorld.z }; return pts;
    }
    const cx = cur % grid.w; const cz = Math.floor(cur / grid.w);
    for (const [dx, dz, cost] of dirs) {
      const nx = cx + dx; const nz = cz + dz; const nk = key(nx, nz);
      if (nk !== gK && nk !== sK && grid.isBlocked(nx, nz)) continue;
      const tent = (gScore.get(cur) ?? Infinity) + cost;
      if (tent < (gScore.get(nk) ?? Infinity)) {
        came.set(nk, cur); gScore.set(nk, tent); fScore.set(nk, tent + Math.hypot(target.gx - nx, target.gz - nz));
        if (!openSet.has(nk)) { open.push(nk); openSet.add(nk); }
      }
    }
  }
  return [{ x: goalWorld.x, z: goalWorld.z }];
}

export class CharacterManager {
  constructor(scene, navGrid, nameplateLayer, onSelectAgent) {
    this.scene = scene;
    this.navGrid = navGrid;
    this.nameplateLayer = nameplateLayer;
    this.onSelectAgent = onSelectAgent;
    this.loader = new GLTFLoader();
    this.toonMap = createToonGradientMap();
    this.gltfCache = new Map();
    this.actors = new Map();
    this.pickables = [];
    this.selectedId = null;

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.40, 0.50, 24),
      new THREE.MeshBasicMaterial({ color: 0x875a3d, side: THREE.DoubleSide }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  async loadModel(url) {
    if (this.gltfCache.has(url)) return this.gltfCache.get(url);
    const gltf = await this.loader.loadAsync(url);
    // Convert materials to luminous Studio Ghibli cel-shaded MeshToonMaterial + #44352B Inverted Hull!
    const convertMat = (src) => {
      if (!src) return src;
      const mname = (src.name || '').toLowerCase();
      if (mname.includes('outline')) {
        return new THREE.MeshBasicMaterial({
          color: 0x44352b,
          side: THREE.FrontSide,
        });
      }
      if ((src.emissiveIntensity || 0) > 1.0) {
        return new THREE.MeshBasicMaterial({
          color: src.emissive ? src.emissive.clone() : new THREE.Color(0xfffdf8),
        });
      }
      const next = new THREE.MeshToonMaterial({
        map: src.map || null,
        color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
        gradientMap: this.toonMap,
        emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
        emissiveIntensity: src.emissiveIntensity || 0,
      });
      if (next.map) {
        next.map.magFilter = THREE.LinearFilter;
        next.map.minFilter = THREE.LinearMipmapLinearFilter;
        next.map.needsUpdate = true;
      }
      return next;
    };
    gltf.scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.material = Array.isArray(obj.material)
          ? obj.material.map(convertMat)
          : convertMat(obj.material);
      }
    });
    this.gltfCache.set(url, gltf);
    return gltf;
  }

  syncAgents(snapshot) {
    this._syncQueue = (this._syncQueue || Promise.resolve())
      .then(() => this._syncAgentsInner(snapshot))
      .catch((err) => console.error('[character-manager] sync error:', err));
    return this._syncQueue;
  }

  async _syncAgentsInner(snapshot) {
    const agents = Object.values(snapshot.agents || {});
    const companyZones = snapshot.companyZoneTargets || {};
    const liveIds = new Set(agents.map((a) => a.id));

    for (const [id, actor] of this.actors.entries()) {
      if (!liveIds.has(id)) {
        this.scene.remove(actor.root);
        actor.nameplateEl?.remove();
        this.actors.delete(id);
        if (this.selectedId === id) { this.selectedId = null; this.selectionRing.visible = false; }
      }
    }

    for (const ag of agents) {
      let actor = this.actors.get(ag.id);
      if (!actor) {
        actor = await this.spawnActor(ag);
        if (this.actors.has(ag.id)) {
          this.scene.remove(actor.root);
          actor.nameplateEl?.remove();
          actor = this.actors.get(ag.id);
        } else {
          this.actors.set(ag.id, actor);
        }
      }
      this.applyTarget(actor, ag, companyZones[ag.companyId] || snapshot.zoneTargets || {});
    }
    this.rebuildPickables();
  }

  async spawnActor(ag) {
    let gltf;
    const modelUrl = String(ag.model || './assets/models/specialist.glb').replace(/^\//, './');
    try { gltf = await this.loadModel(modelUrl); }
    catch { gltf = await this.loadModel('./assets/models/frontend-dev.glb'); }

    const modelRoot = SkeletonUtils.clone(gltf.scene);
    modelRoot.traverse((obj) => {
      if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; obj.userData = { interactiveType: 'agent', agentId: ag.id }; }
    });

    const root = new THREE.Group();
    root.add(modelRoot);
    // Soft grounded shadow disc on cedar/cobblestone floors
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 16),
      new THREE.MeshBasicMaterial({ color: 0x3b2f26, transparent: true, opacity: 0.24, depthWrite: false }),
    );
    shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = 0.02; root.add(shadowDisc);

    const initPos = ag.chair || { x: 0, z: 0, rotY: Math.PI };
    root.position.set(initPos.x, 0.16, initPos.z);
    root.rotation.y = initPos.rotY ?? Math.PI;
    this.scene.add(root);

    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.45, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.72; hit.userData = { interactiveType: 'agent', agentId: ag.id }; root.add(hit);

    const mixer = new THREE.AnimationMixer(modelRoot);
    const clips = new Map();
    for (const clip of gltf.animations || []) clips.set(clip.name, mixer.clipAction(clip));

    const el = document.createElement('div');
    el.className = 'nameplate';
    el.innerHTML = `<div class="nameplate-bubble hidden"></div><div class="nameplate-pill"><span class="dot ${ag.status}"></span><span class="np-name">${ag.name}</span></div>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); this.onSelectAgent?.(ag.id); });
    this.nameplateLayer.appendChild(el);

    const actor = {
      id: ag.id, root, hit, mixer, clips, activeClip: null, waypoints: [],
      finalRotY: initPos.rotY ?? Math.PI, targetZone: ag.targetZone || 'desk', status: ag.status || 'working',
      desiredIdleClip: 'SitTyping', waveTimer: 0, handoffTimer: 0, homeAgent: ag,
      nameplateEl: el, bubbleEl: el.querySelector('.nameplate-bubble'), dotEl: el.querySelector('.dot'),
      nameEl: el.querySelector('.np-name'), bubbleTimer: 0,
    };
    this.playClip(actor, 'Idle', 0.01);
    return actor;
  }

  applyTarget(actor, ag, zoneTargets) {
    actor.homeAgent = ag;
    actor.status = ag.status;
    actor.dotEl.className = `dot ${ag.status}`;
    actor.nameEl.textContent = ag.name;

    let dest = ag.chair || { x: 0, z: 0, rotY: Math.PI };
    let idleClip = 'SitTyping';
    if (ag.targetZone === 'war_room' && zoneTargets.war_room?.length) {
      dest = zoneTargets.war_room[ag.zoneSlot % zoneTargets.war_room.length];
      idleClip = ag.rolePreset === 'pm' || ag.rolePreset === 'po' ? 'WhiteboardPoint' : 'Thinking';
    } else if (ag.targetZone === 'lounge' && zoneTargets.lounge?.length) {
      dest = zoneTargets.lounge[ag.zoneSlot % zoneTargets.lounge.length];
      idleClip = 'SipCoffee';
    } else if (ag.status === 'thinking' || ag.status === 'error') {
      idleClip = 'Thinking';
    }

    actor.desiredIdleClip = idleClip;
    actor.finalRotY = dest.rotY ?? Math.PI;
    const dist = Math.hypot(dest.x - actor.root.position.x, dest.z - actor.root.position.z);
    if (dist > 0.35 && actor.handoffTimer <= 0) {
      actor.waypoints = findPathAStar(this.navGrid, { x: actor.root.position.x, z: actor.root.position.z }, dest);
      actor.targetZone = ag.targetZone;
    } else if (actor.waypoints.length === 0 && actor.waveTimer <= 0) {
      this.playClip(actor, actor.desiredIdleClip, 0.25);
    }
  }

  triggerHandoff(fromId, toId, text) {
    const f = this.actors.get(fromId);
    const t = this.actors.get(toId);
    if (!f || !t || fromId === toId) return;
    f.waypoints = findPathAStar(this.navGrid, { x: f.root.position.x, z: f.root.position.z }, { x: t.root.position.x + 0.65, z: t.root.position.z + 0.65 });
    f.handoffTimer = 5.2;
    this.showBubble(f, text.slice(0, 42), 4.6);
  }

  triggerWave(agentId) {
    const a = this.actors.get(agentId);
    if (!a) return;
    a.waveTimer = 2.6;
    this.playClip(a, 'WaveTalk', 0.18);
  }

  showBubble(actor, text, duration = 3.5) {
    if (!actor?.bubbleEl) return;
    actor.bubbleEl.textContent = text;
    actor.bubbleEl.classList.remove('hidden');
    actor.bubbleTimer = duration;
  }

  playClip(actor, name, fade = 0.22) {
    if (actor.activeClip === name) return;
    const next = actor.clips.get(name) || actor.clips.get('Idle');
    if (!next) return;
    const prev = actor.activeClip ? actor.clips.get(actor.activeClip) : null;
    next.reset().setLoop(THREE.LoopRepeat).fadeIn(fade).play();
    if (prev && prev !== next) prev.fadeOut(fade);
    actor.activeClip = name;
  }

  setSelected(agentId) {
    this.selectedId = agentId;
    for (const [id, a] of this.actors.entries()) a.nameplateEl.classList.toggle('selected', id === agentId);
    this.selectionRing.visible = Boolean(agentId && this.actors.has(agentId));
    if (agentId) this.triggerWave(agentId);
  }

  getActorPosition(agentId) {
    const a = this.actors.get(agentId);
    return a ? a.root.position.clone() : null;
  }

  rebuildPickables() { this.pickables = [...this.actors.values()].map((a) => a.hit); }

  update(dt, camera, w, h, companyZoneTargets) {
    const tmp = new THREE.Vector3();
    for (const actor of this.actors.values()) {
      if (actor.handoffTimer > 0) {
        actor.handoffTimer -= dt;
        if (actor.handoffTimer <= 0 && actor.homeAgent) {
          this.applyTarget(actor, actor.homeAgent, companyZoneTargets?.[actor.homeAgent.companyId] || {});
        }
      }
      if (actor.bubbleTimer > 0) { actor.bubbleTimer -= dt; if (actor.bubbleTimer <= 0) actor.bubbleEl.classList.add('hidden'); }
      if (actor.waveTimer > 0) { actor.waveTimer -= dt; if (actor.waveTimer <= 0 && !actor.waypoints.length) this.playClip(actor, actor.desiredIdleClip, 0.25); }

      if (actor.waypoints.length > 0) {
        const pt = actor.waypoints[0];
        const dx = pt.x - actor.root.position.x; const dz = pt.z - actor.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.12) {
          actor.waypoints.shift();
          if (!actor.waypoints.length) this.playClip(actor, actor.waveTimer > 0 ? 'WaveTalk' : actor.desiredIdleClip, 0.22);
        } else {
          const step = Math.min(dist, 3.3 * dt);
          actor.root.position.x += (dx / dist) * step;
          actor.root.position.z += (dz / dist) * step;
          actor.root.rotation.y = lerpAngle(actor.root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
          this.playClip(actor, 'Walk', 0.16);
        }
      } else {
        actor.root.rotation.y = lerpAngle(actor.root.rotation.y, actor.finalRotY, Math.min(1, dt * 6));
      }
      actor.mixer.update(dt);

      tmp.set(actor.root.position.x, 1.62, actor.root.position.z).project(camera);
      if (tmp.z < 1 && tmp.z > -1) {
        actor.nameplateEl.style.left = `${(tmp.x * 0.5 + 0.5) * w}px`;
        actor.nameplateEl.style.top = `${(-tmp.y * 0.5 + 0.5) * h}px`;
        actor.nameplateEl.style.opacity = '1';
      } else {
        actor.nameplateEl.style.opacity = '0';
      }
      if (actor.id === this.selectedId) {
        this.selectionRing.position.x = actor.root.position.x;
        this.selectionRing.position.z = actor.root.position.z;
        const s = 1 + Math.sin(performance.now() * 0.005) * 0.08;
        this.selectionRing.scale.set(s, s, 1);
      }
    }
  }
}

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
