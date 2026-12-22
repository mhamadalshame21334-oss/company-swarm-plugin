// Shows one painted place with real depth. The picture is stretched over a relief made from its
// depth map, so near things slide in front of far things when you move. People are separate layers.
import * as THREE from 'three';
import { ROOMS, createRoomView } from './view3d.js';

const W = 1344; const H = 756; // size of every painting
const FAR = 20; // distance of the painting from the eye
const HALF = 5; // half its height at that distance
const near = (d) => 1 / (0.82 + 0.42 * d); // depth 0 (far) .. 1 (near) to distance

const GRADE = `
  uniform vec3 tint; uniform float night; uniform float glow; uniform float bright;
  vec3 grade(vec3 c) {
    float warm = smoothstep(0.62, 0.95, c.r) * smoothstep(0.08, 0.42, c.r - c.b);
    vec3 dark = c * tint;
    vec3 lit = c * (1.0 + 0.16 * glow);
    return mix(mix(c, dark, night), lit, warm * mix(0.12, 0.85, night)) * bright;
  }`;
const LIGHT = { day: ['#ffffff', 0], golden: ['#ffc48f', 0.75], night: ['#5d6cae', 0.92] };

export function createScene(canvas, base = './art/') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // paintings are shown exactly as drawn
  const solid = createRoomView(canvas, renderer, base); let in3d = false; // rooms already built in real 3D
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(HALF / FAR)), W / H, 1, 60);
  const loader = new THREE.TextureLoader();
  const textures = new Map();
  const texture = (name) => {
    if (!textures.has(name)) textures.set(name, loader.loadAsync(`${base}${name}.webp`).then((t) => { t.generateMipmaps = true; t.anisotropy = 4; return t; }));
    return textures.get(name);
  };
  const shared = { tint: { value: new THREE.Color('#fff') }, night: { value: 0 }, glow: { value: 0 }, time: { value: 0 } };
  const material = (map, sprite) => new THREE.ShaderMaterial({
    transparent: sprite, depthWrite: !sprite, depthTest: true,
    uniforms: { ...shared, map: { value: map }, bright: { value: 1 }, sway: { value: 0 }, squash: { value: 0 }, ring: { value: 0 }, texel: { value: new THREE.Vector2(1 / (map.image?.width || W), 1 / (map.image?.height || H)) } },
    vertexShader: `varying vec2 vUv; uniform float sway; uniform float squash;
      void main() { vUv = uv; vec3 p = position; ${sprite ? 'p.y += squash * uv.y * uv.y; p.x += sway * uv.y * uv.y;' : ''} gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform float ring; uniform vec2 texel; ${GRADE}
      void main() {
        vec4 c = texture2D(map, vUv);
        ${sprite ? `if (ring > 0.0) {
          float a = 0.0;
          for (int i = 0; i < 12; i++) { float t = float(i) * 0.5236; a = max(a, texture2D(map, vUv + vec2(cos(t), sin(t)) * texel * 2.5).a); }
          vec3 edge = vec3(1.0, 0.86, 0.36);
          gl_FragColor = vec4(mix(edge, grade(c.rgb), c.a), max(c.a, a * ring)); if (gl_FragColor.a < 0.02) discard; return; }
          if (c.a < 0.02) discard;` : ''}
        gl_FragColor = vec4(grade(c.rgb), c.a);
      }`,
  });

  // A pixel of the painting, at a depth, as a point in the 3D world
  const point = (x, y, d) => { const s = near(d); return [((x - W / 2) / (H / 2)) * HALF * s, (-(y - H / 2) / (H / 2)) * HALF * s, -FAR * s]; };

  let people = {}; let info = null; let place = null; let actors = []; let motes = null; let depthData = null;
  const ready = fetch(`${base}people.json`).then((r) => r.json()).then((j) => { info = j; });

  async function readDepth(name) {
    const image = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `${base}${name}-depth.png`; });
    const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
    return { w: image.width, h: image.height, px: g.getImageData(0, 0, image.width, image.height).data };
  }
  const depthAt = (x, y) => {
    const X = Math.max(0, Math.min(depthData.w - 1, Math.round((x / W) * depthData.w)));
    const Y = Math.max(0, Math.min(depthData.h - 1, Math.round((y / H) * depthData.h)));
    return depthData.px[(Y * depthData.w + X) * 4] / 255;
  };

  function relief(map) {
    const nx = 320; const ny = 180;
    const g = new THREE.PlaneGeometry(1, 1, nx, ny);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = (p.getX(i) + 0.5) * W; const y = (0.5 - p.getY(i)) * H;
      p.setXYZ(i, ...point(x, y, depthAt(x, y)));
    }
    return new THREE.Mesh(g, material(map, false));
  }

  // Which layer shows a person: {x, y, w, h} in painting pixels, feet at the bottom
  async function addPerson({ id, art, box, d, still }) {
    const map = await texture(art);
    const g = new THREE.PlaneGeometry(1, 1, 1, 12);
    g.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(g, material(map, true));
    const actor = { id, mesh, art, box: { ...box }, home: { ...box }, d, still, phase: Math.random() * 6.3, mood: 'work', hop: 0, path: null, flip: 1 };
    mesh.renderOrder = 10 + box.y + box.h;
    layout(actor);
    return actor;
  }
  function layout(a) {
    const s = near(Math.min(1, a.d + 0.02)); const { x, y, w, h } = a.box;
    const unit = (HALF / (H / 2)) * s;
    a.mesh.position.set(...point(x + w / 2, y + h, Math.min(1, a.d + 0.02)));
    a.mesh.scale.set(w * unit * a.flip, h * unit, 1);
    a.mesh.material.depthTest = false; // people are always drawn over the room behind them
  }

  // Free standing places in each painting, for newly hired people: x, feet y, height
  const SPOTS = {
    office: [[975, 640, 142], [800, 716, 158], [455, 640, 148], [600, 668, 150], [880, 560, 132]],
    bakery: [[800, 618, 150], [668, 652, 152], [735, 545, 140], [1165, 690, 160], [600, 690, 158]],
    green: [[690, 660, 150], [560, 560, 140], [742, 520, 132], [600, 610, 146], [860, 740, 156]],
    station: [[520, 640, 160], [420, 735, 190], [735, 600, 150], [660, 735, 190], [900, 640, 160]],
    tower: [[575, 690, 128], [850, 675, 126], [420, 480, 112], [900, 480, 112], [650, 700, 128]],
    cottage: [[316, 610, 92], [820, 600, 92], [740, 652, 98], [494, 645, 96], [246, 572, 84]],
  };
  const EXTRAS = ['office-front', 'baker-front', 'botanist-front'];
  const TRAVEL = [['office', 3], ['bakery', 3], ['green', 3], ['station', 2], ['station', 0], ['office', 4], ['bakery', 0]];

  // team: [{id, art?}] ; people painted in the place stay as villagers until they get a job
  async function open(name, team = [], casting = {}) {
    if (ROOMS.includes(name)) { await solid.open(name, team, casting, team.length < 4); in3d = true; current = name; return; }
    await ready;
    const [map, depth] = await Promise.all([texture(name), readDepth(name)]);
    const used = new Set(); const list = [];
    const local = info[name] || [];
    const free = [];
    for (const t of team) {
      const [from, i] = (casting[t.id] || '').split('-');
      if (from === name && local[i] && !used.has(+i)) { used.add(+i); list.push([t.id, +i]); } else free.push(t);
    }
    let spot = 0;
    const late = [];
    for (const t of free) {
      const i = local.findIndex((_, n) => !used.has(n));
      const cast = casting[t.id];
      if (!cast && i >= 0) { used.add(i); list.push([t.id, i]); } else late.push([t, cast]);
    }
    local.forEach((_, i) => { if (!used.has(i)) list.push([`villager:${name}:${i}`, i]); });
    depthData = depth;
    const next = await Promise.all([
      ...list.map(([id, i]) => { const p = local[i]; return addPerson({ id, art: `${name}-${i}`, box: { x: p.x, y: p.y, w: p.w, h: p.h }, d: p.d, still: !!p.still }); }),
      ...late.slice(0, SPOTS[name].length).map(([t, cast]) => {
        const [x, y, h] = SPOTS[name][spot]; const n = spot; spot += 1;
        let art = cast; let size;
        if (cast?.startsWith('x-')) size = info.extras[cast.slice(2)];
        else if (cast) { const [f, i] = cast.split('-'); size = [info[f][i].w, info[f][i].h]; } else if (n < 3) { art = `x-${EXTRAS[n]}`; size = info.extras[EXTRAS[n]]; } else {
          const other = TRAVEL.filter(([f]) => f !== name)[n - 3]; art = other.join('-'); size = [info[other[0]][other[1]].w, info[other[0]][other[1]].h];
        }
        const w = (size[0] / size[1]) * h;
        return addPerson({ id: t.id, art, box: { x: x - w / 2, y: y - h, w, h }, d: depthAt(x, y), still: false });
      }),
    ]);
    if (place) { world.remove(place); place.geometry.dispose(); }
    actors.forEach((a) => { world.remove(a.mesh); a.mesh.geometry.dispose(); });
    place = relief(map); world.add(place);
    actors = next; actors.forEach((a) => world.add(a.mesh));
    people = Object.fromEntries(actors.map((a) => [a.id, a]));
    addMotes(name);
    current = name; in3d = false;
    // a narrow screen shows a slice of the painting: start where the people are
    const xs = actors.map((a) => a.box.x + a.box.w / 2).sort((a, b) => a - b);
    drag.x = xs.length ? xs[xs.length >> 1] - W / 2 : 0; drag.y = 0;
    if (focus && !people[focus]) focus = null;
  }

  // Small moving things: dust in the light, steam, smoke, sparks, stars
  const AIR = {
    office: [['dust', 46, [930, 300, 330, 380]], ['steam', 5, [690, 590, 6, 6]]],
    bakery: [['spark', 16, [236, 420, 60, 30]], ['steam', 9, [780, 335, 14, 6]], ['sea', 30, [1110, 300, 230, 110]]],
    green: [['pollen', 60, [200, 120, 940, 560]]],
    station: [['smoke', 16, [238, 300, 16, 6]], ['dust', 34, [480, 380, 420, 280]]],
    tower: [['star', 44, [10, 10, 1320, 300]], ['spark', 10, [936, 612, 26, 14]], ['pollen', 24, [380, 330, 600, 380]]],
    cottage: [['smoke', 12, [1022, 62, 14, 6]], ['pollen', 34, [60, 380, 1220, 340]]],
  };
  const KIND = {
    dust: ['#ffeeb8', 5, 0.5], steam: ['#ffffff', 9, 0.35], spark: ['#ffb649', 5, 0.9], sea: ['#ffffff', 5, 0.8],
    pollen: ['#fff3a0', 6, 0.75], smoke: ['#fff6ea', 26, 0.3], star: ['#ffffff', 6, 0.9],
  };
  function addMotes(name) {
    if (motes) { world.remove(motes); motes.geometry.dispose(); motes.material.dispose(); }
    const all = AIR[name].flatMap(([kind, n, area]) => Array.from({ length: n }, () => ({ kind, x: area[0] + Math.random() * area[2], y: area[1] + Math.random() * area[3], t: Math.random(), v: 0.5 + Math.random() })));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all.length * 3), 3));
    g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(all.length * 4), 4));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(all.length), 1));
    motes = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { px: { value: 1 } },
      vertexShader: 'attribute vec4 look; attribute float size; varying vec4 c; uniform float px; void main(){ c = look; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_PointSize = size * px; }',
      fragmentShader: 'varying vec4 c; void main(){ vec2 q = abs(floor(gl_PointCoord * 5.0) - 2.0); if (q.x + q.y > 2.5) discard; gl_FragColor = c; }',
    }));
    motes.frustumCulled = false; motes.renderOrder = 2000; motes.userData.all = all; world.add(motes);
  }
  const colour = new THREE.Color();
  function moveMotes(time) {
    const { all } = motes.userData; const g = motes.geometry.attributes;
    all.forEach((m, i) => {
      const [hex, size, alpha] = KIND[m.kind]; colour.setStyle(hex, THREE.LinearSRGBColorSpace);
      const t = (m.t + time * 0.05 * m.v * (m.kind === 'spark' ? 7 : m.kind === 'steam' ? 5 : m.kind === 'smoke' ? 2.4 : 1)) % 1;
      const rise = { dust: 26, steam: 34, spark: 40, sea: 0, pollen: 50, smoke: 200, star: 0 }[m.kind];
      const drift = m.kind === 'smoke' ? t * 120 : Math.sin(t * 12 + m.t * 9) * (rise ? 7 : 0);
      g.position.setXYZ(i, ...point(m.x + drift, m.y - t * rise, m.kind === 'star' || m.kind === 'sea' ? 0.02 : 0.6));
      const fade = rise ? Math.sin(t * Math.PI) : Math.max(0, Math.sin(time * 1.4 * m.v + m.t * 30));
      g.look.setXYZW(i, colour.r, colour.g, colour.b, alpha * fade);
      g.size.setX(i, size * (m.kind === 'smoke' ? 0.5 + t * 1.6 : 1));
    });
    g.position.needsUpdate = g.look.needsUpdate = g.size.needsUpdate = true;
  }

  // View: the painting always fills the screen; zoom and pan in painting pixels
  let current = null; let focus = null; let pad = { left: 0, right: 0, top: 0, bottom: 0 };
  const view = { x: W / 2, y: H / 2, zoom: 1 }; const look = { x: 0, y: 0, tx: 0, ty: 0 }; const drag = { x: 0, y: 0 };
  let cw = 1; let ch = 1;
  function resize() {
    cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(cw, ch, false); solid.resize();
  }
  const cover = () => Math.max(cw / W, ch / H) * 1.035; // a little spare picture for the camera to move in
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function aim(dt, instant) {
    const k = instant || calm ? 1 : 1 - Math.exp(-dt * 4.5);
    const f = focus && people[focus];
    const goal = f ? { x: f.box.x + f.box.w / 2, y: f.box.y + f.box.h * 0.5, zoom: 1.75 } : { x: W / 2 + drag.x, y: H / 2 + drag.y, zoom: 1 };
    const s = cover() * goal.zoom; const halfW = cw / 2 / s; const halfH = ch / 2 / s;
    if (f) { goal.x += (pad.right - pad.left) / 2 / s; goal.y += (pad.bottom - pad.top) / 2 / s; }
    const edge = 10;
    goal.x = Math.max(halfW + edge, Math.min(W - halfW - edge, goal.x)); goal.y = Math.max(halfH + edge * 0.6, Math.min(H - halfH - edge * 0.6, goal.y));
    if (!f) { drag.x = goal.x - W / 2; drag.y = goal.y - H / 2; }
    for (const key of ['x', 'y', 'zoom']) view[key] += (goal[key] - view[key]) * k;
    look.x += (look.tx - look.x) * Math.min(1, dt * 3); look.y += (look.ty - look.y) * Math.min(1, dt * 3);
    const S = cover() * view.zoom;
    camera.setViewOffset(W * S, H * S, view.x * S - cw / 2, view.y * S - ch / 2, cw, ch);
    const t = shared.time.value;
    const drift = calm ? 0 : 1;
    camera.position.set(look.x * 0.42 + Math.sin(t * 0.23) * 0.1 * drift, look.y * 0.22 + Math.sin(t * 0.17) * 0.05 * drift, 0);
    // turn the lens so the middle distance stays put: only depth moves
    const m = near(0.42) * FAR;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] -= (camera.position.x / m) * camera.projectionMatrix.elements[0];
    camera.projectionMatrix.elements[9] -= (camera.position.y / m) * camera.projectionMatrix.elements[5];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function moveActor(a, time, dt) {
    const u = a.mesh.material.uniforms; const h = 1;
    const busy = { work: 2.6, think: 1.2, rest: 0.9, talk: 5 }[a.mood] || 2;
    const beat = calm ? 0 : Math.sin(time * busy + a.phase);
    u.squash.value = h * (a.still ? 0.012 : 0.016) * beat; u.sway.value = calm ? 0 : 0.012 * Math.sin(time * busy * 0.5 + a.phase);
    if (a.path) {
      a.path.t += (dt * 90) / Math.max(1, a.path.length);
      const t = Math.min(1, a.path.t); const e = t; const { from, to } = a.path;
      a.box.x = from.x + (to.x - from.x) * e; a.box.y = from.y + (to.y - from.y) * e;
      u.squash.value = 0.05 * Math.abs(Math.sin(time * 9));
      if (t >= 1) { const then = a.path.then; a.path = null; then?.(); }
    }
    const lift = a.hop > 0 ? Math.sin(a.hop * Math.PI) * 16 : a.path ? Math.abs(Math.sin(time * 9)) * 5 : 0;
    a.hop = Math.max(0, a.hop - dt * 2.4);
    layout(a);
    a.mesh.position.y += lift * (HALF / (H / 2));
  }

  function walk(id, dx) {
    const a = people[id]; if (!a || a.still || a.path || calm) return false;
    const home = { ...a.box };
    a.path = { from: home, to: { x: home.x + dx, y: home.y + Math.abs(dx) * 0.08 }, t: 0, length: Math.abs(dx), then: () => setTimeout(() => {
      if (!people[id]) return;
      a.path = { from: { ...a.box }, to: home, t: 0, length: Math.abs(dx) };
    }, 900) };
    return true;
  }

  let last = 0;
  function frame(now, instant = false) {
    const dt = instant ? 0.016 : Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (in3d) { solid.frame(dt, instant); return; }
    const time = (shared.time.value += dt);
    shared.glow.value = calm ? 0.5 : 0.5 + 0.3 * Math.sin(time * 5.3) * Math.sin(time * 2.1);
    if (!place) return;
    actors.forEach((a) => moveActor(a, time, dt));
    moveMotes(time);
    aim(dt, instant);
    motes.material.uniforms.px.value = renderer.getPixelRatio() * cover() * view.zoom * 0.8;
    renderer.render(world, camera);
  }

  const v = new THREE.Vector3();
  const toScreen = (a, up) => {
    const s = near(a.d); v.copy(a.mesh.position); v.y += up * a.box.h * (HALF / (H / 2)) * s; v.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    return { x: ((v.x + 1) / 2) * cw, y: ((1 - v.y) / 2) * ch };
  };
  const flat = {
    walk,
    ids: () => actors.map((a) => a.id),
    artOf: (id) => people[id]?.art,
    head: (id) => people[id] && toScreen(people[id], 1.02),
    pick(x, y) {
      let best = null;
      for (const a of actors) {
        const top = toScreen(a, 1); const foot = toScreen(a, 0); const half = ((foot.y - top.y) * a.box.w) / a.box.h / 2;
        if (y > top.y && y < foot.y && Math.abs(x - foot.x) < half * 0.85 && (!best || foot.y > best.y)) best = { id: a.id, y: foot.y };
      }
      return best?.id || null;
    },
    ring(id) { actors.forEach((a) => { a.mesh.material.uniforms.ring.value = a.id === id && !a.still ? 1 : 0; }); },
    focus(id, room) { focus = id; pad = { left: 0, right: 0, top: 0, bottom: 0, ...room }; if (id && people[id]) people[id].hop = 1; },
    hop: (id) => { if (people[id]) people[id].hop = 1; },
    mood: (id, mood) => { if (people[id]) people[id].mood = mood; },
    dim(on) { if (place) place.material.uniforms.bright.value = on ? 0.62 : 1; actors.forEach((a) => { a.mesh.material.uniforms.bright.value = on ? 0.62 : 1; }); },
    light(name) { const [c, n] = LIGHT[name] || LIGHT.day; shared.tint.value.setStyle(c, THREE.LinearSRGBColorSpace); shared.night.value = n; },
    look(x, y) { look.tx = Math.max(-1, Math.min(1, x)); look.ty = Math.max(-1, Math.min(1, y)); },
    drag(dx, dy) { const s = cover(); drag.x -= dx / s; drag.y -= dy / s; },
    info: () => info,
  };
  // The same calls work in every place, real 3D or painted
  const both = { open, frame, resize, get place() { return current; }, get solid() { return in3d; }, info: () => info, light(name) { flat.light(name); solid.light(name); }, turn: solid.turn, zoom: solid.zoom, rest: solid.rest };
  for (const k of ['walk', 'ids', 'artOf', 'head', 'pick', 'ring', 'focus', 'hop', 'mood', 'look', 'drag', 'act', 'visit', 'cheer']) both[k] = (...a) => (in3d ? solid : flat)[k]?.(...a);
  return both;
}
