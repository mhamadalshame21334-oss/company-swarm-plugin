import * as THREE from 'three';
import {
  createBrickWallTexture,
  createCorkboardTexture,
  createMonitorTexture,
  createRugTexture,
  createTileFloorTexture,
  createWhiteboardTexture,
  createWoodFloorTexture,
  drawMonitorScreen,
  drawWhiteboard,
} from './pixel-textures.js';

export const OFFICE_BOUNDS = {
  minX: -13.5,
  maxX: 13.5,
  minZ: -8.5,
  maxZ: 8.5,
};

export const NAV_CELL = 0.5;
const GRID_W = Math.ceil((OFFICE_BOUNDS.maxX - OFFICE_BOUNDS.minX) / NAV_CELL);
const GRID_H = Math.ceil((OFFICE_BOUNDS.maxZ - OFFICE_BOUNDS.minZ) / NAV_CELL);

export function createNavGrid() {
  const blocked = new Uint8Array(GRID_W * GRID_H);
  return {
    cell: NAV_CELL,
    w: GRID_W,
    h: GRID_H,
    minX: OFFICE_BOUNDS.minX,
    minZ: OFFICE_BOUNDS.minZ,
    blocked,
    worldToGrid(x, z) {
      return {
        gx: Math.max(0, Math.min(GRID_W - 1, Math.floor((x - OFFICE_BOUNDS.minX) / NAV_CELL))),
        gz: Math.max(0, Math.min(GRID_H - 1, Math.floor((z - OFFICE_BOUNDS.minZ) / NAV_CELL))),
      };
    },
    gridToWorld(gx, gz) {
      return {
        x: OFFICE_BOUNDS.minX + (gx + 0.5) * NAV_CELL,
        z: OFFICE_BOUNDS.minZ + (gz + 0.5) * NAV_CELL,
      };
    },
    blockRect(cx, cz, w, d) {
      const x0 = Math.max(0, Math.floor((cx - w / 2 - OFFICE_BOUNDS.minX) / NAV_CELL));
      const x1 = Math.min(GRID_W - 1, Math.floor((cx + w / 2 - OFFICE_BOUNDS.minX) / NAV_CELL));
      const z0 = Math.max(0, Math.floor((cz - d / 2 - OFFICE_BOUNDS.minZ) / NAV_CELL));
      const z1 = Math.min(GRID_H - 1, Math.floor((cz + d / 2 - OFFICE_BOUNDS.minZ) / NAV_CELL));
      for (let gz = z0; gz <= z1; gz++) {
        for (let gx = x0; gx <= x1; gx++) {
          blocked[gz * GRID_W + gx] = 1;
        }
      }
    },
    isBlocked(gx, gz) {
      if (gx < 0 || gz < 0 || gx >= GRID_W || gz >= GRID_H) return true;
      return blocked[gz * GRID_W + gx] === 1;
    },
  };
}

export const CAMERA_PRESETS = {
  overview: { pos: [14.5, 16.5, 18.5], target: [-0.4, 0.8, 0.4] },
  war_room: { pos: [-5.5, 7.2, 4.0], target: [-9.0, 1.3, -4.4] },
  strategy: { pos: [-8.5, 6.2, 6.8], target: [-9.0, 1.1, 0.8] },
  design: { pos: [-0.5, 5.5, 0.8], target: [-1.2, 1.1, -5.8] },
  engineering: { pos: [6.5, 9.2, 10.5], target: [2.2, 1.0, 1.4] },
  qa: { pos: [12.5, 6.4, 3.0], target: [9.4, 1.3, -4.6] },
  lounge: { pos: [-4.2, 5.8, 11.4], target: [-9.4, 0.9, 5.3] },
};

const LIGHTING_MOODS = {
  day: {
    bg: 0x202b3c,
    fog: 0x202b3c,
    sky: 0x7dd3fc,
    hemiSky: 0xfff8eb,
    hemiGround: 0x6c5848,
    hemiInt: 1.05,
    sunColor: 0xfff2dc,
    sunInt: 1.95,
    sunPos: [-16, 18, 8],
    fillInt: 0.48,
    shaftOpacity: 0.08,
    lampInt: 0.0,
    lampEmissive: 0.15,
    windowNightGlow: 0.0,
  },
  golden: {
    bg: 0x2b2024,
    fog: 0x2b2024,
    sky: 0xf59e0b,
    hemiSky: 0xffd19c,
    hemiGround: 0x4b3532,
    hemiInt: 0.82,
    sunColor: 0xff9b54,
    sunInt: 2.25,
    sunPos: [-22, 10, 6],
    fillInt: 0.35,
    shaftOpacity: 0.13,
    lampInt: 1.5,
    lampEmissive: 1.6,
    windowNightGlow: 0.2,
  },
  night: {
    bg: 0x0f1726,
    fog: 0x0f1726,
    sky: 0x162238,
    hemiSky: 0x7ea2d6,
    hemiGround: 0x263244,
    hemiInt: 0.72,
    sunColor: 0x93c5fd,
    sunInt: 0.85,
    sunPos: [-14, 15, 10],
    fillInt: 0.42,
    shaftOpacity: 0.05,
    lampInt: 5.5,
    lampEmissive: 3.4,
    windowNightGlow: 1.0,
  },
};

function box(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function buildOfficeScene(scene) {
  const navGrid = createNavGrid();
  const root = new THREE.Group();
  scene.add(root);

  const animatedFans = [];
  const swayingPlants = [];
  const rackLeds = [];
  const lampLights = [];
  const lampBulbs = [];
  const deskStations = new Map(); // agentId -> { monitors: [{texture, canvas, ctx}], group, active }
  const interactiveObjects = [];
  const steamParticles = [];
  const dustParticles = [];
  const skylineWindows = [];

  // --- Shared crisp pixel materials ---
  const woodTex = createWoodFloorTexture();
  const tileTex = createTileFloorTexture();
  const brickTex = createBrickWallTexture();
  const rugTex = createRugTexture();
  const corkTex = createCorkboardTexture();

  const floorWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.04 });
  const floorTileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.62, metalness: 0.14 });
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9, metalness: 0.02 });
  const wallPlasterMat = new THREE.MeshStandardMaterial({ color: 0x384354, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa5d8f0,
    transparent: true,
    opacity: 0.24,
    roughness: 0.1,
    metalness: 0.3,
    depthWrite: false,
  });
  const deskTopMat = new THREE.MeshStandardMaterial({ color: 0xc89f72, roughness: 0.58 });
  const deskOverflowMat = new THREE.MeshStandardMaterial({ color: 0x5c6f84, roughness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.45, metalness: 0.55 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x333c4b, roughness: 0.68 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7c4329, roughness: 0.55 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97b42, roughness: 0.32, metalness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.7 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d8a56, roughness: 0.75 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb9684b, roughness: 0.78 });

  // --- Lighting rig ---
  const hemi = new THREE.HemisphereLight(0xfff8eb, 0x6c5848, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2dc, 1.95);
  sun.position.set(-16, 18, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rimFill = new THREE.DirectionalLight(0x60a5fa, 0.48);
  rimFill.position.set(16, 12, 12);
  scene.add(rimFill);

  // --- Main floor & sub-slab ---
  root.add(box(28, 0.5, 18, trimMat, 0, -0.35, 0, false, true));
  const mainFloor = box(27.2, 0.12, 17.2, floorWoodMat, 0, -0.06, 0, false, true);
  root.add(mainFloor);

  // QA Lab cool tile floor zone (back-right)
  root.add(box(7.2, 0.04, 6.2, floorTileMat, 9.8, 0.015, -5.2, false, true));
  // Design Studio studio rug
  root.add(box(4.6, 0.03, 3.6, new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.85 }), -1.2, 0.015, -5.6, false, true));
  // Lounge woven rug
  const rug = box(5.4, 0.03, 4.0, new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }), -9.4, 0.018, 5.4, false, true);
  root.add(rug);

  // --- Outer Walls (cutaway front/right for crisp isometric visibility) ---
  root.add(box(27.6, 4.4, 0.4, brickMat, 0, 2.2, -8.8, true, true));
  // Left window loft wall segments with 3 tall windows
  root.add(box(0.4, 4.4, 1.8, wallPlasterMat, -13.8, 2.2, -7.8));
  root.add(box(0.4, 4.4, 2.0, wallPlasterMat, -13.8, 2.2, -2.8));
  root.add(box(0.4, 4.4, 2.0, wallPlasterMat, -13.8, 2.2, 2.6));
  root.add(box(0.4, 4.4, 1.8, wallPlasterMat, -13.8, 2.2, 7.8));
  root.add(box(0.4, 0.75, 17.6, wallPlasterMat, -13.8, 0.375, 0));
  root.add(box(0.4, 0.65, 17.6, wallPlasterMat, -13.8, 4.08, 0));

  // Exterior animated skyline backdrop behind the left windows
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.2), skyMat);
  skyPlane.position.set(-15.8, 2.4, 0);
  skyPlane.rotation.y = Math.PI / 2;
  root.add(skyPlane);

  const bldgMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 });
  for (let i = 0; i < 8; i++) {
    const h = 1.6 + (i % 3) * 1.1;
    const z = -6.8 + i * 1.95;
    root.add(box(0.4, h, 1.2, bldgMat, -15.0, h * 0.5 + 0.2, z, false, false));
    for (let wy = 0; wy < 3; wy++) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.18), winMat.clone());
      wMesh.position.set(-14.78, 0.9 + wy * 0.65, z - 0.25 + (wy % 2) * 0.45);
      root.add(wMesh);
      skylineWindows.push(wMesh);
    }
  }

  // Mullions & window sunbeam light shafts
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const wz of [-5.4, -0.1, 5.2]) {
    root.add(box(0.12, 3.0, 3.3, glassMat, -13.75, 2.25, wz, false, false));
    root.add(box(0.16, 3.0, 0.08, trimMat, -13.72, 2.25, wz, false, false));
    root.add(box(0.16, 0.08, 3.3, trimMat, -13.72, 2.25, wz, false, false));

    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6), shaftMat);
    shaft.rotation.x = -Math.PI / 2.6;
    shaft.rotation.z = -Math.PI / 2;
    shaft.rotation.order = 'YXZ';
    shaft.rotation.y = Math.PI / 2;
    shaft.position.set(-10.8, 1.65, wz);
    root.add(shaft);
  }

  // Floating sunlit dust motes
  for (let i = 0; i < 36; i++) {
    const mote = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.55 }),
    );
    mote.position.set(-12.5 + Math.random() * 22, 0.9 + Math.random() * 2.8, -6.5 + Math.random() * 13);
    mote.userData = { speed: 0.25 + Math.random() * 0.4, phase: Math.random() * Math.PI * 2, baseY: mote.position.y };
    root.add(mote);
    dustParticles.push(mote);
  }

  // --- ZONE 1: Glass War Room (back-left) ---
  // Partition walls with doorway gap on right side (z in [-2.6, -1.2])
  root.add(box(0.16, 2.8, 4.8, glassMat, -5.2, 1.4, -6.2, false, false));
  root.add(box(0.22, 0.14, 4.8, trimMat, -5.2, 2.82, -6.2));
  root.add(box(8.3, 2.8, 0.16, glassMat, -9.4, 1.4, -1.0, false, false));
  root.add(box(8.3, 0.14, 0.22, trimMat, -9.4, 2.82, -1.0));
  // Aluminum posts
  for (const px of [-13.5, -9.4, -5.2]) {
    root.add(box(0.18, 2.9, 0.18, trimMat, px, 1.45, -1.0));
  }
  navGrid.blockRect(-5.2, -6.2, 0.5, 5.0);
  navGrid.blockRect(-9.4, -1.0, 8.2, 0.5);

  // Conference table
  root.add(box(4.4, 0.14, 1.85, deskTopMat, -9.1, 0.78, -3.1));
  for (const lx of [-10.9, -7.3]) {
    root.add(box(0.14, 0.76, 1.4, darkMetalMat, lx, 0.38, -3.1));
  }
  navGrid.blockRect(-9.1, -3.1, 4.6, 2.0);
  // War room mini laptops
  for (const mx of [-10.4, -8.8, -7.6]) {
    root.add(box(0.45, 0.04, 0.32, trimMat, mx, 0.87, -3.5));
    root.add(box(0.45, 0.28, 0.04, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 }), mx, 1.0, -3.66));
  }

  // Clickable Live 3D Kanban Whiteboard!
  const whiteboard = createWhiteboardTexture();
  root.add(box(5.6, 2.55, 0.12, trimMat, -9.3, 2.15, -8.48));
  const wbScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.3, 2.3),
    new THREE.MeshBasicMaterial({ map: whiteboard.texture }),
  );
  wbScreen.position.set(-9.3, 2.15, -8.4);
  wbScreen.userData = { interactiveType: 'whiteboard', label: 'War Room Whiteboard' };
  root.add(wbScreen);
  interactiveObjects.push(wbScreen);

  // --- ZONE 2: Strategy Corkboard & Design Studio Swatch Wall ---
  const cork = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 0.08), new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.88 }));
  cork.position.set(-10.8, 2.2, -0.78);
  root.add(cork);

  // Design studio color swatches on back brick wall
  const swatches = [0xf59e0b, 0x10b981, 0x22d3ee, 0xf97316, 0x14b8a6, 0xf43f5e];
  swatches.forEach((col, i) => {
    root.add(box(0.62, 0.62, 0.06, new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }), -3.0 + i * 0.78, 2.4, -8.52));
  });
  // Framed pixel poster
  root.add(box(1.9, 1.2, 0.08, trimMat, 2.8, 2.35, -8.52));
  root.add(box(1.68, 0.98, 0.04, new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x14b8a6, emissiveIntensity: 0.25 }), 2.8, 2.35, -8.47));

  // --- Helper: Workstation Desk builder (Dual live monitors, chair, lamp, keyboard, mug) ---
  function createWorkstation(deskPos, { isOverflow = false, agentId = null, screenType = 'code' } = {}) {
    const g = new THREE.Group();
    g.position.set(deskPos.x, 0, deskPos.z);

    // Desk slab & steel legs
    const topMat = isOverflow ? deskOverflowMat : deskTopMat;
    g.add(box(2.05, 0.1, 0.96, topMat, 0, 0.76, 0));
    g.add(box(0.1, 0.74, 0.8, darkMetalMat, -0.88, 0.37, 0));
    g.add(box(0.1, 0.74, 0.8, darkMetalMat, 0.88, 0.37, 0));
    // Modesty panel
    g.add(box(1.8, 0.34, 0.06, darkMetalMat, 0, 0.54, -0.34));

    // Dual monitors facing +Z (toward seated agent!)
    const monitors = [];
    for (const mx of [-0.42, 0.42]) {
      g.add(box(0.16, 0.04, 0.14, darkMetalMat, mx, 0.83, -0.24));
      g.add(box(0.06, 0.24, 0.06, darkMetalMat, mx, 0.95, -0.26));
      g.add(box(0.76, 0.48, 0.06, darkMetalMat, mx, 1.15, -0.22));
      const mon = createMonitorTexture();
      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.4),
        new THREE.MeshBasicMaterial({ map: mon.texture }),
      );
      screenMesh.position.set(mx, 1.15, -0.185);
      g.add(screenMesh);
      monitors.push(mon);
    }

    // Keyboard, mouse, ceramic coffee mug
    g.add(box(0.62, 0.03, 0.22, darkMetalMat, -0.05, 0.825, 0.14));
    g.add(box(0.1, 0.03, 0.14, creamMat, 0.42, 0.825, 0.16));
    g.add(box(0.1, 0.14, 0.1, creamMat, 0.76, 0.88, 0.18));

    // Desk lamp (glows dynamically in Golden Hour & Night Crunch!)
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.15,
    });
    g.add(box(0.16, 0.04, 0.16, darkMetalMat, -0.78, 0.83, -0.22));
    g.add(box(0.04, 0.36, 0.04, copperMat, -0.78, 1.02, -0.24));
    const bulb = box(0.18, 0.1, 0.14, lampBulbMat, -0.72, 1.2, -0.16, false, false);
    g.add(bulb);
    lampBulbs.push(lampBulbMat);

    if (!isOverflow) {
      const pt = new THREE.PointLight(0xffb55c, 0.0, 5.2, 2);
      pt.position.set(-0.65, 1.35, 0.0);
      g.add(pt);
      lampLights.push(pt);
    }

    // Ergonomic rolling office chair at +0.72z
    g.add(box(0.52, 0.08, 0.52, chairMat, 0, 0.44, 0.72));
    g.add(box(0.5, 0.58, 0.08, chairMat, 0, 0.74, 0.96));
    g.add(box(0.08, 0.36, 0.08, darkMetalMat, 0, 0.22, 0.72));
    g.add(box(0.46, 0.06, 0.46, darkMetalMat, 0, 0.05, 0.72));

    root.add(g);
    navGrid.blockRect(deskPos.x, deskPos.z - 0.05, 2.2, 1.15);

    const record = { group: g, monitors, active: !isOverflow, screenType };
    if (agentId) deskStations.set(agentId, record);
    return record;
  }

  // --- ZONE 4: QA & Server Rack Lab (back-right) ---
  for (let r = 0; r < 3; r++) {
    const rx = 8.4 + r * 1.55;
    const rz = -7.6;
    root.add(box(1.18, 2.85, 0.95, trimMat, rx, 1.425, rz));
    navGrid.blockRect(rx, rz, 1.4, 1.2);
    // 6 blinking LED status strips per server rack
    for (let row = 0; row < 6; row++) {
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.04), ledMat);
      led.position.set(rx, 0.65 + row * 0.35, rz + 0.49);
      root.add(led);
      rackLeds.push({ mesh: led, mat: ledMat, phase: r * 1.7 + row * 0.9 });
    }
  }

  // --- ZONE 5: Espresso Break Lounge (front-left) ---
  // Espresso counter
  root.add(box(3.4, 0.96, 1.1, new THREE.MeshStandardMaterial({ color: 0x4b362a, roughness: 0.72 }), -11.4, 0.48, 3.6));
  root.add(box(3.5, 0.1, 1.2, creamMat, -11.4, 0.98, 3.6));
  navGrid.blockRect(-11.4, 3.6, 3.6, 1.3);
  // Copper espresso machine
  root.add(box(0.85, 0.56, 0.58, copperMat, -11.9, 1.31, 3.55));
  root.add(box(0.32, 0.18, 0.24, darkMetalMat, -11.9, 1.25, 3.8));
  // Animated rising 3D pixel steam cubes above espresso machine
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.11),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.5 }),
    );
    s.position.set(-11.9 + (Math.random() - 0.5) * 0.2, 1.65 + i * 0.18, 3.58);
    s.userData = { offset: i * 0.45, baseX: -11.9, baseZ: 3.58 };
    root.add(s);
    steamParticles.push(s);
  }
  // Bubbling watercooler
  root.add(box(0.48, 0.95, 0.48, creamMat, -9.2, 0.475, 3.55));
  root.add(box(0.42, 0.55, 0.42, new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.12 }), -9.2, 1.22, 3.55));
  navGrid.blockRect(-9.2, 3.55, 0.7, 0.7);
  // Leather sofa & coffee table
  root.add(box(2.8, 0.45, 0.92, leatherMat, -9.4, 0.25, 7.2));
  root.add(box(2.8, 0.58, 0.24, leatherMat, -9.4, 0.68, 7.56));
  root.add(box(1.7, 0.08, 0.85, deskTopMat, -9.4, 0.42, 5.75));
  navGrid.blockRect(-9.4, 7.2, 3.0, 1.1);
  navGrid.blockRect(-9.4, 5.75, 1.8, 0.95);

  // --- Decorative swaying potted plants ---
  function addPlant(x, z, scale = 1) {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.add(box(0.46 * scale, 0.46 * scale, 0.46 * scale, potMat, 0, 0.23 * scale, 0));
    const leaves = new THREE.Group();
    leaves.position.y = 0.52 * scale;
    leaves.add(box(0.62 * scale, 0.52 * scale, 0.62 * scale, plantLeafMat, 0, 0.22 * scale, 0));
    leaves.add(box(0.42 * scale, 0.36 * scale, 0.42 * scale, plantLeafMat, 0.18 * scale, 0.52 * scale, -0.1 * scale));
    leaves.add(box(0.36 * scale, 0.34 * scale, 0.36 * scale, plantLeafMat, -0.18 * scale, 0.44 * scale, 0.16 * scale));
    p.add(leaves);
    root.add(p);
    swayingPlants.push(leaves);
    navGrid.blockRect(x, z, 0.65 * scale, 0.65 * scale);
  }
  addPlant(-12.8, 6.8, 1.15);
  addPlant(-4.3, -7.6, 1.0);
  addPlant(5.6, -7.6, 1.2);
  addPlant(12.2, 1.2, 1.0);
  addPlant(-5.2, 7.3, 0.9);

  // --- 3 Rotating Industrial Ceiling Fans ---
  for (const fx of [-8.8, 0.5, 8.8]) {
    const fan = new THREE.Group();
    fan.position.set(fx, 4.35, fx < -4 ? -4.5 : 0.8);
    fan.add(box(0.14, 0.7, 0.14, darkMetalMat, 0, 0.35, 0));
    const blades = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const blade = box(1.9, 0.04, 0.22, darkMetalMat, 0, 0, 0, false, false);
      blade.rotation.y = (b * Math.PI) / 2;
      blade.position.set(Math.cos((b * Math.PI) / 2) * 0.95, 0, -Math.sin((b * Math.PI) / 2) * 0.95);
      blades.add(blade);
    }
    fan.add(blades);
    root.add(fan);
    animatedFans.push(blades);
  }

  // Standby overflow desk slots (created visually dim until an elastic agent joins)
  const overflowDeskGroups = [];
  const overflowDesksCoords = [
    { x: 6.4, z: -0.9 }, { x: 10.2, z: -0.9 },
    { x: 6.4, z: 3.1 }, { x: 10.2, z: 3.1 },
    { x: 6.4, z: 6.3 }, { x: 10.2, z: 6.3 },
  ];
  for (const d of overflowDesksCoords) {
    overflowDeskGroups.push(createWorkstation(d, { isOverflow: true }));
  }

  function ensureCoreDesks(agentsMap) {
    for (const agent of Object.values(agentsMap)) {
      if (deskStations.has(agent.id)) continue;
      if (agent.isOverflow && typeof agent.overflowSlot === 'number' && overflowDeskGroups[agent.overflowSlot]) {
        const rec = overflowDeskGroups[agent.overflowSlot];
        rec.active = true;
        deskStations.set(agent.id, rec);
      } else if (agent.desk) {
        createWorkstation(agent.desk, { isOverflow: false, agentId: agent.id, screenType: agent.screenType });
      }
    }
  }

  function setLightingMood(moodName) {
    const m = LIGHTING_MOODS[moodName] || LIGHTING_MOODS.day;
    scene.background = new THREE.Color(m.bg);
    scene.fog = new THREE.FogExp2(m.fog, 0.014);
    skyMat.color.setHex(m.sky);
    hemi.color.setHex(m.hemiSky);
    hemi.groundColor.setHex(m.hemiGround);
    hemi.intensity = m.hemiInt;
    sun.color.setHex(m.sunColor);
    sun.intensity = m.sunInt;
    sun.position.set(...m.sunPos);
    rimFill.intensity = m.fillInt;
    shaftMat.opacity = m.shaftOpacity;
    lampLights.forEach((l) => { l.intensity = m.lampInt; });
    lampBulbs.forEach((mat) => { mat.emissiveIntensity = m.lampEmissive; });
    skylineWindows.forEach((w, i) => {
      w.material.opacity = m.windowNightGlow * (0.45 + 0.55 * ((i % 3) / 2));
    });
  }

  setLightingMood('day');

  let lastScreenTick = 0;
  function updateEnvironment(dt, elapsed, snapshot) {
    // Rotate ceiling fans
    for (const f of animatedFans) f.rotation.y += dt * 3.1;

    // Gentle plant sway
    swayingPlants.forEach((pl, i) => {
      pl.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.035;
      pl.rotation.x = Math.cos(elapsed * 1.1 + i) * 0.02;
    });

    // Rising espresso steam cubes
    for (const s of steamParticles) {
      const cycle = ((elapsed * 0.7 + s.userData.offset) % 1.4) / 1.4;
      s.position.y = 1.62 + cycle * 1.15;
      s.position.x = s.userData.baseX + Math.sin(elapsed * 2 + s.userData.offset * 3) * 0.08;
      s.material.opacity = (1 - cycle) * 0.52;
      const sc = 0.7 + cycle * 0.85;
      s.scale.setScalar(sc);
    }

    // Floating sunbeam dust motes
    for (const d of dustParticles) {
      d.position.y = d.userData.baseY + Math.sin(elapsed * d.userData.speed + d.userData.phase) * 0.25;
      d.position.x += Math.sin(elapsed * 0.2 + d.userData.phase) * dt * 0.08;
    }

    // Pulsing QA server rack LEDs based on real serverHealth
    const health = snapshot?.serverHealth || 'ok';
    const baseHex = health === 'error' ? 0xef4444 : health === 'testing' ? 0xf59e0b : 0x22c55e;
    for (const l of rackLeds) {
      const pulse = Math.sin(elapsed * (health === 'testing' ? 7 : 3.2) + l.phase) > 0.15;
      l.mat.color.setHex(pulse ? baseHex : 0x1e293b);
    }

    // Periodically refresh dynamic 3D monitors (~4fps for crisp zero-jank updates)
    if (snapshot && elapsed - lastScreenTick > 0.25) {
      lastScreenTick = elapsed;
      drawWhiteboard(whiteboard, snapshot);
      for (const [agentId, rec] of deskStations.entries()) {
        const ag = snapshot.agents?.[agentId];
        if (!ag) continue;
        rec.monitors.forEach((mon, idx) => {
          drawMonitorScreen(mon, ag, elapsed + idx * 0.7);
        });
      }
    }
  }

  return {
    root,
    navGrid,
    interactiveObjects,
    deskStations,
    ensureCoreDesks,
    setLightingMood,
    updateEnvironment,
    refreshWhiteboard: (snapshot) => drawWhiteboard(whiteboard, snapshot),
  };
}
