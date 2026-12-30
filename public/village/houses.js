// The buildings on the square from the outside. Each one looks to +z, with its door near the middle, and is about 10 metres wide.
import * as THREE from 'three';

const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n); const PI = Math.PI;

/** A free plot: a fence, a sign and a pile of wood. */
export function plot(s) {
  s.fence([[-1.4, 3], [-4.4, 3], [-4.4, -3], [4.4, -3], [4.4, 3], [1.4, 3]]); s.box('plank', -0.95, 0.95, 0.7, 1.5, 3.02, 3.1, { bottom: true }).box('dark', -0.75, -0.63, 0, 1.6, 2.94, 3.04).box('dark', 0.63, 0.75, 0, 1.6, 2.94, 3.04); for (const [a, b, c, d] of [[-0.16, 1.1, 0.16, 1.1], [0, 0.94, 0, 1.26]]) s.bar(['', { colour: '#f3e4c1', ink: 0 }], s.on('front', 3.1), [a, b], [c, d], 0.09, 0.02); s.block(-0.95, 0.95, 2.9, 3.15);
  for (const [x, y] of [[-0.45, 0.17], [0, 0.17], [0.45, 0.17], [-0.22, 0.5], [0.22, 0.5]]) s.round(cyl(0.18, 0.18, 2.2, 14), '#a8733f', [-2.4 + x, y, -0.6], { turn: [PI / 2, 0, 0] }); s.block(-3.1, -1.7, -1.8, 0.6); s.crate(2.4, -0.8, 0.8).crate(2.3, -0.9, 0.55, 0.64).crate(3.2, 0.1, 0.6); s.box('stone', 1.4, 2.2, 0, 0.35, 0.9, 1.4); s.tree(3.3, -2.1, 0.8, 1);
}
const ROOFS = ['roof', 'slate', 'moss']; const WALLS = ['plaster', 'brick', 'white'];
/** A whole company: one storey for each department, with its colour on a board. look: a number, so every company has its own face. */
export function company(s, { floors = [], look = 0 } = {}) {
  const H = 2.75; const n = Math.max(1, floors.length); const top = 0.4 + n * H; const x = 4.3; const z0 = -3.3; const z1 = 2.9; const tile = ROOFS[look % 3]; const wall = WALLS[(look >> 2) % 3]; s.box('stone', -x - 0.15, x + 0.15, 0, 0.4, z0 - 0.15, z1 + 0.15);
  const F = s.on('front', z1); const B = s.on('back', z0); const L = s.on('left', -x); const R = s.on('right', x);
  for (let i = 0; i < n; i++) {
    const y = 0.4 + i * H; const f = floors[i] || {}; const lit = f.lit !== false; s.box(i ? wall : 'brick', -x, x, y, y + H, z0, z1, { top: false });
    for (const [W, a, b] of [[F, -x, x], [B, -x, x], [L, z0, z1], [R, -z1, -z0]]) s.timber(W, [[a, y + 0.08, b, y + 0.08], [a, y + H - 0.08, b, y + H - 0.08], [a + 0.08, y, a + 0.08, y + H], [b - 0.08, y, b - 0.08, y + H]]);
    for (const u of i ? [-2.85, 0, 2.85] : [-2.75, 2.75]) s.window(F, u, y + 0.62, 1.55, 1.45, { arch: true, cols: 3, lit, flowers: (i + look) % 2 ? 5 : 0 }); for (const [W, a, b] of [[B, -2.6, 2.6], [L, -1.8, 1.4], [R, -1.4, 1.8]]) for (const u of [a, b]) s.window(W, u, y + 0.65, 1.2, 1.35, { cols: 2, lit });
    s.box(['', { colour: f.colour || '#a67c56' }], -x - 0.06, x + 0.06, y + H - 0.24, y + H - 0.02, z1 + 0.02, z1 + 0.13, { bottom: true }); // the department's colour, right across its floor
  }
  s.gable(tile, wall === 'brick' ? 'plaster' : wall, -x, x, z0, z1, top, 1.9, { over: 0.5 }); s.chimney(look % 2 ? 2.8 : -2.8, -1.1, top + 0.8, top + 2.5); s.door(F, 0, 1.3, 2.15, { y: 0 }); s.lean(tile, -1.25, 1.25, 3.0, z1, 2.5, z1 + 1.1); for (const u of [-1.15, 1.15]) { s.beam('dark', [u, 2.45, z1 + 1], [u, 1.7, z1], 0.1); s.lamp(F, u * 1.25, 1.8); }
  s.pot(-1.35, z1 + 0.9).pot(1.35, z1 + 0.9).bush(-3.2, z1 + 0.75, 0.75, '#e2664f').bush(3.3, z1 + 0.75, 0.8, '#f2b84c'); s.ivy([[-x - 0.05, 0.3, z1 + 0.05], [-x - 0.05, Math.min(top, 4.2), z1 + 0.08], [-x + 0.7, Math.min(top, 5), z1 + 0.1]], 9); s.block(-x, x, z0, z1, top + 1.5);
}
