import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  createArchedWindowTexture,
  createBrickWallTexture,
  createCedarFloorTexture,
  createCobblestoneTexture,
  createMeadowGrassTexture,
  createMonitorTexture,
  createPinboardTexture,
  createPlasterTexture,
  createPlotSignTexture,
  createRugTexture,
  createSignboardTexture,
  createTerracottaTileTexture,
  createTileFloorTexture,
  createToonGradientMap,
  createWhiteboardTexture,
  drawMonitorScreen,
  drawWhiteboard,
} from './pixel-textures.js';

export const CAMPUS_BOUNDS = { minX: -36, maxX: 36, minZ: -11, maxZ: 28 };
export const NAV_CELL = 0.75;
const GRID_W = Math.ceil((CAMPUS_BOUNDS.maxX - CAMPUS_BOUNDS.minX) / NAV_CELL);
const GRID_H = Math.ceil((CAMPUS_BOUNDS.maxZ - CAMPUS_BOUNDS.minZ) / NAV_CELL);

export function createNavGrid() {
  const blocked = new Uint8Array(GRID_W * GRID_H);
  return {
    cell: NAV_CELL, w: GRID_W, h: GRID_H, minX: CAMPUS_BOUNDS.minX, minZ: CAMPUS_BOUNDS.minZ, blocked,
    reset() { blocked.fill(0); },
    worldToGrid(x, z) {
      return {
        gx: Math.max(0, Math.min(GRID_W - 1, Math.floor((x - CAMPUS_BOUNDS.minX) / NAV_CELL))),
        gz: Math.max(0, Math.min(GRID_H - 1, Math.floor((z - CAMPUS_BOUNDS.minZ) / NAV_CELL))),
      };
    },
    gridToWorld(gx, gz) {
      return { x: CAMPUS_BOUNDS.minX + (gx + 0.5) * NAV_CELL, z: CAMPUS_BOUNDS.minZ + (gz + 0.5) * NAV_CELL };
    },
    blockRect(cx, cz, w, d) {
      const x0 = Math.max(0, Math.floor((cx - w / 2 - CAMPUS_BOUNDS.minX) / NAV_CELL));
      const x1 = Math.min(GRID_W - 1, Math.floor((cx + w / 2 - CAMPUS_BOUNDS.minX) / NAV_CELL));
      const z0 = Math.max(0, Math.floor((cz - d / 2 - CAMPUS_BOUNDS.minZ) / NAV_CELL));
      const z1 = Math.min(GRID_H - 1, Math.floor((cz + d / 2 - CAMPUS_BOUNDS.minZ) / NAV_CELL));
      for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) blocked[gz * GRID_W + gx] = 1;
    },
    isBlocked(gx, gz) {
      if (gx < 0 || gz < 0 || gx >= GRID_W || gz >= GRID_H) return true;
      return blocked[gz * GRID_W + gx] === 1;
    },
  };
}

export const CAMERA_PRESETS = {
  campus: { pos: [0.5, 36, 52], target: [0, 0.5, 7.5] },
  war_room: { pos: [-22.5, 8.8, 4.5], target: [-27.5, 1.4, -5.0] },
  lounge: { pos: [-21.5, 8.2, 11.5], target: [-28.5, 1.0, 3.0] },
};

// Exact STYLE_GUIDE.md Section 6 Lighting Moods
const LIGHTING_MOODS = {
  day: {
    bg: 0x7eb7c9, fog: 0xd4d7c0, fogDensity: 0.0072,
    hemiSky: 0xc9e4ee, hemiGround: 0x7c9e82, hemiInt: 1.15,
    sunColor: 0xfff3d6, sunInt: 1.95, sunPos: [-22, 28, 18],
    fillInt: 0.65, lampInt: 0.0, lampEmissive: 0.45, lanternInt: 0.0,
    cloudColor: 0xf6f0df,
  },
  golden: {
    bg: 0xe6a86e, fog: 0xe9ba88, fogDensity: 0.009,
    hemiSky: 0xffd196, hemiGround: 0x754d37, hemiInt: 0.95,
    sunColor: 0xffb86b, sunInt: 2.35, sunPos: [-32, 14, 14],
    fillInt: 0.48, lampInt: 2.2, lampEmissive: 2.1, lanternInt: 2.8,
    cloudColor: 0xffe4c4,
  },
  night: {
    bg: 0x26314f, fog: 0x26314f, fogDensity: 0.010,
    hemiSky: 0x3b4c7a, hemiGround: 0x26314f, hemiInt: 0.72,
    sunColor: 0x8ea8db, sunInt: 0.85, sunPos: [-18, 24, 18],
    fillInt: 0.38, lampInt: 5.0, lampEmissive: 3.1, lanternInt: 4.8,
    cloudColor: 0x3b4c7a,
  },
};

export function buildOfficeScene(scene) {
  const toonMap = createToonGradientMap();
  const navGrid = createNavGrid();
  const gltfLoader = new GLTFLoader();
  const root = new THREE.Group();
  scene.add(root);

  const buildingsLayer = new THREE.Group();
  root.add(buildingsLayer);

  const swayingTrees = [];
  const driftingClouds = [];
  const pollenMotes = [];
  const steamParticles = [];
  const companionMixers = [];
  const companionCache = new Map();
  let windowMats = [];
  let lampLights = [];
  let lampBulbs = [];
  let lanternLights = [];
  let lanternBulbs = [];
  let fireMats = [];
  let rackLeds = [];
  let interactiveObjects = [];
  const deskStations = new Map();
  let builtSignature = '';
  let currentMood = 'day';

  const cedarTex = createCedarFloorTexture();
  const terracottaTex = createTerracottaTileTexture();
  const tileTex = createTileFloorTexture();
  const brickTex = createBrickWallTexture();
  const cobbleBoulevardTex = createCobblestoneTexture(11, 1.2);
  const cobbleSpineTex = createCobblestoneTexture(1.2, 9);
  const meadowTex = createMeadowGrassTexture();
  const rugTex = createRugTexture();
  const pinTex = createPinboardTexture();

  const winTextures = {
    day: createArchedWindowTexture('day'),
    golden: createArchedWindowTexture('golden'),
    night: createArchedWindowTexture('night'),
  };

  const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: toonMap, ...opts });
  const espressoMat = toon({ color: 0x44352b });
  const timberMat = toon({ color: 0x563e30 });
  const walnutMat = toon({ color: 0x754d37 });
  const brickMat = toon({ map: brickTex });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xc9e4ee, transparent: true, opacity: 0.32, roughness: 0.14, depthWrite: false });
  const deskMat = toon({ color: 0x835b3f });
  const crtBeigeMat = toon({ color: 0xd1c9ab });
  const chairMat = toon({ color: 0x563e30 });
  const brassMat = toon({ color: 0xc99c4a });
  const leafMatA = toon({ color: 0x596946 }); // Forest Moss
  const leafMatB = toon({ color: 0x7c9e82 }); // Meadow Sage
  const leafMatC = toon({ color: 0x4e4332 }); // Deep Umber accent
  const trunkMat = toon({ color: 0x563e30 });
  const terracottaMat = toon({ color: 0x875a3d });

  // Helper: load & spawn animated 3D Calico Cat / Owl companions with #44352B outlines
  function convertCompanionMat(src) {
    if (!src) return src;
    if ((src.name || '').toLowerCase().includes('outline')) {
      return new THREE.MeshBasicMaterial({ color: 0x44352b, side: THREE.FrontSide });
    }
    return new THREE.MeshToonMaterial({
      color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
      gradientMap: toonMap,
    });
  }
  function spawnCompanion(parent, url, x, y, z, rotY = 0, scale = 1.0) {
    const place = (gltf) => {
      const cloned = SkeletonUtils.clone(gltf.scene);
      cloned.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.castShadow = true;
          obj.material = Array.isArray(obj.material) ? obj.material.map(convertCompanionMat) : convertCompanionMat(obj.material);
        }
      });
      cloned.position.set(x, y, z);
      cloned.rotation.y = rotY;
      cloned.scale.setScalar(scale);
      parent.add(cloned);
      if (gltf.animations?.length) {
        const mx = new THREE.AnimationMixer(cloned);
        mx.clipAction(gltf.animations[0]).play();
        companionMixers.push(mx);
      }
    };
    if (companionCache.has(url)) { place(companionCache.get(url)); return; }
    gltfLoader.load(url, (gltf) => { companionCache.set(url, gltf); place(gltf); }, undefined, () => {});
  }

  // --- Sunlight & Sky Rig ---
  const hemi = new THREE.HemisphereLight(0xc9e4ee, 0x7c9e82, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3d6, 1.95);
  sun.position.set(-22, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -44; sun.shadow.camera.right = 44;
  sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xc9e4ee, 0.65);
  fill.position.set(24, 18, 20);
  scene.add(fill);

  // --- Sunlit Meadow Island & 3x2 Cobblestone City-Block Plaza ---
  const meadow = new THREE.Mesh(new THREE.BoxGeometry(96, 1.2, 64), toon({ map: meadowTex }));
  meadow.position.set(0, -0.7, 8.0);
  meadow.receiveShadow = true;
  root.add(meadow);

  const boulevard = new THREE.Mesh(new THREE.BoxGeometry(74, 0.16, 4.6), toon({ map: cobbleBoulevardTex }));
  boulevard.position.set(0, -0.06, 8.2); boulevard.receiveShadow = true; root.add(boulevard);
  for (const ax of [-11.5, 11.5]) {
    const avenue = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 40), toon({ map: cobbleSpineTex }));
    avenue.position.set(ax, -0.06, 8.0); avenue.receiveShadow = true; root.add(avenue);
  }

  // Central Fountain Plaza
  const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.35, 16), toon({ color: 0xd1c9ab }));
  plazaRing.position.set(0, 0.17, 8.2); plazaRing.receiveShadow = true; plazaRing.castShadow = true; root.add(plazaRing);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0x7eb7c9, roughness: 0.16, transparent: true, opacity: 0.88 }));
  water.position.set(0, 0.26, 8.2); root.add(water);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.2, 10), toon({ color: 0xd1c9ab }));
  spout.position.set(0, 0.72, 8.2); root.add(spout);

  // Decorative Ghibli Trees & Lanterns (outside Plots 0-5!)
  function addGhibliTree(x, z, scale = 1.0) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.3 * scale, 1.7 * scale, 8), trunkMat);
    trunk.position.y = 0.85 * scale; trunk.castShadow = true; g.add(trunk);
    const canopy = new THREE.Group(); canopy.position.y = 2.0 * scale;
    for (const [px, py, pz, r, m] of [
      [0, 0.35, 0, 1.35, leafMatA], [-0.75, -0.05, 0.4, 0.92, leafMatB],
      [0.78, 0.0, -0.35, 0.95, leafMatA], [0.15, 0.95, 0.2, 0.86, leafMatB],
    ]) {
      const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), m);
      sph.position.set(px * scale, py * scale, pz * scale); sph.castShadow = true; canopy.add(sph);
    }
    g.add(canopy); root.add(g); swayingTrees.push(canopy);
  }
  for (const [tx, tz, sc] of [
    [-36.5, -5.5, 1.3], [-36.2, 3.0, 1.1], [-36.5, 15.0, 1.2], [-35.8, 24.5, 1.15],
    [36.5, -5.2, 1.25], [36.0, 4.2, 1.05], [36.4, 16.0, 1.2], [35.8, 24.5, 1.1],
    [-23.0, -11.6, 1.25], [-11.5, -11.2, 1.1], [0, -11.8, 1.2], [11.5, -11.2, 1.1], [23.0, -11.6, 1.2],
    [-22.0, 26.8, 1.15], [-11.5, 26.8, 1.05], [11.5, 26.8, 1.05], [22.0, 26.8, 1.15],
  ]) addGhibliTree(tx, tz, sc);

  function addStreetLantern(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.2, 8), espressoMat);
    pole.position.y = 1.6; pole.castShadow = true; g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), espressoMat);
    arm.position.set(0.28, 3.05, 0); g.add(arm);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffce6e, emissive: 0xffb84d, emissiveIntensity: 0.4 });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.32), bulbMat);
    bulb.position.set(0.52, 2.75, 0); g.add(bulb);
    lanternBulbs.push(bulbMat);
    const pt = new THREE.PointLight(0xffce6e, 0, 11, 1.8);
    pt.position.set(0.52, 2.6, 0); g.add(pt); lanternLights.push(pt);
    root.add(g);
  }
  for (const [lx, lz] of [
    [-14.2, 6.2], [-8.8, 6.2], [8.8, 6.2], [14.2, 6.2],
    [-14.2, 10.3], [-8.8, 10.3], [8.8, 10.3], [14.2, 10.3],
    [-31.5, 6.2], [31.5, 6.2],
  ]) addStreetLantern(lx, lz);

  // Fluffy Ghibli cumulus clouds
  const cloudMat = toon({ color: 0xf6f0df });
  for (let i = 0; i < 8; i++) {
    const cl = new THREE.Group();
    cl.position.set(-40 + i * 11.5, 13.0 + (i % 2) * 2.2, -16 - (i % 3) * 3.2);
    for (const [cx, cy, cz, r] of [[0, 0, 0, 1.9], [-1.7, -0.35, 0.2, 1.35], [1.75, -0.25, -0.1, 1.5], [0.4, 0.7, 0.1, 1.25]]) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.position.set(cx, cy, cz); cl.add(puff);
    }
    cl.userData = { speed: 0.4 + (i % 3) * 0.2 };
    root.add(cl); driftingClouds.push(cl);
  }

  // Sunlit pollen motes
  for (let i = 0; i < 42; i++) {
    const mote = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.65 }));
    mote.position.set(-34 + Math.random() * 68, 0.9 + Math.random() * 3.8, -7 + Math.random() * 30);
    mote.userData = { speed: 0.3 + Math.random() * 0.35, phase: Math.random() * Math.PI * 2, baseY: mote.position.y };
    root.add(mote); pollenMotes.push(mote);
  }

  const whiteboard = createWhiteboardTexture();

  // Arched cutaway window (01, 03, 07)
  function addArchedWindow(parent, x, y, z, w = 1.9, h = 2.4) {
    const wm = new THREE.MeshBasicMaterial({ map: winTextures[currentMood] || winTextures.day });
    windowMats.push(wm);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm);
    pane.position.set(x, y, z); parent.add(pane);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 0.26), walnutMat);
    sill.position.set(x, y - h / 2, z + 0.08); parent.add(sill);
    // Tiny terracotta flowerpot on windowsill
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 8), terracottaMat);
    pot.position.set(x - w * 0.28, y - h / 2 + 0.14, z + 0.1); parent.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), leafMatB);
    bush.position.set(x - w * 0.28, y - h / 2 + 0.30, z + 0.1); parent.add(bush);
  }

  // Potted Monstera / fern cluster (07 sheet)
  function addPottedPlant(parent, x, z, scale = 1.0) {
    const g = new THREE.Group(); g.position.set(x, 0.16, z);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.19 * scale, 0.36 * scale, 10), terracottaMat);
    pot.position.y = 0.18 * scale; pot.castShadow = true; g.add(pot);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.3;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 8, 6), i % 2 ? leafMatA : leafMatB);
      leaf.scale.set(1.1, 0.4, 0.8);
      leaf.position.set(Math.cos(ang) * 0.18 * scale, (0.48 + (i % 2) * 0.16) * scale, Math.sin(ang) * 0.18 * scale);
      leaf.castShadow = true; g.add(leaf);
    }
    parent.add(g);
  }

  // Hanging fern basket on timber beam (01 & 03)
  function addHangingFern(parent, x, y, z) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 5), espressoMat);
    rope.position.set(x, y + 0.32, z); parent.add(rope);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), terracottaMat);
    pot.scale.set(1, 0.72, 1); pot.position.set(x, y, z); parent.add(pot);
    const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), leafMatB);
    foliage.scale.set(1.15, 0.85, 1.15); foliage.position.set(x, y + 0.12, z); parent.add(foliage);
  }

  // Desk station sized cleanly for 1.24m 1:2 chibis with vintage beige CRT monitor (07 sheet)!
  function addDeskStation(parent, pos, agentId) {
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.10, 0.90), deskMat);
    slab.position.y = 0.62; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.60, 0.72), timberMat);
      leg.position.set(lx, 0.30, 0); leg.castShadow = true; g.add(leg);
    }
    const monitors = [];
    // Iconic vintage beige CRT desktop monitor matching 01 & 07!
    const crtBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.46), crtBeigeMat);
    crtBody.position.set(-0.22, 0.95, -0.18); crtBody.castShadow = true; g.add(crtBody);
    const monA = createMonitorTexture();
    const scrA = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.40), new THREE.MeshBasicMaterial({ map: monA.texture }));
    scrA.position.set(-0.22, 0.96, 0.055); g.add(scrA);
    monitors.push(monA);
    // Secondary crisp side monitor
    const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.06), espressoMat);
    monFrame.position.set(0.50, 0.90, -0.22); g.add(monFrame);
    const monB = createMonitorTexture();
    const scrB = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshBasicMaterial({ map: monB.texture }));
    scrB.position.set(0.50, 0.90, -0.185); g.add(scrB);
    monitors.push(monB);
    // Cozy banker desk lamp
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffce6e, emissive: 0xffb84d, emissiveIntensity: 0.45 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.34, 6), brassMat);
    stand.position.set(-0.76, 0.84, -0.20); g.add(stand);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.13, 8), leafMatA);
    shade.position.set(-0.76, 1.06, -0.16); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), bulbMat);
    bulb.position.set(-0.76, 0.97, -0.16); g.add(bulb);
    lampBulbs.push(bulbMat);
    const pt = new THREE.PointLight(0xffce6e, 0, 6.2, 1.8);
    pt.position.set(-0.70, 1.25, 0.10); g.add(pt); lampLights.push(pt);
    // Wooden chibi-scaled chair (seat y=0.28)
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.07, 0.48), chairMat);
    seat.position.set(0, 0.28, 0.72); g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.07), chairMat);
    back.position.set(0, 0.50, 0.94); g.add(back);
    parent.add(g);
    navGrid.blockRect(pos.x, pos.z - 0.05, 2.1, 1.1);
    if (agentId) deskStations.set(agentId, { monitors });
  }

  function renderBuilding(co, plot, agents) {
    const tpl = co.template || 'custom';
    const arch = co.archStyle || (co.id === 'main-hq' ? 'loft_hq' : tpl === 'ui_ux_agency' ? 'bakery_cafe' : (tpl === 'ai_research_lab' || tpl === 'game_dev_studio') ? 'greenhouse' : (tpl === 'devops_ops' || tpl === 'video_dev_studio') ? 'train_station' : tpl === 'security_firm' ? 'observatory' : 'studio_cottage');
    const pal = co.palette || { wall: '#d1c9ab', roof: '#875a3d', trim: '#563e30', accent: '#a67c56', floor: 'cedar' };
    const w = plot.width, d = plot.depth, ox = plot.originX, oz = plot.originZ;
    const g = new THREE.Group();
    buildingsLayer.add(g);

    const floorMap = pal.floor === 'terracotta' ? terracottaTex : pal.floor === 'tile' ? tileTex : cedarTex;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), toon({ map: floorMap }));
    floor.position.set(ox, 0.04, oz); floor.receiveShadow = true; g.add(floor);

    const plasterMat = toon({ map: createPlasterTexture(pal.wall) });
    const roofMat = toon({ color: pal.roof });
    const bTrimMat = toon({ color: pal.trim });
    const backZ = oz - d / 2, leftX = ox - w / 2, rightX = ox + w / 2;

    // Back wall & thick brick cutaway sidewalls (01, 02, 05)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 3.85, 0.36), plasterMat);
    backWall.position.set(ox, 1.92, backZ); backWall.castShadow = true; backWall.receiveShadow = true; g.add(backWall);
    const sideMat = arch === 'loft_hq' || arch === 'bakery_cafe' ? brickMat : plasterMat;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, d * 0.65), sideMat);
    leftWall.position.set(leftX, 1.78, oz - d * 0.17); leftWall.castShadow = true; g.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.55, d * 0.48), sideMat);
    rightWall.position.set(rightX, 1.78, oz - d * 0.25); rightWall.castShadow = true; g.add(rightWall);

    // Roof eaves & timber rafters
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.42, 2.35), roofMat);
    roof.position.set(ox, 4.02, backZ + 0.65); roof.rotation.x = 0.22; roof.castShadow = true; g.add(roof);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.24, 0.48), bTrimMat);
    beam.position.set(ox, 3.74, backZ + 0.08); g.add(beam);

    // Arched windows opening to sky/hills/ocean!
    addArchedWindow(g, ox - w * 0.34, 2.15, backZ + 0.20, 1.9, 2.2);
    addArchedWindow(g, ox + w * 0.34, 2.15, backZ + 0.20, 1.9, 2.2);

    // Hanging ivy & potted greenery
    for (let ix = -w / 2 + 1.8; ix <= w / 2 - 1.8; ix += 3.6) {
      const vine = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.16), leafMatA);
      vine.position.set(ox + ix, 3.38, backZ + 0.36); g.add(vine);
    }
    addPottedPlant(g, leftX + 1.0, oz + d * 0.36, 1.15);
    addPottedPlant(g, rightX - 1.0, oz + d * 0.32, 0.95);
    addHangingFern(g, ox - 2.6, 3.05, backZ + 1.2);
    addHangingFern(g, ox + 2.8, 3.05, backZ + 1.2);

    // Carved Wooden Signboard facing plaza (clickable!)
    const signTex = createSignboardTexture(co.name, co.purpose, pal.accent);
    const signZ = plot.doorSide === 'south' ? oz + d / 2 - 0.1 : oz - d / 2 + 0.1;
    const signPost = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.28, 0.18), bTrimMat);
    signPost.position.set(ox, 3.35, signZ); signPost.castShadow = true; g.add(signPost);
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.05), new THREE.MeshBasicMaterial({ map: signTex }));
    signFace.position.set(ox, 3.35, signZ + (plot.doorSide === 'south' ? 0.10 : -0.10));
    if (plot.doorSide === 'north') signFace.rotation.y = Math.PI;
    signFace.userData = { interactiveType: 'company', companyId: co.id, label: co.name };
    g.add(signFace); interactiveObjects.push(signFace);
    for (const px of [-2.2, 2.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 6), bTrimMat);
      p.position.set(ox + px, 1.65, signZ); g.add(p);
    }

    // ---- Architecture-Specific Hero Cutaway Props matching 01–08! ----
    if (arch === 'loft_hq') {
      // 01: Wooden mezzanine + spiral staircase + warm string lights + War Room Kanban + Calico Cat!
      const mez = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 2.8), walnutMat);
      mez.position.set(ox + 3.2, 2.55, backZ + 1.5); mez.castShadow = true; g.add(mez);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 1.45;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.42), walnutMat);
        tread.position.set(ox + 2.8 + Math.cos(ang) * 0.65, 0.35 + i * 0.28, backZ + 2.9 + Math.sin(ang) * 0.65);
        tread.rotation.y = -ang; g.add(tread);
      }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 2.9, 8), espressoMat);
      pole.position.set(ox + 2.8, 1.45, backZ + 2.9); g.add(pole);

      // Warm string lights draped under rafters!
      for (let i = 0; i < 7; i++) {
        const sx = ox - 4.2 + i * 1.4;
        const sy = 3.32 - Math.sin((i / 6) * Math.PI) * 0.32;
        const bm = new THREE.MeshStandardMaterial({ color: 0xffce6e, emissive: 0xffce6e, emissiveIntensity: 0.9 });
        const sb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bm);
        sb.position.set(sx, sy, backZ + 1.8); g.add(sb);
        lampBulbs.push(bm);
      }

      // War Room Kanban Whiteboard
      const wbMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ map: whiteboard.texture }));
      wbMesh.position.set(ox - 2.0, 2.08, backZ + 0.24);
      wbMesh.userData = { interactiveType: 'whiteboard', label: 'War Room Whiteboard' };
      g.add(wbMesh); interactiveObjects.push(wbMesh);
      const warGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 4.2), glassMat);
      warGlass.position.set(ox + 0.9, 1.32, oz - 5.0); g.add(warGlass);

      // Cozy rug + sofa + espresso kettle + sleeping Calico Cat!
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 3.0), toon({ map: rugTex }));
      rug.position.set(ox - 5.6, 0.19, oz + 4.3); rug.receiveShadow = true; g.add(rug);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.82), bTrimMat);
      counter.position.set(ox - 7.8, 0.52, oz + 3.0); g.add(counter);
      const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.44, 10), brassMat);
      kettle.position.set(ox - 7.9, 1.16, oz + 3.0); g.add(kettle);
      steamParticles.length = 0;
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.10, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf6f0df, transparent: true, opacity: 0.48 }));
        sp.position.set(ox - 7.9, 1.48 + s * 0.2, oz + 3.0);
        sp.userData = { offset: s * 0.4, baseX: ox - 7.9, baseZ: oz + 3.0 };
        g.add(sp); steamParticles.push(sp);
      }
      spawnCompanion(g, './assets/models/companion-cat.glb', ox - 4.7, 0.21, oz + 4.2, -0.5, 1.05);
      spawnCompanion(g, './assets/models/companion-owl.glb', ox + 6.4, 2.66, backZ + 1.2, 0.3, 1.0);

    } else if (arch === 'bakery_cafe') {
      // 02: Wood-fired terracotta brick oven + glowing hearth + chimney + pastry case + Calico Cat!
      const ovX = ox - w * 0.34, ovZ = backZ + 1.2;
      const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 1.7), brickMat);
      ovenBase.position.set(ovX, 0.78, ovZ); ovenBase.castShadow = true; g.add(ovenBase);
      const ovenDome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), brickMat);
      ovenDome.position.set(ovX, 1.40, ovZ); g.add(ovenDome);
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), brickMat);
      chimney.position.set(ovX, 2.95, ovZ - 0.3); g.add(chimney);
      const fm = new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xff8c2b, emissiveIntensity: 2.2 });
      fireMats.push(fm);
      const fire = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), fm);
      fire.position.set(ovX, 1.48, ovZ + 0.65); g.add(fire);
      const fLight = new THREE.PointLight(0xffb84d, 2.2, 7.5, 1.6);
      fLight.position.set(ovX, 1.65, ovZ + 1.15); g.add(fLight); lanternLights.push(fLight);
      // Display counter + warm rug + sleeping calico cat
      const pCase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.0), walnutMat);
      pCase.position.set(ox + 3.2, 0.58, oz + 3.8); g.add(pCase);
      const glassTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.85), glassMat);
      glassTop.position.set(ox + 3.2, 1.25, oz + 3.8); g.add(glassTop);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.04, 2.6), toon({ map: rugTex }));
      rug.position.set(ox, 0.19, oz + 4.3); g.add(rug);
      spawnCompanion(g, './assets/models/companion-cat.glb', ox - 1.6, 0.21, oz + 4.5, 0.4, 1.05);

    } else if (arch === 'observatory') {
      // 05: Curved observatory platform + gleaming brass telescope + perched Owl!
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.32, 20), walnutMat);
      deck.position.set(ox, 2.65, backZ + 2.2); g.add(deck);
      const tele = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.5, 14), brassMat);
      tele.position.set(ox, 3.65, backZ + 2.0); tele.rotation.z = 0.65; tele.rotation.x = 0.25; g.add(tele);
      const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.9, 12), espressoMat);
      stove.position.set(ox + 5.8, 0.62, backZ + 1.4); g.add(stove);
      const fm = new THREE.MeshStandardMaterial({ color: 0xffce6e, emissive: 0xff9448, emissiveIntensity: 2.0 });
      fireMats.push(fm);
      const ember = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.12), fm);
      ember.position.set(ox + 5.8, 0.62, backZ + 1.85); g.add(ember);
      spawnCompanion(g, './assets/models/companion-owl.glb', ox + 2.0, 2.81, backZ + 2.4, -0.4, 1.15);

    } else if (arch === 'greenhouse') {
      // 03: Glass conservatory roof arches + tiered terracotta plants!
      for (const gx of [-5.2, -1.7, 1.7, 5.2]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.09, 6, 20, Math.PI), leafMatA);
        rib.position.set(ox + gx, 1.6, oz - 1.2); rib.rotation.y = Math.PI / 2; g.add(rib);
      }
      addPottedPlant(g, ox - 5.2, oz + 3.6, 1.35);
      addPottedPlant(g, ox, oz + 4.4, 1.25);
      addPottedPlant(g, ox + 5.0, oz + 3.6, 1.3);
      spawnCompanion(g, './assets/models/companion-cat.glb', ox - 3.6, 0.21, oz + 4.2, -0.2, 1.0);

    } else if (arch === 'train_station') {
      // 04: Timber railway awning, station clock, cinema tripod light, clapperboard & perched Owl!
      const clockFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.16, 16), brassMat);
      clockFrame.position.set(ox, 2.95, backZ + 0.35); clockFrame.rotation.x = Math.PI / 2; g.add(clockFrame);
      const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.18, 16), toon({ color: 0xf6f0df }));
      clockFace.position.set(ox, 2.95, backZ + 0.35); clockFace.rotation.x = Math.PI / 2; g.add(clockFace);
      const loco = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 14), leafMatA);
      loco.position.set(ox + 5.5, 1.05, backZ + 1.4); loco.rotation.z = Math.PI / 2; g.add(loco);
      // Cinema softbox light tripod + vintage reel camera
      const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 1.75, 6), espressoMat);
      tripod.position.set(ox - 6.2, 0.96, oz + 3.6); tripod.castShadow = true; g.add(tripod);
      const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.48, 0.52), espressoMat);
      camBody.position.set(ox - 6.2, 1.88, oz + 3.6); g.add(camBody);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 10), brassMat);
      lens.position.set(ox - 5.75, 1.88, oz + 3.6); lens.rotation.z = Math.PI / 2; g.add(lens);
      const clap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.08), toon({ color: 0x2f2622 }));
      clap.position.set(ox - 4.4, 0.45, oz + 4.4); clap.rotation.y = 0.35; g.add(clap);
      spawnCompanion(g, './assets/models/companion-owl.glb', ox + 5.2, 1.82, backZ + 1.4, -0.3, 1.08);
      spawnCompanion(g, './assets/models/companion-cat.glb', ox - 2.0, 0.21, oz + 4.4, 0.6, 1.0);
    } else {
      // 08: Studio Cottage gallery pinboard + rug + flower box + cat
      const pin = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 0.08), toon({ map: pinTex }));
      pin.position.set(ox, 2.15, backZ + 0.22); g.add(pin);
      const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 2.8), toon({ map: rugTex }));
      rug.position.set(ox, 0.19, oz + 4.3); g.add(rug);
      spawnCompanion(g, './assets/models/companion-cat.glb', ox + 2.4, 0.21, oz + 4.2, -0.8, 1.0);
    }

    for (const ag of agents) {
      if (ag.desk) addDeskStation(g, ag.desk, ag.id);
    }
  }

  function renderEmptyPlot(plot) {
    const ox = plot.originX, oz = plot.originZ;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 9), toon({ color: 0x7c9e82 }));
    pad.position.set(ox, 0.02, oz); pad.receiveShadow = true; buildingsLayer.add(pad);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.18), timberMat);
    pole.position.set(ox, 1.05, oz); buildingsLayer.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 0.14), timberMat);
    board.position.set(ox, 1.9, oz); buildingsLayer.add(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshBasicMaterial({ map: createPlotSignTexture() }));
    face.position.set(ox, 1.9, oz + 0.08);
    face.userData = { interactiveType: 'empty_plot', plotIndex: plot.index, label: 'Build New Company' };
    buildingsLayer.add(face); interactiveObjects.push(face);
    const backFace = face.clone(); backFace.position.z = oz - 0.08; backFace.rotation.y = Math.PI;
    buildingsLayer.add(backFace); interactiveObjects.push(backFace);
  }

  function setLightingMood(moodName) {
    currentMood = moodName || 'day';
    const m = LIGHTING_MOODS[currentMood] || LIGHTING_MOODS.day;
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.FogExp2(m.fog, m.fogDensity);
    hemi.color.setHex(m.hemiSky); hemi.groundColor.setHex(m.hemiGround); hemi.intensity = m.hemiInt;
    sun.color.setHex(m.sunColor); sun.intensity = m.sunInt; sun.position.set(...m.sunPos);
    fill.intensity = m.fillInt;
    lampLights.forEach((l) => { l.intensity = m.lampInt; });
    lampBulbs.forEach((b) => { b.emissiveIntensity = m.lampEmissive; });
    lanternLights.forEach((l) => { l.intensity = m.lanternInt; });
    lanternBulbs.forEach((b) => { b.emissiveIntensity = currentMood === 'day' ? 0.35 : 2.9; });
    windowMats.forEach((wm) => { wm.map = winTextures[currentMood] || winTextures.day; wm.needsUpdate = true; });
    cloudMat.color.setHex(m.cloudColor);
  }

  function syncCompanies(snapshot) {
    const companies = Object.values(snapshot.companies || {});
    const agents = Object.values(snapshot.agents || {});
    const slots = snapshot.buildingSlots || [];
    const sig = JSON.stringify({
      c: companies.map((c) => `${c.id}:${c.plotIndex}:${c.name}:${c.archStyle || ''}`).sort(),
      a: agents.map((a) => `${a.id}:${a.companyId}:${a.deskSlot}`).sort(),
    });
    if (sig === builtSignature) return;
    builtSignature = sig;

    while (buildingsLayer.children.length) buildingsLayer.remove(buildingsLayer.children[0]);
    companionMixers.length = 0;
    navGrid.reset();
    lampLights = []; lampBulbs = []; windowMats = []; fireMats = []; rackLeds = []; interactiveObjects = [];
    deskStations.clear();

    const occupied = new Map();
    for (const co of companies) {
      const plot = slots[co.plotIndex % slots.length];
      if (!plot) continue;
      occupied.set(co.plotIndex, co);
      renderBuilding(co, plot, agents.filter((a) => a.companyId === co.id));
    }
    for (const plot of slots) if (!occupied.has(plot.index)) renderEmptyPlot(plot);
    setLightingMood(currentMood);
  }

  setLightingMood('day');
  let lastScreenTick = 0;
  function updateEnvironment(dt, elapsed, snapshot) {
    swayingTrees.forEach((t, i) => { t.rotation.z = Math.sin(elapsed * 0.9 + i) * 0.03; });
    for (const mx of companionMixers) mx.update(dt);
    for (const fm of fireMats) fm.emissiveIntensity = 1.9 + Math.sin(elapsed * 7.2) * 0.35;
    for (const cl of driftingClouds) {
      cl.position.x += cl.userData.speed * dt;
      if (cl.position.x > 46) cl.position.x = -46;
    }
    for (const p of pollenMotes) {
      p.position.y = p.userData.baseY + Math.sin(elapsed * p.userData.speed + p.userData.phase) * 0.28;
      p.position.x += Math.sin(elapsed * 0.25 + p.userData.phase) * dt * 0.14;
    }
    for (const s of steamParticles) {
      const cyc = ((elapsed * 0.65 + s.userData.offset) % 1.4) / 1.4;
      s.position.y = 1.48 + cyc * 1.15;
      s.position.x = s.userData.baseX + Math.sin(elapsed * 2 + s.userData.offset * 3) * 0.09;
      s.material.opacity = (1 - cyc) * 0.48;
      s.scale.setScalar(0.75 + cyc * 0.85);
    }
    const health = snapshot?.serverHealth || 'ok';
    const ledHex = health === 'error' ? 0xd94848 : health === 'testing' ? 0xe09c38 : 0x596946;
    for (const l of rackLeds) l.mat.color.setHex(Math.sin(elapsed * 3.5 + l.phase) > 0.15 ? ledHex : 0x26314f);

    if (snapshot && elapsed - lastScreenTick > 0.3) {
      lastScreenTick = elapsed;
      drawWhiteboard(whiteboard, snapshot);
      for (const [id, rec] of deskStations.entries()) {
        const ag = snapshot.agents?.[id];
        if (ag) rec.monitors.forEach((m, idx) => drawMonitorScreen(m, ag, elapsed + idx));
      }
    }
  }

  return {
    root, navGrid, get interactiveObjects() { return interactiveObjects; },
    syncCompanies, setLightingMood, updateEnvironment,
    refreshWhiteboard: (snap) => drawWhiteboard(whiteboard, snap),
    getCameraForCompany(coId, snapshot) {
      const co = snapshot?.companies?.[coId];
      const plot = snapshot?.buildingSlots?.[co?.plotIndex ?? 0];
      if (!plot) return CAMERA_PRESETS.campus;
      return { pos: [plot.originX + 4, 15.5, plot.originZ + 17.5], target: [plot.originX, 1.0, plot.originZ] };
    },
  };
}
