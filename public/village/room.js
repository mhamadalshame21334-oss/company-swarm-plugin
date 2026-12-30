// Shared paint and light: solid shapes with three soft tones, like the pictures they were drawn from.
import * as THREE from 'three';

export const shared = { tint: { value: new THREE.Color('#fff') }, night: { value: 0 }, glow: { value: 0 } };
export const GRADE = `uniform vec3 tint; uniform float night; uniform float glow;
  vec3 grade(vec3 c) { float warm = smoothstep(0.62, 0.95, c.r) * smoothstep(0.08, 0.42, c.r - c.b);
    return mix(mix(c, c * tint, night), c * (1.0 + 0.16 * glow), warm * mix(0.12, 0.85, night)); }`;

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
