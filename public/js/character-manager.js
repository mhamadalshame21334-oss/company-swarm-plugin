import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Fast 2D Grid A* pathfinder keeping agents cleanly out of desks and glass walls.
function findPathAStar(grid, startWorld, goalWorld) {
  const start = grid.worldToGrid(startWorld.x, startWorld.z);
  const goal = grid.worldToGrid(goalWorld.x, goalWorld.z);

  // If goal tile happens to be blocked, nudge to nearest free neighbor
  let target = goal;
  if (grid.isBlocked(target.gx, target.gz)) {
    let best = null;
    for (let r = 1; r <= 4 && !best; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (!grid.isBlocked(goal.gx + dx, goal.gz + dz)) {
            best = { gx: goal.gx + dx, gz: goal.gz + dz };
            break;
          }
        }
        if (best) break;
      }
    }
    if (best) target = best;
  }

  const key = (x, z) => z * grid.w + x;
  const startK = key(start.gx, start.gz);
  const goalK = key(target.gx, target.gz);
  if (startK === goalK) return [{ x: goalWorld.x, z: goalWorld.z }];

  const open = [startK];
  const openSet = new Set(open);
  const cameFrom = new Map();
  const gScore = new Map([[startK, 0]]);
  const fScore = new Map([[startK, Math.hypot(target.gx - start.gx, target.gz - start.gz)]]);
  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41],
  ];

  let iter = 0;
  while (open.length && iter++ < 2000) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) { bestF = f; bestIdx = i; }
    }
    const current = open.splice(bestIdx, 1)[0];
    openSet.delete(current);
    if (current === goalK) {
      const pts = [];
      let cur = current;
      while (cur !== undefined) {
        const cx = cur % grid.w;
        const cz = Math.floor(cur / grid.w);
        pts.push(grid.gridToWorld(cx, cz));
        cur = cameFrom.get(cur);
      }
      pts.reverse();
      pts[pts.length - 1] = { x: goalWorld.x, z: goalWorld.z };
      return pts;
    }

    const cx = current % grid.w;
    const cz = Math.floor(current / grid.w);
    for (const [dx, dz, cost] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      const nk = key(nx, nz);
      if (nk !== goalK && nk !== startK && grid.isBlocked(nx, nz)) continue;
      // Avoid diagonal corner-cutting around solid desks/walls
      if (dx !== 0 && dz !== 0 && (grid.isBlocked(cx + dx, cz) || grid.isBlocked(cx, cz + dz))) continue;
      const tent = (gScore.get(current) ?? Infinity) + cost;
      if (tent < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        gScore.set(nk, tent);
        fScore.set(nk, tent + Math.hypot(target.gx - nx, target.gz - nz));
        if (!openSet.has(nk)) {
          open.push(nk);
          openSet.add(nk);
        }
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
    this.gltfCache = new Map();
    this.actors = new Map(); // agentId -> actor
    this.pickables = [];
    this.selectedId = null;

    this.ringGeo = new THREE.RingGeometry(0.45, 0.56, 24);
    this.selectionRing = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.04;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  async loadModel(url) {
    if (this.gltfCache.has(url)) return this.gltfCache.get(url);
    const gltf = await this.loader.loadAsync(url);
    // Keep textures razor-sharp NearestFilter pixel art!
    gltf.scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) {
            m.map.magFilter = THREE.NearestFilter;
            m.map.minFilter = THREE.NearestFilter;
            m.map.generateMipmaps = false;
            m.map.needsUpdate = true;
          }
        });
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
    const zoneTargets = snapshot.zoneTargets || { war_room: [], lounge: [] };

    // Remove departed overflow actors
    const liveIds = new Set(agents.map((a) => a.id));
    for (const [id, actor] of this.actors.entries()) {
      if (!liveIds.has(id)) {
        this.scene.remove(actor.root);
        actor.nameplateEl?.remove();
        this.actors.delete(id);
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
      this.applyTarget(actor, ag, zoneTargets);
    }
    this.rebuildPickables();
  }

  async spawnActor(ag) {
    let gltf;
    try {
      gltf = await this.loadModel(ag.model || '/assets/models/overflow-dev.glb');
    } catch {
      gltf = await this.loadModel('/assets/models/frontend-dev.glb');
    }
    const modelRoot = SkeletonUtils.clone(gltf.scene);
    modelRoot.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.userData = { interactiveType: 'agent', agentId: ag.id };
      }
    });

    const root = new THREE.Group();
    root.add(modelRoot);
    root.userData = { interactiveType: 'agent', agentId: ag.id };

    // Initial spawn at desk chair
    const initPos = ag.chair || { x: 0, z: 0, rotY: Math.PI };
    root.position.set(initPos.x, 0, initPos.z);
    root.rotation.y = initPos.rotY ?? Math.PI;
    this.scene.add(root);

    // Invisible generous hit cylinder for effortless mouse clicking
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.75, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.y = 0.88;
    hit.userData = { interactiveType: 'agent', agentId: ag.id };
    root.add(hit);

    const mixer = new THREE.AnimationMixer(modelRoot);
    const clips = new Map();
    for (const clip of gltf.animations || []) {
      const action = mixer.clipAction(clip);
      clips.set(clip.name, action);
    }

    // Floating crisp HTML nameplate + optional handoff bubble
    const el = document.createElement('div');
    el.className = 'nameplate';
    el.innerHTML = `<div class="nameplate-bubble hidden"></div><div class="nameplate-pill"><span class="dot ${ag.status}"></span><span class="np-name">${ag.name}</span></div>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onSelectAgent?.(ag.id);
    });
    this.nameplateLayer.appendChild(el);

    const actor = {
      id: ag.id,
      root,
      hit,
      mixer,
      clips,
      activeClip: null,
      waypoints: [],
      finalRotY: initPos.rotY ?? Math.PI,
      targetZone: ag.targetZone || 'desk',
      status: ag.status || 'working',
      desiredIdleClip: 'SitTyping',
      waveTimer: 0,
      handoffTimer: 0,
      homeAgent: ag,
      nameplateEl: el,
      bubbleEl: el.querySelector('.nameplate-bubble'),
      dotEl: el.querySelector('.dot'),
      nameEl: el.querySelector('.np-name'),
      bubbleTimer: 0,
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
      const slot = zoneTargets.war_room[ag.zoneSlot % zoneTargets.war_room.length];
      dest = slot;
      idleClip = ag.id === 'pm' || ag.id === 'po' ? 'WhiteboardPoint' : 'Thinking';
    } else if (ag.targetZone === 'lounge' && zoneTargets.lounge?.length) {
      dest = zoneTargets.lounge[ag.zoneSlot % zoneTargets.lounge.length];
      idleClip = 'SipCoffee';
    } else if (ag.status === 'thinking') {
      idleClip = 'Thinking';
    } else if (ag.status === 'error') {
      idleClip = 'Thinking';
    } else {
      idleClip = 'SitTyping';
    }

    actor.desiredIdleClip = idleClip;
    actor.finalRotY = dest.rotY ?? Math.PI;

    const dist = Math.hypot(dest.x - actor.root.position.x, dest.z - actor.root.position.z);
    if (dist > 0.35 && actor.handoffTimer <= 0) {
      const start = { x: actor.root.position.x, z: actor.root.position.z };
      actor.waypoints = findPathAStar(this.navGrid, start, dest);
      actor.targetZone = ag.targetZone;
    } else if (actor.waypoints.length === 0 && actor.waveTimer <= 0) {
      this.playClip(actor, actor.desiredIdleClip, 0.25);
    }
  }

  triggerHandoff(fromId, toId, text) {
    const fromActor = this.actors.get(fromId);
    const toActor = this.actors.get(toId);
    if (!fromActor || !toActor || fromId === toId) return;
    const goal = {
      x: toActor.root.position.x + 0.55,
      z: toActor.root.position.z + 0.55,
    };
    fromActor.waypoints = findPathAStar(
      this.navGrid,
      { x: fromActor.root.position.x, z: fromActor.root.position.z },
      goal,
    );
    fromActor.handoffTimer = 4.6;
    this.showBubble(fromActor, text.slice(0, 42), 4.5);
  }

  triggerWave(agentId) {
    const actor = this.actors.get(agentId);
    if (!actor) return;
    actor.waveTimer = 2.6;
    this.playClip(actor, 'WaveTalk', 0.18);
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
    for (const [id, actor] of this.actors.entries()) {
      actor.nameplateEl.classList.toggle('selected', id === agentId);
    }
    this.selectionRing.visible = Boolean(agentId && this.actors.has(agentId));
    if (agentId) this.triggerWave(agentId);
  }

  getActorPosition(agentId) {
    const a = this.actors.get(agentId);
    return a ? a.root.position.clone() : null;
  }

  rebuildPickables() {
    this.pickables = [];
    for (const a of this.actors.values()) this.pickables.push(a.hit);
  }

  update(dt, camera, viewportW, viewportH, zoneTargets) {
    const tmp = new THREE.Vector3();
    for (const actor of this.actors.values()) {
      // Handoff timer return home
      if (actor.handoffTimer > 0) {
        actor.handoffTimer -= dt;
        if (actor.handoffTimer <= 0 && actor.homeAgent) {
          this.applyTarget(actor, actor.homeAgent, zoneTargets || {});
        }
      }

      if (actor.bubbleTimer > 0) {
        actor.bubbleTimer -= dt;
        if (actor.bubbleTimer <= 0) actor.bubbleEl.classList.add('hidden');
      }

      if (actor.waveTimer > 0) {
        actor.waveTimer -= dt;
        if (actor.waveTimer <= 0 && actor.waypoints.length === 0) {
          this.playClip(actor, actor.desiredIdleClip, 0.25);
        }
      }

      // Move smoothly along A* waypoints
      if (actor.waypoints.length > 0) {
        const nextPt = actor.waypoints[0];
        const dx = nextPt.x - actor.root.position.x;
        const dz = nextPt.z - actor.root.position.z;
        const dist = Math.hypot(dx, dz);
        const speed = 2.65;
        if (dist < 0.08) {
          actor.waypoints.shift();
          if (actor.waypoints.length === 0) {
            this.playClip(actor, actor.waveTimer > 0 ? 'WaveTalk' : actor.desiredIdleClip, 0.22);
          }
        } else {
          const step = Math.min(dist, speed * dt);
          actor.root.position.x += (dx / dist) * step;
          actor.root.position.z += (dz / dist) * step;
          const targetAngle = Math.atan2(dx, dz);
          actor.root.rotation.y = lerpAngle(actor.root.rotation.y, targetAngle, Math.min(1, dt * 10));
          this.playClip(actor, 'Walk', 0.16);
        }
      } else {
        actor.root.rotation.y = lerpAngle(actor.root.rotation.y, actor.finalRotY, Math.min(1, dt * 6));
      }

      actor.mixer.update(dt);

      // Update floating HTML nameplate screen projection
      tmp.set(actor.root.position.x, 1.98, actor.root.position.z);
      tmp.project(camera);
      const visible = tmp.z < 1 && tmp.z > -1;
      if (visible) {
        const sx = (tmp.x * 0.5 + 0.5) * viewportW;
        const sy = (-tmp.y * 0.5 + 0.5) * viewportH;
        actor.nameplateEl.style.left = `${sx}px`;
        actor.nameplateEl.style.top = `${sy}px`;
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
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
