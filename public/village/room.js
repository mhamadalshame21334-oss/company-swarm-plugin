// Builds a painted room as real 3D: walls, floor, roof, beams and furniture are solid shapes in a
// true room, painted by throwing the original picture onto them from the spot it was drawn from.
// Sides the painter never showed get matching wood or cloth.
import * as THREE from 'three';

// The painter's eye, worked out from the lines of each picture. Every room brings its own.
// f: lens, cx: middle, horizon: picture row at eye height, height: metres above the floor
export function makeEye({ w = 1344, h = 756, f = 820, cx = 672, horizon = 250, height = 3 } = {}) {
  const kAt = (y, up = 0) => (height - up) / (y - horizon); // depth: how many metres one picture pixel covers there
  const spot = (x, y, k) => new THREE.Vector3((x - cx) * k, height - (y - horizon) * k, -f * k);
  const on = (x, y, up = 0) => spot(x, y, kAt(y, up)); // a picture point lying on a level surface
  // an upright wall over the floor line a-b: how deep it is at x, where a picture point lies on it, and which way it faces
  const wallOf = (a, b) => {
    const p = on(...a); const q = on(...b); const n = new THREE.Vector3(p.z - q.z, 0, q.x - p.x).normalize(); if (n.z < 0) n.negate();
    const k = (x) => p.dot(n) / ((x - cx) * n.x - f * n.z); return { n, k, at: (x, y) => spot(x, y, k(x)) };
  };
  return { w, h, f, cx, horizon, height, kAt, spot, wallOf, on, v: new THREE.Vector4(f, cx, horizon, height), size: new THREE.Vector2(w, h) };
}

export const shared = { tint: { value: new THREE.Color('#fff') }, night: { value: 0 }, glow: { value: 0 } };
export const GRADE = `uniform vec3 tint; uniform float night; uniform float glow;
  vec3 grade(vec3 c) { float warm = smoothstep(0.62, 0.95, c.r) * smoothstep(0.08, 0.42, c.r - c.b);
    return mix(mix(c, c * tint, night), c * (1.0 + 0.16 * glow), warm * mix(0.12, 0.85, night)); }`;

function painted(front, colour, grain, eye, { fold = null, plain = false } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    uniforms: { ...shared, map: { value: front }, base: { value: new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace) }, grain: { value: grain }, lens: { value: eye.v }, sheet: { value: eye.size }, fold: { value: new THREE.Vector2(...(fold || [0, 0])) }, plain: { value: plain ? 1 : 0 } },
    vertexShader: `attribute vec2 size; varying vec3 p; varying vec3 n; varying vec2 q; varying vec2 s;
      void main() { p = position; n = normal; q = uv; s = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 base; uniform float grain; uniform vec4 lens; uniform vec2 sheet; uniform vec2 fold; uniform float plain; varying vec3 p; varying vec3 n; varying vec2 q; varying vec2 s; ${GRADE}
      float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 v) { vec2 i = floor(v); vec2 g = fract(v); g = g * g * (3.0 - 2.0 * g);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y); }
      void main() {
        vec3 eye = vec3(0.0, lens.w, 0.0) - p; float facing = dot(normalize(eye), normalize(n));
        vec2 px = vec2(lens.y + lens.x * p.x / -p.z, lens.z + lens.x * (lens.w - p.y) / -p.z);
        if (fold.y > 0.0) { float wide = fold.y - fold.x; px.x = fold.x + wide - abs(mod(px.x - fold.x, 2.0 * wide) - wide); } // far away things repeat like in a mirror
        vec2 at = px / sheet;
        vec3 seen = texture2D(map, vec2(at.x, 1.0 - at.y)).rgb;
        // the side the painter never saw: wood grain with an ink line along its edges
        float light = 0.80 + 0.16 * n.y + 0.08 * n.z;
        float streak = noise(vec2(q.x * 5.0, q.y * 46.0)) * 0.6 + noise(vec2(q.x * 2.0, q.y * 110.0)) * 0.4;
        vec3 own = base * light * (1.0 - grain * 0.22 * smoothstep(0.45, 0.8, streak));
        vec2 rim = min(q, s - q); float ink = 1.0 - smoothstep(0.008, 0.016, min(rim.x, rim.y));
        own = mix(own, vec3(0.24, 0.15, 0.10), ink * 0.85);
        seen = mix(seen, own, smoothstep(0.0, 30.0, px.y - sheet.y)); // below the picture there is nothing to show
        gl_FragColor = vec4(grade(mix(own, seen, max(plain, smoothstep(0.03, 0.10, facing)))), 1.0);
      }`,
  });
}

// Collects flat faces into one mesh. Corners run anticlockwise seen from the front.
export class Faces {
  constructor() { this.p = []; this.n = []; this.uv = []; this.s = []; }
  face(...c) {
    const n = new THREE.Vector3().subVectors(c[1], c[0]).cross(new THREE.Vector3().subVectors(c[2], c[0])).normalize();
    const u = new THREE.Vector3().subVectors(c[1], c[0]).normalize(); const v = new THREE.Vector3().crossVectors(n, u);
    const flat = c.map((a) => { const d = new THREE.Vector3().subVectors(a, c[0]); return [d.dot(u), d.dot(v)]; });
    const lo = [0, 1].map((i) => Math.min(...flat.map((a) => a[i]))); const hi = [0, 1].map((i) => Math.max(...flat.map((a) => a[i])));
    for (let i = 1; i < c.length - 1; i++) for (const j of [0, i, i + 1]) { this.p.push(...c[j].toArray()); this.n.push(...n.toArray()); this.uv.push(flat[j][0] - lo[0], flat[j][1] - lo[1]); this.s.push(hi[0] - lo[0], hi[1] - lo[1]); }
    return this;
  }
  // a level surface seen from above, whichever way round its corners come
  level(...c) { const turn = c.reduce((n, a, i) => { const b = c[(i + 1) % c.length]; return n + a.x * b.z - b.x * a.z; }, 0); return this.face(...(turn < 0 ? c : c.reverse())); }
  // a block standing on a footprint of floor points
  block(foot, h0, h1) {
    let c = foot.map((a) => new THREE.Vector3(a.x, 0, a.z)); let area = 0;
    c.forEach((a, i) => { const b = c[(i + 1) % c.length]; area += a.x * b.z - b.x * a.z; });
    if (area > 0) c = c.reverse();
    const at = (a, h) => new THREE.Vector3(a.x, h, a.z);
    this.face(...c.map((a) => at(a, h1))); this.face(...[...c].reverse().map((a) => at(a, h0)));
    c.forEach((a, i) => { const b = c[(i + 1) % c.length]; this.face(at(a, h0), at(b, h0), at(b, h1), at(a, h1)); });
    return this;
  }
  // a beam between two points in the air
  beam(a, b, w, h) {
    const d = new THREE.Vector3().subVectors(b, a).normalize(); const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(); const up = new THREE.Vector3().crossVectors(side, d);
    const c = (o, s, t) => o.clone().addScaledVector(side, (s * w) / 2).addScaledVector(up, (t * h) / 2);
    const A = [c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1)]; const B = [c(b, -1, -1), c(b, 1, -1), c(b, 1, 1), c(b, -1, 1)];
    this.face(...A).face(...[...B].reverse());
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face(A[j], A[i], B[i], B[j]); }
    return this;
  }
  mesh(material) {
    const g = new THREE.BufferGeometry(); const set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.uv, 2); set('size', this.s, 2);
    return new THREE.Mesh(g, material);
  }
}

// How far each pixel is from the edge of a cut out thing. Used to puff it up into a round solid.
function depthOf(alpha, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = alpha[i] > 110 ? 1e4 : 0;
  const get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x]) d[y * w + x] = Math.min(d[y * w + x], get(x - 1, y) + 1, get(x, y - 1) + 1, get(x - 1, y - 1) + 1.41, get(x + 1, y - 1) + 1.41);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (d[y * w + x]) d[y * w + x] = Math.min(d[y * w + x], get(x + 1, y) + 1, get(x, y + 1) + 1, get(x + 1, y + 1) + 1.41, get(x - 1, y + 1) + 1.41);
  return d;
}
export function pixels(image, x = 0, y = 0, w = image.width, h = image.height) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data;
}
// Turns a cut out picture into a puffed up solid with a front and a back. Units are picture pixels,
// the origin is the middle of the bottom edge. round: how many pixels thick at most (each side).
export function puff({ image, x = 0, y = 0, w, h, sheet = [image.width, image.height], round = 10, step = 2, snug = false }) {
  const px = pixels(image, x, y, w, h); const alpha = new Uint8ClampedArray(w * h); for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
  const d = depthOf(alpha, w, h); const nx = Math.ceil(w / step); const ny = Math.ceil(h / step);
  const pos = []; const uv = []; const idx = []; const side = []; const norm = [];
  const at = (i, j) => { const X = Math.min(w - 1, i * step); const Y = Math.min(h - 1, j * step); const t = Math.min(1, d[Y * w + X] / round); return round * Math.sqrt(1 - (1 - t) ** 2); };
  const smooth = (i, j) => { let s = 0; let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (i + a >= 0 && j + b >= 0 && i + a <= nx && j + b <= ny) { s += at(i + a, j + b); n += 1; } return at(i, j) ? s / n : 0; };
  const z = new Float32Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) z[j * (nx + 1) + i] = smooth(i, j);
  const Z = (i, j) => z[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  const inside = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && alpha[Y * w + X] > 150; // snug: the rim follows the outline exactly, so the two halves close like a real ball
  for (const s of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      let X = Math.min(w, i * step); let Y = Math.min(h, j * step);
      if (snug && !inside(X, Y)) { let d = 40; let to = null; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (a * a + b * b < d && inside(X + a, Y + b)) { d = a * a + b * b; to = [X + a, Y + b]; } if (to) [X, Y] = to; }
      pos.push(X - w / 2, h - Y, s * Z(i, j)); uv.push((x + X) / sheet[0], 1 - (y + Y) / sheet[1]); side.push(s);
      const n = new THREE.Vector3(-(Z(i + 1, j) - Z(i - 1, j)) / (2 * step), (Z(i, j + 1) - Z(i, j - 1)) / (2 * step), 1).normalize(); norm.push(n.x, n.y, n.z * s);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let some = false; if (snug) some = inside(i * step, j * step) || inside((i + 1) * step, j * step) || inside(i * step, (j + 1) * step) || inside((i + 1) * step, (j + 1) * step);
      else for (let b = 0; b <= step && !some; b++) for (let a = 0; a <= step; a++) { const X = i * step + a; const Y = j * step + b; if (X < w && Y < h && alpha[Y * w + X] > 8) { some = true; break; } }
      if (!some) continue;
      const a = base + j * (nx + 1) + i; const b = a + 1; const c = a + nx + 1; const e = c + 1;
      if (s > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('back', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3)); g.setIndex(idx);
  return g;
}
// where the top of a thing is, sideways from its middle
const middle = (g) => { const p = g.attributes.position; let high = 0; for (const i of g.index.array) high = Math.max(high, p.getY(i)); let x = 0; let n = 0; for (const i of g.index.array) if (p.getY(i) > high * 0.8) { x += p.getX(i); n += 1; } return n ? x / n : 0; };
export function cutout(map, rear = map) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...shared, map: { value: map }, rear: { value: rear }, ring: { value: 0 }, bob: { value: 0 }, sway: { value: 0 }, tall: { value: 100 }, tuck: { value: new THREE.Vector2() } },
    vertexShader: `attribute float back; uniform vec2 tuck; varying vec2 u; varying vec2 inner; varying vec3 eye; varying float aside; varying float b; varying vec3 n; uniform float bob; uniform float sway; uniform float tall;
      void main() { u = uv; b = back; inner = uv - vec2(normal.x * (back > 0.0 ? 1.0 : -1.0), normal.y) * tuck * pow(length(normal.xy), 3.0); n = normalize(mat3(modelMatrix) * normal); vec3 p = position; float t = p.y / tall; p.y *= 1.0 + bob * t; p.x += sway * t * t * tall; vec4 w = modelMatrix * vec4(p, 1.0); eye = cameraPosition - w.xyz; aside = 1.0 - abs(dot(normalize(modelMatrix[2].xyz), normalize(eye))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D rear; uniform vec2 tuck; varying vec2 inner; varying vec3 eye; varying float aside; uniform float ring; varying vec2 u; varying float b; varying vec3 n; ${GRADE}
      void main() { vec4 c = b > 0.0 ? texture2D(map, u) : texture2D(rear, u); float edge = clamp((c.a - 0.5) / max(fwidth(c.a), 0.001) + 0.5, 0.0, 1.0); float turned = tuck.x > 0.0 ? smoothstep(0.03, 0.24, aside) : 0.0; if (tuck.x > 0.0) edge = 1.0; if (edge < 0.02) discard;
        float facing = abs(dot(normalize(n), normalize(eye)));
        if (tuck.x > 0.0) c.rgb = mix(c.rgb, mix((b > 0.0 ? texture2D(map, inner) : texture2D(rear, inner)).rgb, vec3(0.26, 0.16, 0.11), smoothstep(0.26, 0.10, facing) * 0.85), turned); // colour from further in, and an ink line where the shape turns away from you
        c.rgb *= b > 0.0 ? 1.0 : 0.9; c.rgb = mix(c.rgb, vec3(1.0, 0.86, 0.36), ring * smoothstep(0.34, 0.1, facing)); gl_FragColor = vec4(grade(c.rgb), edge); }`,
  });
}

// Soft paint for round bodies: three tones of one colour, like the picture. shell: draws an ink line around a shape instead.
export function paint(colour, { map = null, shell = 0, tones = false } = {}) {
  return new THREE.ShaderMaterial({
    side: shell ? THREE.BackSide : THREE.FrontSide, uniforms: { ...shared, base: { value: new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace) }, map: { value: map }, shell: { value: shell } }, defines: { ...(map && { CLOTH: 1 }), ...(shell && { INK: 1 }), ...(tones && { TONES: 1 }) },
    vertexShader: `attribute vec3 tone; varying vec3 t; varying vec3 n; varying vec2 u; varying vec3 p; uniform float shell;
      void main() { t = tone; u = uv; p = position; mat3 m = mat3(modelMatrix); n = normalize(m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])))); vec4 w = modelMatrix * vec4(position, 1.0); w.xyz += n * shell; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 base; uniform sampler2D map; varying vec3 t; varying vec3 n; varying vec2 u; varying vec3 p; ${GRADE}
      void main() { vec3 c = base;
        #ifdef TONES
        c *= t;
        #endif
        #ifdef CLOTH
        c *= texture2D(map, u).rgb;
        #endif
        #ifndef INK
        float l = dot(normalize(n), normalize(vec3(-0.45, 0.75, 0.6))); c *= mix(vec3(0.64, 0.58, 0.62), vec3(1.0), smoothstep(-0.35, 0.25, l)); c += 0.07 * smoothstep(0.55, 0.95, l);
        #endif
        gl_FragColor = vec4(grade(c), 1.0); }`,
  });
}

const LIGHT = { day: ['#ffffff', 0], golden: ['#ffc48f', 0.75], night: ['#5d6cae', 0.92] };
export function setLight(name) { const [c, n] = LIGHT[name] || LIGHT.day; shared.tint.value.setStyle(c, THREE.LinearSRGBColorSpace); shared.night.value = n; }
export const lamps = shared.glow;

const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function texture(src) { const i = await image(src); const t = new THREE.Texture(i); t.anisotropy = 8; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.needsUpdate = true; return t; }

export async function buildRoom(name, base = './room/') {
  const [spec, front, shell, solid, things, sheet] = await Promise.all([import(`./room-${name}.js`), texture(`${base}${name}-front.webp`), texture(`${base}${name}-shell.webp`), texture(`${base}${name}-solid.webp`), texture(`${base}${name}-things.webp`), fetch(`${base}${name}.json`).then((r) => r.json())]);
  const back = spec.BACK ? await texture(`${base}${name}-back.webp`) : null; // what lies behind the building
  const group = new THREE.Group();
  const solids = new Map(); const stand = []; // what stands in the way on the floor
  // pick(picture, colour): a pile of faces painted from one picture. shell is the empty room, solid the
  // furniture with nothing in front of it, front the whole picture.
  const eye = makeEye(spec.EYE); const { spot, on, kAt } = eye;
  const pick = (which, colour, grain = 1, more = {}) => { const key = which + colour + grain + JSON.stringify(more); if (!solids.has(key)) { const faces = new Faces(); const block = faces.block; faces.block = (foot, h0, h1) => { if (h0 < 0.7) stand.push({ poly: foot.map((a) => ({ x: a.x, z: a.z })) }); return block.call(faces, foot, h0, h1); }; solids.set(key, { faces, which, colour, grain, more }); } return solids.get(key).faces; };
  const skin = cutout(things);
  // thing(name, k): stands a cut out thing at depth k. cross: a second one turned sideways, for plants
  const thing = (id, k, { round = 8, cross = 0 } = {}) => {
    const [x, y, w, h, sx, sy] = sheet.things[id];
    const g = puff({ image: things.image, x: sx, y: sy, w, h, round, step: 2 });
    const foot = spot(x + w / 2, y + h, k); if (foot.y < 0.2) stand.push({ x: foot.x, z: foot.z, r: Math.min(0.32, (w * k) / 3), id });
    // things grow along the painter's line of sight, so from the front they match the picture exactly
    const m = new THREE.Mesh(g, skin); m.position.copy(foot); m.scale.set(k, k, k); group.add(m);
    if (cross) { const t = new THREE.Mesh(g, skin); const off = (middle(g) || 0) * k; t.position.copy(foot).add(new THREE.Vector3(off, 0, off * cross)); // both halves share the same stem
      t.scale.set(k * cross, k * 0.98, k); t.rotation.y = Math.PI / 2; group.add(t); }
    return m;
  };
  // little helpers every room needs
  const V = (x, y, z) => new THREE.Vector3(x, y, z); const pull = (p, n, d) => p.clone().addScaledVector(n, d);
  const kit = {
    down: (p, h) => V(p.x, h, p.z),
    /** Table tops and boxes: corners as picture points, tops lie at height h. */
    slab: (F, h, pts, t = 0.05) => F.block(pts.map(([x, y]) => on(x, y, h)), h - t, h),
    box: (F, h, pts, h0 = 0) => F.block(pts.map(([x, y]) => on(x, y)), h0, h),
    /** Beams and posts lying on a wall, and shelves sticking out of it. */
    tie: (F, w, a, b, tall, deep = 0.13) => { const m = w.n.clone().multiplyScalar(deep / 2 - 0.01); F.beam(w.at(...a).add(m), w.at(...b).add(m), deep, tall); },
    post: (F, w, x0, x1, y0, y1, deep = 0.13) => { const a = w.at(x0, y1); const b = w.at(x1, y1); F.block([a, b, pull(b, w.n, deep), pull(a, w.n, deep)], a.y, w.at(x0, y0).y); },
    shelf: (F, w, x0, y0, x1, y1, d = 0.16) => { const a = w.at(x0, y0); const b = w.at(x1, y1); F.block([a, b, pull(b, w.n, d), pull(a, w.n, d)], Math.min(a.y, b.y) - 0.03, Math.max(a.y, b.y)); },
    /** A piece of wall with a thickness: corners top left, top right, bottom right, bottom left. */
    over: (F, w, q, deep) => { const f = [q[3], q[2], q[1], q[0]].map((p) => w.at(...p)); const r = f.map((p) => pull(p, w.n, -deep)); F.face(...f).face(r[1], r[0], r[3], r[2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.face(f[j], f[i], r[i], r[j]); } },
    /** A flat surface through three points in the air: gives the point where a picture point lies on it. */
    flat: (a, b, c) => { const m = b.clone().sub(a).cross(c.clone().sub(a)); const o = V(0, eye.height, 0); return (x, y) => { const ray = spot(x, y, 1).sub(o); return o.clone().addScaledVector(ray, a.clone().sub(o).dot(m) / ray.dot(m)); }; },
    /** A big picture far behind the building. */
    far: (which, z, more = {}, h0 = -14, h1 = 18, wide = 34, colour = '#9fb6a0') => pick(which, colour, 0, { plain: true, ...more }).face(V(-wide, h0, z), V(wide, h0, z), V(wide, h1, z), V(-wide, h1, z)),
    chain: (F, pts, w, h) => pts.slice(1).forEach((p, i) => F.beam(pts[i], p, w, h)),
    put: (id, y, h, o) => thing(id, kAt(y, h), o), stood: (id, y, o) => thing(id, kAt(y), o), hung: (id, w, x, o = {}, q = 0.985) => thing(id, w.k(x) * q, o),
  };
  spec.plan({ ...kit, group, pick, thing, on, spot, kAt, wallOf: eye.wallOf, V: (x, y, z) => new THREE.Vector3(x, y, z) });
  for (const { faces, which, colour, grain, more } of solids.values()) group.add(faces.mesh(painted({ shell, front, solid, back }[which], colour, grain, eye, more)));
  group.userData = { eye, people: Array.from({ length: sheet.people?.length ?? sheet.people }), stand, life: spec.LIFE };
  return group;
}
