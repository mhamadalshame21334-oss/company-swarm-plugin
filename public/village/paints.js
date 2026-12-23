// The painted surfaces of the outdoor village: tiles, planks, bricks, stones and grass, drawn by hand rules so they repeat without a seam.
import * as THREE from 'three';
import { GRADE, shared } from './room.js';

const TAU = Math.PI * 2;
export const dice = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const shift = (c, by) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * (1 + by))))).join(',')})`;
function sheet(S, draw) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; draw(g, S); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const wrap = (S, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) f(x + a, y + b); };

function stones(S, n, tones, gap, { flat = 1, seed = 5, rows = 0 } = {}) { // every point belongs to its nearest stone
  return sheet(S, (g) => {
    const rnd = dice(seed); const pts = []; const m = Math.round(Math.sqrt(n * flat)); const k = rows || Math.round(n / m);
    for (let j = 0; j < m; j++) for (let i = 0; i < k; i++) pts.push([((i + 0.5 + (j % 2) * 0.5 + (rnd() - 0.5) * 0.62) * S) / k, ((j + 0.5 + (rnd() - 0.5) * 0.5) * S) / m, rgb(tones[Math.floor(rnd() * tones.length)]), rnd()]);
    const im = g.createImageData(S, S); const G = rgb(gap); const near = (d) => { const a = Math.abs(d); return Math.min(a, S - a); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let a = 1e9; let b = 1e9; let q = null; for (const p of pts) { const d = Math.hypot(near(x - p[0]), near(y - p[1]) * flat); if (d < a) { b = a; a = d; q = p; } else if (d < b) b = d; }
      const edge = b - a; const w = S / 70; const o = (y * S + x) * 4; let dy = y - q[1]; if (dy > S / 2) dy -= S; if (dy < -S / 2) dy += S; const speck = ((x * 73 + y * 179) % 17) / 17 - 0.5;
      const light = edge < w ? 0 : edge < w * 2.6 ? (dy < 0 ? 0.12 : -0.13) : speck * 0.035 + (q[3] - 0.5) * 0.06; for (let i = 0; i < 3; i++) im.data[o + i] = edge < w ? G[i] : Math.max(0, Math.min(255, q[2][i] * (1 + light))); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}

const make = {
  roof: () => tiles(['#c9593a', '#d2683f', '#bb4f35', '#d97a4c', '#c4603e'], '#6e2c22', 0.05), slate: () => tiles(['#5d7a8c', '#66869a', '#547082', '#7191a2'], '#2e4250', 0), moss: () => tiles(['#7d8f55', '#8c9d5f', '#6f8149', '#9aa86b'], '#3c4a28', 0),
  plaster: () => sheet(512, (g, S) => { const r = dice(9); g.fillStyle = '#f3e4c1'; g.fillRect(0, 0, S, S); for (let i = 0; i < 90; i++) wrap(S, r() * S, r() * S, 60, (() => { const a = 14 + r() * 42; const b = 8 + r() * 26; const t = r(); return (x, y) => { g.globalAlpha = 0.2; g.fillStyle = t < 0.5 ? '#fbf1d8' : '#dfc79a'; g.beginPath(); g.ellipse(x, y, a, b, t * 3, 0, TAU); g.fill(); }; })()); g.globalAlpha = 0.55; g.strokeStyle = '#c4a372'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { let x = 60 + r() * (S - 120); let y = 60 + r() * (S - 140); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 26; y += 12 + r() * 10; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }),
  brick: () => sheet(512, (g, S) => { const r = dice(3); g.fillStyle = '#dcb893'; g.fillRect(0, 0, S, S); const h = S / 12; for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { const t = ['#b8603f', '#c46d49', '#ad5538', '#cd7d57', '#a84f3a'][Math.floor(r() * 5)]; for (const o of [0, -S]) { const x = (i + (j % 2) / 2) * (S / 6) + o; g.fillStyle = t; g.beginPath(); g.roundRect(x + 3, j * h + 3, S / 6 - 6, h - 6, 5); g.fill(); g.strokeStyle = '#7a3a2a'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(255,220,180,.4)'; g.beginPath(); g.moveTo(x + 10, j * h + 8); g.lineTo(x + S / 6 - 16, j * h + 8); g.stroke(); } } }),
  plank: () => boards(['#a8733f', '#b37d47', '#9c6938', '#ba8750'], '#5a3820'), dark: () => boards(['#7d5230', '#875a36', '#73492a', '#8f6340'], '#40260f'), white: () => boards(['#efe7d2', '#f5eedd', '#e6dcc3', '#f1ead6'], '#a8977a'), green: () => boards(['#5f8a62', '#68946b', '#567f59', '#709c72'], '#2f4a33'),
  stone: () => stones(512, 60, ['#b9b4a6', '#c5c0b1', '#a8a497', '#cfc9b8', '#9d9a90'], '#6f6a5d', { flat: 1.5, seed: 11 }), cobble: () => stones(512, 46, ['#d3c39c', '#dccda8', '#c4b48e', '#cbbd9b', '#b9ab8a', '#e2d5b2'], '#93845f', { flat: 1.15, seed: 23 }),
  grass: () => sheet(512, (g, S) => { const r = dice(17); g.fillStyle = '#93b356'; g.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { const a = 26 + r() * 50; const t = r(); wrap(S, r() * S, r() * S, 80, (x, y) => { g.globalAlpha = 0.2; g.fillStyle = t < 0.5 ? '#a9c566' : '#7a9d46'; g.beginPath(); g.ellipse(x, y, a, a * 0.6, t * 6, 0, TAU); g.fill(); }); } g.globalAlpha = 1; for (let i = 0; i < 1500; i++) { const l = 7 + r() * 9; const d = (r() - 0.5) * 7; const c = ['#7f9f47', '#a6c363', '#89aa4e', '#b4cd70', '#6f9340'][Math.floor(r() * 5)]; wrap(S, r() * S, r() * S, 18, (x, y) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - l); g.stroke(); }); } }),
  dirt: () => sheet(256, (g, S) => { const r = dice(31); g.fillStyle = '#d6b98a'; g.fillRect(0, 0, S, S); for (let i = 0; i < 260; i++) { const a = 1 + r() * 5; const t = r(); wrap(S, r() * S, r() * S, 8, (x, y) => { g.fillStyle = t < 0.4 ? '#c4a475' : t < 0.8 ? '#e2c99d' : '#b0905f'; g.beginPath(); g.ellipse(x, y, a, a * 0.7, 0, 0, TAU); g.fill(); }); } }),
  stripe: () => sheet(128, (g, S) => { g.fillStyle = '#f7efdf'; g.fillRect(0, 0, S, S); g.fillStyle = '#c9523e'; g.fillRect(0, 0, S / 2, S); }), straw: () => boards(['#d8b45e', '#e2c06c', '#cda752', '#ecce80'], '#94712f'),
};
function tiles(tones, line, moss) { return sheet(512, (g, S) => { const r = dice(41); const R = 8; const C = 8; const h = S / R; const w = S / C; g.fillStyle = line; g.fillRect(0, 0, S, S); for (let j = -1; j <= R; j++) for (let i = -1; i <= C; i++) { const q = dice(1 + ((j + R) % R) * 97 + ((i + C) % C) * 31); q(); const c = rgb(q() < moss ? '#8d9a52' : tones[Math.floor(q() * tones.length)]); const x = (i + (((j % 2) + 2) % 2) / 2) * w; const y = j * h - 8 + q() * 5; g.fillStyle = shift(c, (q() - 0.5) * 0.12); g.beginPath(); g.roundRect(x + 2, y, w - 4, h + 6, [2, 2, 14, 14]); g.fill(); g.strokeStyle = line; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,215,170,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 12, y + 16); g.lineTo(x + 12, y + h - 14); g.stroke(); g.strokeStyle = 'rgba(60,15,10,.18)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + w - 9, y + 12); g.lineTo(x + w - 9, y + h - 10); g.stroke(); } r(); }); }
function boards(tones, line) { return sheet(512, (g, S) => { const r = dice(7); const n = 8; const w = S / n; for (let i = 0; i < n; i++) { g.fillStyle = tones[i % tones.length]; g.fillRect(i * w, 0, w, S); for (let k = 0; k < 7; k++) { const x = i * w + 6 + r() * (w - 12); const y = r() * S; const l = 60 + r() * 160; for (const o of [0, -S]) { g.strokeStyle = k % 3 ? 'rgba(60,30,10,.2)' : 'rgba(255,230,180,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + 5, y + l / 2 + o, x, y + l + o); g.stroke(); } } g.fillStyle = line; g.fillRect(i * w - 1.5, 0, 3, S); } }); }

const maps = new Map(); export const map = (name) => { if (!maps.has(name)) maps.set(name, make[name]()); return maps.get(name); };
const METRES = { roof: 1.7, slate: 1.7, moss: 1.7, plaster: 3, brick: 1.5, plank: 1.5, dark: 1.5, white: 1.5, green: 1.2, stone: 1.9, cobble: 3.4, straw: 1.2, stripe: 0.7 };

/** air: colour of the far distance, shared by the whole outdoors */
export const air = { value: new THREE.Color().setStyle('#bfe0ee', THREE.LinearSRGBColorSpace) };
const FAR = 'uniform vec3 air; vec3 far(vec3 c, float d) { return mix(c, air, 0.62 * smoothstep(34.0, 130.0, d)); }';
const SUN = 'float sun(vec3 n) { return dot(normalize(n), normalize(vec3(-0.45, 0.75, 0.6))); } vec3 lit(vec3 c, vec3 n) { float l = sun(n); c *= mix(vec3(0.66, 0.60, 0.66), vec3(1.0), smoothstep(-0.35, 0.28, l)); return c + 0.05 * smoothstep(0.55, 0.95, l); }';
const surfaces = new Map();
/** The surface of walls, roofs and beams: a pattern in real metres with an ink line along every edge. */
export function surface(name, { colour = '#ffffff', ink = 1, see = 1 } = {}) {
  const key = `${name}${colour}${ink}${see}`; if (surfaces.has(key)) return surfaces.get(key); const m = METRES[name];
  const mat = new THREE.ShaderMaterial({ transparent: see < 1, depthWrite: see === 1, side: see < 1 ? THREE.DoubleSide : THREE.FrontSide, uniforms: { ...shared, air, map: { value: m ? map(name) : null }, base: { value: new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace) }, metres: { value: m || 1 }, ink: { value: ink }, see: { value: see } }, defines: { ...(m && { MAP: 1 }), ...(colour === '#ffd873' && { LAMP: 1 }) }, // yellow glass is lit from the inside
    vertexShader: 'attribute vec2 size; varying vec2 q; varying vec2 s; varying vec3 n; varying float d; varying float h; void main() { q = uv; s = size; n = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); h = w.y; vec4 v = viewMatrix * w; d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 base; uniform float metres; uniform float ink; uniform float see; varying vec2 q; varying vec2 s; varying vec3 n; varying float d; varying float h; ${GRADE} ${FAR} ${SUN}
      void main() { vec3 c = base;
        #ifdef MAP
        c *= texture2D(map, q / metres).rgb;
        #endif
        #ifndef LAMP
        c = lit(c, n) * (0.86 + 0.14 * smoothstep(0.0, 0.9, h));
        #endif
        vec2 rim = min(q, s - q); float w = 0.012 + d * 0.0006; float k = ink * (1.0 - smoothstep(w * 0.7, w * 1.3, min(rim.x, rim.y))); c = mix(c, vec3(0.25, 0.15, 0.10), k * 0.9); gl_FragColor = vec4(grade(far(c, d)), max(see, k)); }` });
  surfaces.set(key, mat); return mat;
}

/** Leaves, bushes and hills: round shapes with dabs of light and dark paint. dab: how big the dabs are. shell: only the ink line around them. */
export function leafy({ shell = 0, dab = 7, wind = 0 } = {}) {
  return new THREE.ShaderMaterial({ side: shell ? THREE.BackSide : THREE.FrontSide, uniforms: { ...shared, air, dab: { value: dab }, shell: { value: shell }, clock: wind ? breeze : { value: 0 }, wind: { value: wind } }, defines: shell ? { INK: 1 } : {},
    vertexShader: 'attribute vec3 tone; varying vec3 t; varying vec3 n; varying vec3 p; varying float d; uniform float shell; uniform float clock; uniform float wind; void main() { t = tone; n = normal; p = position; vec4 w = vec4(position, 1.0); w.x += wind * sin(clock * 1.3 + position.x * 0.7 + position.z) * smoothstep(1.0, 5.0, position.y); vec4 v0 = viewMatrix * w; d = -v0.z; w.xyz += normal * shell * (0.6 + d * 0.045); vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float dab; varying vec3 t; varying vec3 n; varying vec3 p; varying float d; ${GRADE} ${FAR} ${SUN}
      float hash(vec3 v) { return fract(sin(dot(v, vec3(12.98, 78.23, 37.7))) * 43758.5453); }
      float noise(vec3 v) { vec3 i = floor(v); vec3 g = fract(v); g = g * g * (3.0 - 2.0 * g); float a = mix(mix(hash(i), hash(i + vec3(1, 0, 0)), g.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), g.x), g.y); float b = mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), g.x), mix(hash(i + vec3(0, 1, 1)), hash(i + 1.0), g.x), g.y); return mix(a, b, g.z); }
      void main() { if (d < 2.6 && hash(vec3(floor(gl_FragCoord.xy), 1.0)) > smoothstep(0.9, 2.6, d)) discard; // leaves right in front of your eyes fade away
        #ifdef INK
        vec3 c = t * 0.33;
        #else
        float k = noise(p * dab) * 0.65 + noise(p * dab * 2.7) * 0.35; float l = sun(n) + (k - 0.5) * 1.1; vec3 c = t * (l > 0.62 ? 1.16 : l > 0.2 ? 1.0 : l > -0.25 ? 0.84 : 0.7); c.b *= l > 0.62 ? 0.86 : 1.0;
        #endif
        gl_FragColor = vec4(grade(far(c, d)), 1.0); }` });
}
export const breeze = { value: 0 };

/** The ground: grass with stone paths. plan: a picture from above. red: stone path, green: shade, blue: earth */
export function ground(plan, wide) {
  return new THREE.ShaderMaterial({ uniforms: { ...shared, air, plan: { value: plan }, wide: { value: wide }, grass: { value: map('grass') }, cobble: { value: map('cobble') }, dirt: { value: map('dirt') } },
    vertexShader: 'varying vec3 p; varying vec3 n; varying float d; void main() { p = position; n = normal; vec4 v = viewMatrix * vec4(position, 1.0); d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform sampler2D plan; uniform float wide; uniform sampler2D grass; uniform sampler2D cobble; uniform sampler2D dirt; varying vec3 p; varying vec3 n; varying float d; ${GRADE} ${FAR} ${SUN}
      void main() { vec4 g = texture2D(grass, p.xz / 3.1); vec4 g2 = texture2D(grass, p.zx / 13.7); vec2 at = p.xz / wide + 0.5; vec3 m = texture2D(plan, vec2(at.x, 1.0 - at.y)).rgb; vec3 st = texture2D(cobble, p.xz / 3.4).rgb; vec3 e = texture2D(dirt, p.xz / 2.3).rgb;
        float rough = (g.g - 0.65) * 0.9 + (st.r - 0.75) * 0.5; vec3 c = g.rgb * (0.72 + 0.44 * g2.g); c = mix(c, e, smoothstep(0.42, 0.58, m.b + rough)); float path = smoothstep(0.44, 0.52, m.r + rough); float rim = smoothstep(0.34, 0.44, m.r + rough) * (1.0 - path); c = mix(c, c * 0.72, rim); c = mix(c, st, path);
        c = lit(c, n); c *= mix(vec3(1.0), vec3(0.60, 0.58, 0.70), m.g); gl_FragColor = vec4(grade(far(c, d)), 1.0); }` });
}
export function water() {
  return new THREE.ShaderMaterial({ uniforms: { ...shared, air, clock: breeze }, vertexShader: 'varying vec3 p; varying float d; void main() { p = position; vec4 v = viewMatrix * vec4(position, 1.0); d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float clock; varying vec3 p; varying float d; ${GRADE} ${FAR} float hash(vec2 v) { return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5453); } float noise(vec2 v) { vec2 i = floor(v); vec2 g = fract(v); g = g * g * (3.0 - 2.0 * g); return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y); }
      void main() { vec2 q = p.xz * vec2(0.55, 1.1); float a = noise(q + vec2(clock * 0.25, 0.0)); float b = noise(q * 2.3 - vec2(clock * 0.3, clock * 0.1)); float k = a * 0.6 + b * 0.4; vec3 c = mix(vec3(0.24, 0.55, 0.68), vec3(0.36, 0.68, 0.76), k); c = mix(c, vec3(0.93, 0.98, 0.96), smoothstep(0.715, 0.735, k)); gl_FragColor = vec4(grade(far(c, d)), 1.0); }` });
}

/** The sky all around: blue air, drawn clouds, blue mountains far away, and stars at night. */
export function sky() {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...shared, clock: breeze }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }',
    fragmentShader: `uniform float clock; varying vec3 p; ${GRADE} float hash(vec2 v) { return fract(sin(dot(v, vec2(12.98, 78.23))) * 43758.5453); } float noise(vec2 v) { vec2 i = floor(v); vec2 g = fract(v); g = g * g * (3.0 - 2.0 * g); return mix(mix(hash(i), hash(i + vec2(1, 0)), g.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), g.x), g.y); }
      float fbm(vec2 v) { return noise(v) * 0.5 + noise(v * 2.1 + 3.0) * 0.27 + noise(v * 4.3 + 7.0) * 0.15 + noise(v * 9.1) * 0.08; }
      float ridge(float a, float k) { return 0.5 + 0.5 * sin(a * 3.0 + k) * sin(a * 5.0 + k * 2.0) + 0.22 * sin(a * 11.0 + k * 3.0) + 0.08 * sin(a * 29.0 + k); }
      void main() { vec3 d = normalize(p); float a = atan(d.x, d.z); vec3 c = mix(vec3(0.80, 0.92, 0.94), vec3(0.33, 0.65, 0.87), smoothstep(-0.02, 0.62, d.y)); c = mix(c, vec3(0.62, 0.83, 0.92), 0.35 * smoothstep(0.3, 0.0, d.y));
        vec2 q = d.xz / (max(d.y, 0.0) + 0.32) * 1.7 + vec2(clock * 0.006, 0.0); float k = fbm(q); float under = fbm(q + vec2(0.05, -0.10)); float body = smoothstep(0.535, 0.56, k) * smoothstep(0.03, 0.16, d.y); vec3 white = mix(vec3(0.83, 0.89, 0.94), vec3(1.0, 0.99, 0.95), smoothstep(-0.05, 0.035, k - under + 0.01)); white = mix(white, vec3(1.0), smoothstep(0.62, 0.7, k) * 0.6); c = mix(c, white, body * 0.96);
        float m1 = 0.05 + 0.075 * ridge(a, 1.3); c = mix(c, mix(vec3(0.60, 0.77, 0.85), vec3(0.74, 0.87, 0.90), smoothstep(0.1, 0.0, d.y)), smoothstep(0.003, -0.003, d.y - m1)); float m2 = 0.03 + 0.045 * ridge(a * 1.0, 4.1); c = mix(c, mix(vec3(0.47, 0.67, 0.68), vec3(0.62, 0.79, 0.76), smoothstep(0.06, 0.0, d.y)), smoothstep(0.003, -0.003, d.y - m2));
        c = grade(c * mix(1.0, 0.62, smoothstep(0.8, 0.92, night))); vec2 s = vec2(a * 60.0, d.y * 90.0); float star = step(0.985, hash(floor(s))) * smoothstep(0.42, 0.1, length(fract(s) - 0.5)); c += star * (1.0 - body) * smoothstep(0.8, 0.92, night) * smoothstep(0.12, 0.25, d.y) * (0.6 + 0.4 * sin(clock * 2.0 + hash(floor(s) + 2.0) * 40.0)); gl_FragColor = vec4(c, 1.0); }` });
}
/** Little round things that move by themselves. kind 0: smoke, 1: water drops, 2: the light around a lamp. */
export function motes(list) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((m) => m.at.toArray()), 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(list.flatMap((m) => [m.kind, m.t, m.a || 0]), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, clock: breeze, px: { value: 800 } },
    vertexShader: `attribute vec3 kind; uniform float clock; uniform float px; uniform float night; varying vec4 c; void main() { vec3 p = position; float size; float t = fract(kind.y + clock * (kind.x < 0.5 ? 0.09 : 0.85));
      if (kind.x < 0.5) { p += vec3(t * 1.3 + sin(t * 7.0 + kind.y * 9.0) * 0.12, t * 3.0, 0.0); size = 0.35 + t * 1.0; c = vec4(1.0, 0.97, 0.92, 0.5 * sin(t * 3.14)); } else if (kind.x < 1.5) { p += vec3(cos(kind.z) * t * 0.75, 1.5 * t * (1.0 - t) * 1.6 - t * 0.35, sin(kind.z) * t * 0.75); size = 0.1; c = vec4(0.86, 0.96, 1.0, 0.85); } else { size = 2.4; c = vec4(1.0, 0.78, 0.38, 0.55 * smoothstep(0.55, 0.95, night)); }
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(size * px / -v.z, 0.0, 420.0); if (c.a < 0.01) gl_Position.z = 9.0 * gl_Position.w; c.a *= kind.x < 1.5 ? 1.0 : smoothstep(0.6, 3.0, -v.z); }`,
    fragmentShader: 'varying vec4 c; uniform vec3 tint; uniform float night; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c.b < 0.5 ? c.rgb : c.rgb * mix(vec3(1.0), tint, night), c.a * (c.b < 0.5 ? pow(max(0.0, 1.0 - d), 2.0) : 1.0 - smoothstep(0.55, 1.0, d))); }' }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}
