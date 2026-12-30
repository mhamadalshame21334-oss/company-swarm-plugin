// A small box of building parts: walls, roofs, windows, doors and beams, put together in metres and painted with the village surfaces.
import * as THREE from 'three';
import { Clump, lock } from './heads.js';
import { leafy, surface } from './paints.js';
import { Faces, paint } from './room.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ballShape = new THREE.SphereGeometry(1, 14, 10);
const bumpy = (seed, wide = 20, high = 14) => { // a leafy ball: uneven, with bumps along its outline
  const g = new THREE.SphereGeometry(1, wide, high); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); const r = 1 + 0.07 * Math.sin(x * 7 + seed) * Math.sin(y * 8 + seed * 2) + 0.055 * Math.sin(z * 11 + seed * 3 + y * 5); p.setXYZ(i, x * r, y * r, z * r); } g.computeVertexNormals();
  const n = g.attributes.normal; const row = wide + 1; for (let j = 0; j <= high; j++) { const a = j * row; const b = a + wide; const q = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); } return g;
};
const puffs = [1, 2.3, 4.1, 5.7].map((s) => bumpy(s)); const middling = [1, 2.3, 4.1, 5.7].map((s) => bumpy(s, 14, 9)); const small = [1, 2.3, 4.1, 5.7].map((s) => bumpy(s, 9, 6)); const seed = new THREE.SphereGeometry(1, 6, 4); const pebbles = [1, 2.2, 3.9].map((s) => bumpy(s, 10, 7));
const outline = paint('#4a2d20', { shell: 0.012 });

export class Site { // everything that stands still outdoors, collected into a few big meshes
  constructor() { this.group = new THREE.Group(); this.piles = new Map(); this.leaves = new Clump(); this.tufts = new Clump(); this.solid = new Clump(); this.things = []; this.lamps = []; this.at(0, 0, 0); }
  /** Everything added from now on stands here. The front looks to +z before turning. */
  at(x, z, turn = 0, y = 0) { this.m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z); this.turn = turn; return this; }
  p(x, y, z) { return V(x, y, z).applyMatrix4(this.m); }
  pile(name, more) { const key = name + JSON.stringify(more || {}); if (!this.piles.has(key)) this.piles.set(key, [new Faces(), surface(name, more)]); return this.piles.get(key)[0]; }
  face(mat, ...pts) { this.pile(...[mat].flat()).face(...pts.map((p) => this.p(...p))); return this; }
  box(mat, x0, x1, y0, y1, z0, z1, { top = true, bottom = false } = {}) { // sides, and the top when it can be seen
    const f = (...p) => this.face(mat, ...p); f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (top) f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (bottom) f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  beam(mat, a, b, w = 0.16, h = w, out = null) { // out: the direction its width runs, for beams that stand upright
    const F = this.pile(...[mat].flat()); const A = this.p(...a); const B = this.p(...b); const d = B.clone().sub(A).normalize(); if (!out && Math.abs(d.y) < 0.99) { F.beam(A, B, w, h); return this; }
    const side = (out ? this.p(...out).sub(this.p(0, 0, 0)) : this.p(1, 0, 0).sub(this.p(0, 0, 0))).normalize(); const up = side.clone().cross(d); const c = (o, s, t) => o.clone().addScaledVector(side, (s * w) / 2).addScaledVector(up, (t * h) / 2);
    const P = [c(A, -1, -1), c(A, 1, -1), c(A, 1, 1), c(A, -1, 1)]; const Q = [c(B, -1, -1), c(B, 1, -1), c(B, 1, 1), c(B, -1, 1)]; F.face(...P).face(...[...Q].reverse()); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.face(P[j], P[i], Q[i], Q[j]); } return this;
  }
  round(geometry, colour, at, { turn = [0, 0, 0], size = 1, pile = 'solid' } = {}) { const q = new THREE.Euler(turn[0], turn[1] + this.turn, turn[2], 'YXZ'); this[pile].add(geometry, colour, { at: this.p(...at).toArray(), turn: q, size }); return this; }
  blob(colour, at, size, pile = 'leaves', i = Math.floor(Math.abs(at[0] * 7 + at[2] * 3 + at[1] * 5)) % 4) { const big = Array.isArray(size) ? size[0] : size; return this.round(big < 0.09 ? seed : pile === 'solid' ? pebbles[i % 3] : (big < 0.3 ? small : big < 0.7 || this.rough ? middling : puffs)[i], colour, at, { size, turn: [0, i * 1.3, 0], pile }); }
  /** Nobody can walk here: a rectangle (x0, x1, z0, z1) or a round spot. high: how far up it blocks the view. */
  block(x0, x1, z0, z1, high = 0) { this.things.push({ poly: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const p = this.p(x, 0, z); return { x: p.x, z: p.z }; }), high }); return this; }
  post(x, z, r) { const p = this.p(x, 0, z); this.things.push({ x: p.x, z: p.z, r }); return this; }

  // ---------- roofs ----------
  /** Two slopes over a rectangle. along: 'x' or 'z' is the way the ridge runs. y: the eaves, up: how high the ridge is above them. */
  gable(tile, wall, x0, x1, z0, z1, y, up, { along = 'x', over = 0.45, thick = 0.14, trim = 'dark', ends = [1, 1] } = {}) {
    const T = along === 'x' ? (a, h, b) => [a, h, b] : (a, h, b) => [b, h, a]; const flip = along !== 'x'; const [a0, a1, b0, b1] = along === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1]; const mid = (b0 + b1) / 2; const half = (b1 - b0) / 2; const s = up / half; const low = y - over * s; const A0 = a0 - (ends[0] ? over : 0); const A1 = a1 + (ends[1] ? over : 0);
    const f = (mat, ...p) => { const q = p.map((c) => T(...c)); this.face(mat, ...(flip ? q.reverse() : q)); }; const g = (mat, ...p) => { const q = p.map((c) => T(...c)); if (flip) this.face(mat, q[1], q[0], ...q.slice(2).reverse()); else this.face(mat, ...q); }; // the first two corners are the lower edge, so tiles always hang down
    for (const k of [1, -1]) { const b = k > 0 ? b1 + over : b0 - over; const e = k > 0 ? [A0, A1] : [A1, A0]; g(tile, [e[0], low + thick, b], [e[1], low + thick, b], [e[1], y + up + thick, mid], [e[0], y + up + thick, mid]); g(trim, [e[0], low - 0.04, b], [e[1], low - 0.04, b], [e[1], low + thick, b], [e[0], low + thick, b]); f(trim, [e[1], low, b], [e[0], low, b], [e[0], y + up, mid], [e[1], y + up, mid]); }
    for (const [i, a, d] of [[0, a0, -1], [1, a1, 1]]) { if (!ends[i]) continue; g(wall, ...(d > 0 ? [[a, y, b1], [a, y, b0], [a, y + up, mid]] : [[a, y, b0], [a, y, b1], [a, y + up, mid]])); const e = d > 0 ? A1 : A0; for (const b of [b0 - over, b1 + over]) this.beam(trim, T(e, low + 0.03, b), T(e, y + up + 0.03, mid), 0.12, 0.24); }
    this.beam(trim === 'white' ? 'white' : tile, T(A0, y + up + thick + 0.02, mid), T(A1, y + up + thick + 0.02, mid), 0.2, 0.14); return this;
  }
  /** One slope, like the roof over a door. */
  lean(tile, x0, x1, y0, z0, y1, z1, { trim = 'dark', thick = 0.1 } = {}) { this.face(tile, [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]).face(trim, [x1, y1 - thick, z1], [x0, y1 - thick, z1], [x0, y0 - thick, z0], [x1, y0 - thick, z0]).face(trim, [x0, y1 - thick, z1], [x1, y1 - thick, z1], [x1, y1, z1], [x0, y1, z1]).face(trim, [x1, y1 - thick, z1], [x1, y0 - thick, z0], [x1, y0, z0], [x1, y1, z1]).face(trim, [x0, y0 - thick, z0], [x0, y1 - thick, z1], [x0, y1, z1], [x0, y0, z0]); return this; }

  // ---------- things on a wall ----------
  /** Places on a wall: side is front, back, left or right, at is where that wall stands. Gives (along, up, out) => point. */
  on(side, at) { return { front: (u, y, o = 0) => [u, y, at + o], back: (u, y, o = 0) => [-u, y, at - o], right: (u, y, o = 0) => [at + o, y, -u], left: (u, y, o = 0) => [at - o, y, u] }[side]; }
  panel(mat, W, pts, out) { return this.face(mat, ...pts.map(([u, y]) => W(u, y, out))); }
  bar(mat, W, a, b, w = 0.12, out = 0.05) { const o = W(0, 0, 0); return this.beam(mat, W(a[0], a[1], out), W(b[0], b[1], out), 0.1, w, W(0, 0, 1).map((v, i) => v - o[i])); }
  window(W, u, y, w, h, { arch = false, lit = true, view = false, frame = 'plank', cols = 2, rows = 2, flowers = 0, shutters = null } = {}) {
    const glow = [lit ? ['', { colour: '#ffd873' }] : ['', { colour: '#9fcbd6' }]][0]; const x0 = u - w / 2; const x1 = u + w / 2; const r = arch ? w / 2 : 0; const top = []; if (arch) for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; top.push([u + Math.cos(a) * r, y + h - r + Math.sin(a) * r]); } else top.push([x1, y + h], [x0, y + h]);
    if (!view) this.panel(glow, W, [[x0, y], [x1, y], ...top], 0.02); const F = frame; const ring = [[x0, y], ...[...top].reverse(), [x1, y]]; for (let i = 0; i < ring.length - 1; i++) this.bar(F, W, ring[i], ring[i + 1], 0.13, 0.06);
    this.beam(F, W(x0 - 0.1, y - 0.03, 0.1), W(x1 + 0.1, y - 0.03, 0.1), 0.2, 0.1); for (let i = 1; i < cols; i++) { const a = x0 + (w * i) / cols; const up = arch ? y + h - r + Math.sqrt(Math.max(0, r * r - (a - u) ** 2)) : y + h; this.bar(F, W, [a, y], [a, up], 0.06, 0.05); } for (let i = 1; i < rows; i++) this.bar(F, W, [x0, y + (h * i) / rows], [x1, y + (h * i) / rows], 0.06, 0.05);
    if (shutters) for (const s of [-1, 1]) { const a = u + s * (w / 2 + 0.24); this.panel(shutters, W, [[a - 0.17, y], [a + 0.17, y], [a + 0.17, y + h - r * 0.6], [a - 0.17, y + h - r * 0.6]], 0.09); }
    if (flowers) { this.beam('dark', W(x0 - 0.05, y - 0.16, 0.24), W(x1 + 0.05, y - 0.16, 0.24), 0.26, 0.2); for (let i = 0; i < flowers; i++) { const a = x0 + (w * (i + 0.5)) / flowers; this.blob('#6f9a48', W(a, y + 0.0, 0.25), [0.15, 0.12, 0.13]); for (const [d, e] of [[-0.05, 0.08], [0.06, 0.11]]) this.blob(['#f4f0e6', '#e2664f', '#f2b84c', '#d98ac0'][(i * 3 + (d > 0 ? 1 : 0)) % 4], W(a + d, y + e, 0.33), 0.055, 'solid'); } }
    return this;
  }
  /** A wall from u0 to u1 with real holes for windows, so you can look out. holes: [{ u, y, w, h, arch }], from left to right. */
  wall(mat, W, u0, u1, y0, y1, holes = []) {
    let at = u0; const part = (a, b, c, d) => { if (b - a > 0.01 && d - c > 0.01) this.panel(mat, W, [[a, c], [b, c], [b, d], [a, d]], 0); };
    for (const { u, y, w, h, arch } of holes) {
      const x0 = u - w / 2; const x1 = u + w / 2; const top = y + h; part(at, x0, y0, y1); part(x0, x1, y0, y); part(x0, x1, top, y1); at = x1;
      if (arch) { const r = w / 2; const p = (a) => [u + Math.cos(a) * r, top - r + Math.sin(a) * r]; for (let i = 0; i < 5; i++) { const a = (i / 10) * Math.PI; const b = ((i + 1) / 10) * Math.PI; this.panel(mat, W, [[x1, top], p(b), p(a)], 0); this.panel(mat, W, [[x0, top], p(Math.PI - a), p(Math.PI - b)], 0); } }
    }
    part(at, u1, y0, y1); return this;
  }
  door(W, u, w = 1.05, h = 1.95, { y = 0, mat = 'plank', round = true, glass = false } = {}) {
    const x0 = u - w / 2; const x1 = u + w / 2; const top = []; const r = round ? w / 2 : 0; if (round) for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; top.push([u + Math.cos(a) * r, y + h - r * 0.55 + Math.sin(a) * r * 0.55]); } else top.push([x1, y + h], [x0, y + h]);
    this.panel(mat, W, [[x0, y], [x1, y], ...top], 0.03); const ring = [[x0, y], ...[...top].reverse(), [x1, y]]; for (let i = 0; i < ring.length - 1; i++) this.bar('dark', W, ring[i], ring[i + 1], 0.16, 0.06);
    if (glass) this.window(W, u, y + 0.75, w * 0.62, h * 0.48, { cols: 2, rows: 3 }); else { this.window(W, u, y + h * 0.58, w * 0.36, w * 0.42, { arch: true, cols: 2, rows: 2 }); for (const a of [0.34, 1.35]) this.bar('', W, [x0 + 0.05, y + a], [x0 + w * 0.6, y + a], 0.05, 0.04); }
    return this.round(ballShape, '#e0ab45', W(x1 - 0.16, y + 0.92, 0.12), { size: 0.055 });
  }
  /** Timber on a wall: a list of lines [u0, y0, u1, y1]. */
  timber(W, lines, w = 0.17, mat = 'dark') { for (const [a, b, c, d] of lines) this.bar(mat, W, [a, b], [c, d], w, 0.03); return this; }
  lamp(W, u, y) { this.beam('dark', W(u, y + 0.3, 0), W(u, y + 0.3, 0.36), 0.05); const c = W(u, y, 0.34); this.round(new THREE.CylinderGeometry(0.1, 0.075, 0.24, 6), '#ffdf7c', c).round(new THREE.ConeGeometry(0.15, 0.13, 6), '#4b4038', [c[0], c[1] + 0.18, c[2]]).round(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 6), '#4b4038', [c[0], c[1] - 0.13, c[2]]); this.lamps.push(this.p(...c)); return this; }
  /** Ivy that climbs along a list of points. */
  ivy(points, n = 5, size = 0.17) { points.slice(1).forEach((b, j) => { const a = points[j]; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const w = Math.sin((i + j * n) * 2.7) * 0.11; this.blob(i % 3 ? '#6d9447' : '#7fa653', a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? 0 : w)), [size, size * 0.85, size * 0.6]); } }); return this; }
  chimney(x, z, y0, y1, w = 0.75) { this.box('brick', x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2).box('stone', x - w / 2 - 0.08, x + w / 2 + 0.08, y1, y1 + 0.18, z - w / 2 - 0.08, z + w / 2 + 0.08).box('brick', x - 0.17, x + 0.17, y1 + 0.18, y1 + 0.5, z - 0.17, z + 0.17); (this.smoke ||= []).push(this.p(x, y1 + 0.55, z)); return this; }

  // ---------- garden ----------
  pot(x, z, plant = 'bush', y = 0, s = 1) { this.round(new THREE.CylinderGeometry(0.21 * s, 0.15 * s, 0.32 * s, 14), '#c26f48', [x, y + 0.16 * s, z]).round(new THREE.CylinderGeometry(0.235 * s, 0.235 * s, 0.07 * s, 14), '#cf7d54', [x, y + 0.33 * s, z]); if (plant === 'bush') { this.blob('#6f9a48', [x, y + 0.56 * s, z], 0.27 * s); this.blob('#7fae54', [x + 0.1 * s, y + 0.72 * s, z + 0.05], 0.2 * s); } else for (let i = 0; i < 9; i++) { const a = i * 0.7; this.round(lock([[0, 0, 0], [0, 0.35 * s, 0.1 * s], [0, 0.5 * s, 0.26 * s], [0, 0.44 * s, 0.42 * s]], 0.055 * s, 0.25), i % 2 ? '#5f8f46' : '#76a854', [x, y + 0.34 * s, z], { turn: [0, a, 0], pile: 'leaves' }); } if (y < 0.3) this.post(x, z, 0.2 * s); return this; }
  barrel(x, z) { const g = new THREE.LatheGeometry([[0.001, 0], [0.24, 0], [0.31, 0.32], [0.31, 0.42], [0.24, 0.74], [0.001, 0.74]].map(([a, b]) => new THREE.Vector2(a, b)), 16); g.computeVertexNormals(); this.round(g, '#a8733f', [x, 0, z]); for (const y of [0.14, 0.58]) this.round(new THREE.TorusGeometry(0.282, 0.02, 6, 20), '#5b534c', [x, y, z], { turn: [Math.PI / 2, 0, 0] }); return this.post(x, z, 0.3); }
  crate(x, z, s = 0.5, y = 0, mat = 'plank') { this.box(mat, x - s / 2, x + s / 2, y, y + s * 0.8, z - s / 2, z + s / 2); if (y < 0.2) this.post(x, z, s * 0.6); return this; }
  bench(x, z, turn = 0) { const keep = [this.m.clone(), this.turn]; this.m.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z)); this.turn += turn; this.box('plank', -0.85, 0.85, 0.3, 0.37, -0.22, 0.22, { bottom: true }).box('plank', -0.85, 0.85, 0.5, 0.62, -0.28, -0.22, { bottom: true }).box('plank', -0.85, 0.85, 0.7, 0.82, -0.3, -0.24, { bottom: true }); for (const s of [-0.7, 0.7]) this.box('dark', s - 0.05, s + 0.05, 0, 0.3, -0.2, 0.2).box('dark', s - 0.05, s + 0.05, 0.3, 0.86, -0.29, -0.23); this.block(-0.9, 0.9, -0.3, 0.2); const seat = [this.p(-0.4, 0, 0.02), this.p(0.4, 0, 0.02)]; (this.seats ||= []).push(...seat.map((pos) => ({ pos, yaw: this.turn, sit: 0.36 }))); [this.m, this.turn] = keep; return this; }
  tree(x, z, s = 1, kind = 0) {
    const w = this.turn; const y0 = this.high ? this.high(x, z) - 0.05 : 0; const keep = this.m.clone(); if (y0) this.m.multiply(new THREE.Matrix4().makeTranslation(0, y0, 0)); this.post(x, z, 0.32 * s); const bark = '#8a5f3c';
    if (kind === 2) { this.round(lock([[0, -0.2, 0], [0, 0.6, 0], [0, 1.4, 0]], 0.16 * s, 1, 1), bark, [x, 0, z]); for (let i = 0; i < 5; i++) this.round(new THREE.ConeGeometry((1.15 - i * 0.2) * s, 1.25 * s, 14, 2), i % 2 ? '#4f7f50' : '#5a8c55', [x, (1.2 + i * 0.68) * s, z], { turn: [0, i, 0], pile: 'leaves' }); this.turn = w; this.m = keep; return this; }
    this.round(lock([[0, -0.3, 0], [0.05, 0.7, 0], [-0.06, 1.6, 0.05], [0.05, 2.5, 0]].map((p) => p.map((v) => v * s)), 0.27 * s, 1, 1), bark, [x, 0, z]); for (const [a, b] of [[0.9, 1.0], [3.6, 0.9]]) this.round(lock([[0, 1.5, 0], [0, 2.0, 0.4], [0, 2.5, 0.8]].map((p) => p.map((v) => v * s)), 0.13 * s * b, 1, 1), bark, [x, 0, z], { turn: [0, a, 0] });
    const tones = kind === 1 ? ['#7fa44a', '#94b858', '#6a9040'] : kind === 3 ? ['#e2a0ab', '#efb9bd', '#d58c9c'] : ['#6b9a45', '#7dac50', '#5b893d']; const list = [[0, 3.0, 0, 1.15], [0.95, 2.7, 0.2, 0.85], [-0.9, 2.75, -0.15, 0.9], [0.2, 2.6, 0.95, 0.85], [-0.15, 2.65, -0.95, 0.85], [0.35, 3.75, 0.1, 0.85], [-0.45, 3.6, 0.35, 0.75], [0.6, 3.2, -0.6, 0.75], [-0.6, 3.15, 0.75, 0.6]];
    (this.rough ? list.filter((_, i) => i < 2 || i === 3 || i === 5 || i === 6) : list).forEach(([a, y, b, r], i) => this.blob(tones[i % 3], [x + a * s, y * s, z + b * s], [r * s, r * s * 0.86, r * s].map((v) => v * (this.rough ? 1.18 : 1)))); this.m = keep; return this;
  }
  bush(x, z, s = 1, flower = null) { [[0, 0.3, 0, 0.45], [0.38, 0.24, 0.1, 0.34], [-0.36, 0.25, -0.05, 0.36], [0.05, 0.24, 0.3, 0.34]].forEach(([a, y, b, r], i) => this.blob(['#6b9a45', '#7dac50', '#5b893d'][i % 3], [x + a * s, y * s, z + b * s], [r * s, r * s * 0.9, r * s])); if (flower) for (let i = 0; i < 11; i++) { const a = i * 2.4; const r = 0.2 + (i % 4) * 0.11; this.blob(flower, [x + Math.cos(a) * r * s * 1.4, (0.66 - r * 0.55) * s, z + Math.sin(a) * r * s * 1.1 + 0.06], 0.06 * s, 'solid'); } return this.post(x, z, 0.42 * s); }
  tuft(x, z, y = 0, s = 1, flower = null) { for (let i = 0; i < 5; i++) { const a = i * 1.3 + x; this.tufts.add(blade, ['#7da04a', '#9cbe5e', '#6d9042'][i % 3], { at: this.p(x, y, z).toArray(), turn: [0, a, 0], size: [s, s * (0.8 + (i % 3) * 0.2), s] }); } if (flower) for (const [a, b, h] of [[0.06, 0.03, 0.24], [-0.07, -0.02, 0.19], [0, 0.09, 0.15]]) this.tufts.add(pebbles[0], flower, { at: this.p(x + a * s, y + h * s, z + b * s).toArray(), size: 0.034 * s }); return this; }
  fence(pts, h = 0.85, closed = true) { pts.forEach(([x, z], i) => { this.box('plank', x - 0.08, x + 0.08, 0, h, z - 0.08, z + 0.08); const n = pts[i + 1]; if (n) { for (const y of [0.32, 0.66]) this.beam('plank', [x, h * y + 0.05, z], [n[0], h * y + 0.05, n[1]], 0.05, 0.13); const a = this.p(x, 0, z); const b = this.p(n[0], 0, n[1]); const d = b.clone().sub(a).normalize(); const e = V(-d.z, 0, d.x).multiplyScalar(0.08); if (closed) this.things.push({ poly: [a.clone().add(e), b.clone().add(e), b.clone().sub(e), a.clone().sub(e)] }); } }); return this; }

  finish() {
    for (const [faces, mat] of this.piles.values()) this.group.add(faces.mesh(mat));
    this.solid.mesh(outline, this.group); for (const [pile, ink] of [['leaves', 0.018], ['tufts', 0]]) { const g = new THREE.Group(); this[pile].mesh(null, g); const mesh = g.children[0]; if (!mesh) continue; mesh.material = leafy({ wind: pile === 'leaves' ? 0.03 : 0, dab: 6 }); this.group.add(mesh); if (ink) this.group.add(new THREE.Mesh(mesh.geometry, leafy({ shell: ink, wind: 0.03 }))); }
    this.group.traverse((o) => { o.matrixAutoUpdate = false; }); return this.group;
  }
}
const blade = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.02, 0, 0.02, 0.02, 0, 0.02, 0.0, 0.2, 0.1, 0.02, 0, 0.02, -0.02, 0, 0.02, 0.0, 0.2, 0.1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; })();
