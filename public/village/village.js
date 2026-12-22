// The 3D village: ground, sky, cottages, workers, camera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { Kit, pick, rnd, toon } from './kit.js';
import { cottage, desk, inside, lantern, plant, WOOD } from './cottage.js';

const LEAF = ['#5c9440', '#74ab4a', '#8cbf55', '#4c8038'];
const LOOKS = {
  day: { top: '#5fb4e6', low: '#dff2ee', fog: '#cfe9ea', sun: '#fff1cf', sunPower: 2.25, air: '#d8ecff', ground: '#9ab070', airPower: 1.35, view: '#bfe6f5' },
  evening: { top: '#27315f', low: '#e79a78', fog: '#7a6a8a', sun: '#ff9f7a', sunPower: 0.75, air: '#7f8ce0', ground: '#4b4a80', airPower: 1.3, view: '#c98a90' },
};
const SEATS = [
  { x: -3.2, z: -2.3, turn: Math.PI * 0.86, clip: 'WhiteboardPoint' },
  { x: 0, z: -1.75, desk: 1 }, { x: 3.0, z: -1.55, desk: -1 },
  { x: -1.35, z: 1.45, desk: -1 }, { x: 1.75, z: 1.45, desk: 1 },
];

function tree(kit, x, z, size = 1) {
  kit.add('tube', '#7a4e30', [x, 1.1 * size, z], [0.5 * size, 2.4 * size, 0.5 * size]);
  kit.beam('#7a4e30', [x, 1.6 * size, z], [x + 0.9 * size, 2.7 * size, z + 0.2], 0.22 * size);
  const puffs = [[0, 3.6, 0, 2.7], [1.1, 3.0, 0.3, 1.9], [-1.1, 3.1, 0.2, 2], [0.2, 4.6, -0.1, 1.9], [-0.3, 2.9, 0.9, 1.6]];
  for (const [px, py, pz, r] of puffs) {
    kit.add('ball', '#4b7f38', [x + px * size, py * size, z + pz * size], [r * size, r * 0.86 * size, r * size]);
    for (let i = 0; i < 75; i++) {
      const v = new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize();
      const s = rnd(0.32, 0.55) * size;
      kit.add('leaf', v.y > 0.35 ? pick(LEAF.slice(1, 3)) : pick([LEAF[0], LEAF[3]]),
        [x + (px + v.x * r * 0.5) * size, (py + v.y * r * 0.43) * size, z + (pz + v.z * r * 0.5) * size], [s, s * 0.55, s],
        { rot: [rnd(-0.6, 0.6), rnd(0, 6), rnd(-0.6, 0.6)], vary: 0.035 });
    }
  }
}

function bush(kit, x, z, size, flowers = true) {
  for (let i = 0; i < 46; i++) {
    const a = rnd(0, 6.28); const r = Math.sqrt(rnd()) * size;
    const h = Math.sqrt(Math.max(0, size * size - r * r)) * 0.85;
    const s = rnd(0.25, 0.42);
    kit.add('leaf', pick(LEAF), [x + Math.cos(a) * r, h, z + Math.sin(a) * r], [s, s * 0.7, s], { rot: [rnd(0, 1), a, 0], vary: 0.04 });
    if (flowers && i % 5 === 0) kit.add('ball', pick(['#fff', '#ffd05c', '#f78f8f']), [x + Math.cos(a) * r, h + 0.14, z + Math.sin(a) * r], [0.13, 0.13, 0.13], { vary: 0 });
  }
}

const pathX = (z) => 0.5 + Math.sin((z - 4) * 0.16) * 3.2 * Math.min(1, Math.max(0, (z - 5) / 6));

function land(scene) {
  const size = 150;
  const g = new THREE.PlaneGeometry(size, size, 110, 110).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const colors = [];
  const a = new THREE.Color('#8fc25a'); const b = new THREE.Color('#74ae4b'); const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); const z = p.getZ(i);
    const far = Math.max(0, Math.hypot(x, z * 0.9) - 26);
    p.setY(i, -0.02 + Math.min(far * 0.16, 7) * (z < 6 ? 0.75 + 0.45 * Math.sin(x * 0.09 + 1) + 0.3 * Math.sin(z * 0.13) : 0));
    c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.45 + Math.sin(z * 0.5) * 1.6));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, toon({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  const kit = new Kit(scene);
  // Stone path from the camera to the door, and across to the neighbours
  const slab = (x, z) => {
    const s = rnd(0.55, 0.9);
    kit.add('soft', pick(['#d8cba8', '#c9bd9d', '#e3d8b8', '#bdb398']), [x, 0.03, z], [s, 0.14, s * rnd(0.7, 0.95)], { rot: [0, rnd(-0.3, 0.3), 0], vary: 0.025 });
  };
  for (let z = 5.1; z < 24; z += 0.72) for (let i = -1; i <= 1; i++) slab(pathX(z) + i * 0.78 + rnd(-0.08, 0.08), z + rnd(-0.1, 0.1));
  for (let x = -19; x < 19; x += 0.74) for (let i = 0; i < 2; i++) if (Math.abs(x - pathX(8.6)) > 1.3) slab(x, 8.4 + i * 0.7 + Math.sin(x * 0.2) * 0.5);

  // Grass and flowers
  const clear = (x, z) => Math.abs(x - pathX(z)) > 1.6 && Math.abs(z - 8.8 - Math.sin(x * 0.2) * 0.5) > 1 && !(Math.abs(x) < 6.6 && z < 5 && z > -4.6);
  for (let i = 0; i < 2600; i++) {
    const x = rnd(-24, 24); const z = rnd(-9, 20);
    if (!clear(x, z)) continue;
    const h = rnd(0.16, 0.38);
    if (i % 11 === 0) kit.add('ball', pick(['#ffffff', '#ffd95e', '#f79ab0', '#a9b8f5']), [x, h, z], [0.14, 0.1, 0.14], { vary: 0 });
    kit.add('cone', pick(['#6aa544', '#86bd52', '#a0cf62']), [x, h / 2, z], [0.1, h, 0.05], { rot: [rnd(-0.25, 0.25), rnd(0, 3), rnd(-0.25, 0.25)] });
  }

  // Fence, mailbox and barrels in front of the main cottage
  for (const [from, to] of [[-8.6, -1.6], [2.8, 8.4]]) {
    for (let x = from; x <= to; x += 0.62) kit.add('soft', '#b98552', [x, 0.42, 7.1], [0.14, 0.86, 0.12], { rot: [0, 0, rnd(-0.04, 0.04)] });
    for (const y of [0.3, 0.6]) kit.box('#a8733f', (from + to) / 2, y, 7.05, to - from + 0.2, 0.09, 0.07);
  }
  kit.box(WOOD, 2.35, 0.5, 6.7, 0.12, 1, 0.12).add('soft', '#d2503a', [2.35, 1.12, 6.7], [0.42, 0.36, 0.6]);
  for (const [x, z] of [[-1.5, 4.5], [2.4, 4.4], [3.1, 4.5]]) plant(kit, x, 0, z, 0.75);
  kit.add('tube', '#9a6238', [5.9, 0.45, 4.2], [0.75, 0.9, 0.75]).add('tube', '#5a4a40', [5.9, 0.62, 4.2], [0.79, 0.08, 0.79]);
  for (const [x, z] of [[-1.9, 9.9], [5.2, 9.9], [-9.5, 7.5]]) { kit.box('#4a3a30', x, 1.15, z, 0.12, 2.3, 0.12); lantern(kit, x, 2.5, z); }
  bush(kit, -4.3, 4.6, 0.8); bush(kit, -5.7, 4.3, 0.6); bush(kit, 4.6, 4.6, 0.7); bush(kit, 7.6, 3, 1); bush(kit, -8, 5.4, 0.9);
  for (const [x, z, s] of [[-8.6, -3.6, 1.35], [9.6, -5.2, 1.5], [-3.2, -9.5, 1.5], [4.6, -10.5, 1.7], [-22, 2, 1.4], [22.5, 4, 1.4], [-13.5, 12.8, 1.0], [12.5, 13.2, 0.95], [-27, -10, 1.8], [27, -11, 1.8], [14, -16, 1.8], [-14, -17, 1.8]]) tree(kit, x, z, s);
  kit.build();
}

function clouds(scene) {
  const kit = new Kit(scene);
  for (const [x, y, z, s] of [[-26, 13, -84, 0.75], [4, 17, -90, 0.9], [27, 12, -84, 0.7], [-52, 17, -88, 1], [50, 18, -88, 1]]) {
    for (let i = 0; i < 12; i++) {
      const r = rnd(4, 8) * s; const t = i / 11 - 0.5;
      kit.add('ball', '#ffffff', [x + t * 22 * s, y + (0.25 - t * t) * rnd(8, 22) * s, z + rnd(-2, 2)], [r * 1.25, r * 0.85, r], { vary: 0 });
    }
  }
  const group = kit.build({ shadows: false });
  group.children.forEach((m) => { m.receiveShadow = false; m.material = toon({ fog: false, emissive: '#8fa0b0', emissiveIntensity: 0.25 }); });
  return group;
}

export async function createVillage(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#cfe9ea', 42, 105);
  const camera = new THREE.PerspectiveCamera(27, 1, 1, 200);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, minPolarAngle: 0.7, maxPolarAngle: 1.42, minDistance: 11, maxDistance: 46, minAzimuthAngle: -0.9, maxAzimuthAngle: 0.9 });

  const air = new THREE.HemisphereLight('#fff', '#8aa860', 1.5);
  const sun = new THREE.DirectionalLight('#fff', 2.6);
  sun.position.set(-11, 19, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  const lamp = new THREE.PointLight('#ffc27a', 0, 14, 1.4);
  lamp.position.set(0.5, 3.4, 0.6);
  scene.add(air, sun, lamp);

  land(scene);
  const sky = clouds(scene);
  const main = cottage(scene);
  const panes = new THREE.MeshBasicMaterial();
  inside(main.base, main, panes);
  for (const s of SEATS) if (s.desk) desk(main.base, s.x, main.floor + 0.06, s.z + 0.75, s.desk);
  main.base.build(); main.lid.build();
  // Neighbours: closed until a project needs them
  const others = [
    cottage(scene, { x: -16.5, z: -2.5, turn: 0.32, w: 8.6, d: 6, h: 2.7, rise: 2.6, wing: 1, simple: true, roof: ['#3f7f8c', '#4a8f9a', '#376f7c'] }),
    cottage(scene, { x: 17, z: -3, turn: -0.32, w: 8.6, d: 6, h: 2.7, rise: 2.6, simple: true, roof: ['#7a9a4c', '#6b8a42', '#8aab58'] }),
  ];
  for (const o of others) { o.base.build(); o.lid.build(); }

  const smoke = Array.from({ length: 7 }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.5 }));
    scene.add(m);
    return m;
  });

  // Workers
  const loader = new GLTFLoader();
  const cache = new Map();
  const load = (name) => {
    if (!cache.has(name)) cache.set(name, loader.loadAsync(`./assets/models/${name}.glb`).then((gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const convert = (m) => (/outline/i.test(m.name) ? new THREE.MeshBasicMaterial({ color: '#4a3528' })
          : toon({ color: m.color, map: m.map, emissive: m.emissive, emissiveIntensity: Math.min(m.emissiveIntensity || 0, 0.6) }));
        o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
        o.castShadow = !/outline/i.test(o.material.name || '');
        o.frustumCulled = false;
      });
      return gltf;
    }));
    return cache.get(name);
  };
  let workers = [];
  function play(worker, clip) {
    const next = worker.clips[clip] || worker.clips.Idle;
    if (!next || worker.now === next) return;
    worker.now?.fadeOut(0.25);
    next.reset().fadeIn(0.25).play();
    worker.now = next;
  }
  let crew = 0;
  async function setTeam(team) {
    const mine = ++crew;
    const models = await Promise.all(team.map((t) => load(t.model)));
    if (mine !== crew) return;
    workers.forEach((w) => scene.remove(w.root));
    workers = team.map((t, i) => {
      const seat = SEATS[i];
      const root = SkeletonUtils.clone(models[i].scene);
      root.scale.setScalar(1.3);
      root.position.set(seat.x, main.floor + 0.06, seat.z);
      root.rotation.y = seat.turn || 0;
      root.userData.worker = t.id;
      scene.add(root);
      const mixer = new THREE.AnimationMixer(root);
      const clips = Object.fromEntries(models[i].animations.map((c) => [c.name, mixer.clipAction(c)]));
      const worker = { id: t.id, root, mixer, clips, rest: seat.clip || 'SitTyping' };
      play(worker, worker.rest);
      mixer.update(i * 0.7);
      return worker;
    });
  }
  const cat = await load('companion-cat');
  const kitty = cat.scene;
  kitty.scale.setScalar(1.6);
  kitty.position.set(-0.55, 0.03, 5.5); kitty.rotation.y = 0.5;
  scene.add(kitty);
  const catMixer = new THREE.AnimationMixer(kitty);
  if (cat.animations[0]) catMixer.clipAction(cat.animations[0]).play();

  // Look
  function setLook(name) {
    const l = LOOKS[name];
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, l.top); g.addColorStop(0.62, l.low); g.addColorStop(1, l.low);
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    scene.background = new THREE.CanvasTexture(c); scene.background.colorSpace = THREE.SRGBColorSpace;
    scene.fog.color.set(l.fog);
    panes.color.set(l.view);
    sun.color.set(l.sun); sun.intensity = l.sunPower;
    air.color.set(l.air); air.groundColor.set(l.ground); air.intensity = l.airPower;
    lampPower = name === 'evening' ? 17 : 5;
    sky.children.forEach((m) => m.material.color.set(name === 'evening' ? '#e8b0a4' : '#ffffff'));
  }
  let lampPower = 5;

  // Camera
  const views = {
    closed: { target: [0, 3.5, 0], angle: 0.34, up: 0.2, width: 18, height: 14.5 },
    open: { target: [0, 1.5, 0.2], angle: 0.12, up: 0.58, width: 13.4, height: 9.6 },
  };
  let view = 'closed'; let inset = { x: 0, y: 0 };
  let opened = 0; let moving = null;
  function place(name) {
    const v = views[name];
    const w = canvas.clientWidth - Math.abs(inset.x); const h = canvas.clientHeight - inset.y;
    const perUnit = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const px = canvas.clientHeight || 1;
    const dist = THREE.MathUtils.clamp(Math.max((v.width * px) / w, (v.height * px) / h) / perUnit, 14, 78);
    const t = new THREE.Vector3(...v.target);
    return { t, p: t.clone().add(new THREE.Vector3(Math.sin(v.angle) * Math.cos(v.up), Math.sin(v.up), Math.cos(v.angle) * Math.cos(v.up)).multiplyScalar(dist)), dist };
  }
  function resize() {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -inset.x / 2, inset.y / 2, w, h);
    const goal = place(view);
    controls.maxDistance = Math.max(46, goal.dist * 1.2);
    scene.fog.near = goal.dist + 12; scene.fog.far = goal.dist + 85;
    if (!moving) { camera.position.copy(goal.p); controls.target.copy(goal.t); controls.update(); }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go(name) {
    if (view === name) return;
    view = name;
    const goal = place(name);
    moving = { k: calm || still ? 1 : 0, p0: camera.position.clone(), t0: controls.target.clone(), o0: opened, ...goal, o: name === 'open' ? 1 : 0 };
  }

  let time = 0;
  function frame(dt) {
    time += dt;
    if (moving) {
      moving.k = Math.min(1, moving.k + dt / 1.8);
      const e = moving.k < 0.5 ? 4 * moving.k ** 3 : 1 - (-2 * moving.k + 2) ** 3 / 2;
      camera.position.lerpVectors(moving.p0, moving.p, e);
      controls.target.lerpVectors(moving.t0, moving.t, e);
      opened = THREE.MathUtils.lerp(moving.o0, moving.o, e);
      if (moving.k === 1) moving = null;
    }
    main.lid.group.visible = opened < 0.98;
    main.lid.group.position.y = opened * 9;
    main.lid.group.scale.setScalar(Math.max(0.001, 1 - opened * opened));
    lamp.intensity = lampPower * opened;
    workers.forEach((w) => { w.root.visible = opened > 0.02; if (opened > 0.02) w.mixer.update(dt); });
    if (!calm) {
      catMixer.update(dt);
      smoke.forEach((m, i) => {
        const t = (time * 0.13 + i / 7) % 1;
        m.position.set(main.smoke.x + t * 1.6 + Math.sin(t * 6 + i) * 0.15, main.smoke.y + t * 3, main.smoke.z);
        m.scale.setScalar(0.6 + t * 2); m.material.opacity = 0.55 * (1 - t);
      });
      sky.position.x = Math.sin(time * 0.02) * 5;
    }
    controls.update();
    renderer.render(scene, camera);
  }

  const v = new THREE.Vector3();
  function project(pos) {
    v.copy(pos).project(camera);
    return { x: ((v.x + 1) / 2) * canvas.clientWidth, y: ((1 - v.y) / 2) * canvas.clientHeight, ok: v.z < 1 };
  }
  const ray = new THREE.Raycaster();
  return {
    frame, resize, setLook, setTeam, go, renderer,
    setInset(next) { inset = next; resize(); },
    act: (id, clip) => { const w = workers.find((a) => a.id === id); if (w) play(w, clip || w.rest); },
    isOpen: () => opened > 0.9,
    head: (id) => { const w = workers.find((a) => a.id === id); return w && project(w.root.position.clone().add(new THREE.Vector3(0, 1.72, 0))); },
    pick(x, y) {
      if (opened < 0.9) return null;
      ray.setFromCamera(new THREE.Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera);
      const hit = workers.map((w) => [w.id, ray.ray.distanceToPoint(w.root.position.clone().add(new THREE.Vector3(0, 0.95, 0)))]).sort((a, b) => a[1] - b[1])[0];
      return hit && hit[1] < 0.75 ? hit[0] : null;
    },
  };
}
