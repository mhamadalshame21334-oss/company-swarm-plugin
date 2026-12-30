// The buildings of the village from the outside. Each one looks to +z, with its door near the middle, and is about 10 metres wide.
import * as THREE from 'three';
import { lock } from './heads.js';

const ball = new THREE.SphereGeometry(1, 18, 12); const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n); const PI = Math.PI;
const glow = ['', { colour: '#ffd873' }]; const iron = ['', { colour: '#4d4a4c' }];
const frameOf = (w, h, y = 0, step = 1.7) => { const l = [[-w, y + 0.09, w, y + 0.09], [-w, y + h - 0.08, w, y + h - 0.08], [-w + 0.08, y, -w + 0.08, y + h], [w - 0.08, y, w - 0.08, y + h]]; const n = Math.round((2 * w) / step); for (let i = 1; i < n; i++) l.push([-w + (2 * w * i) / n, y, -w + (2 * w * i) / n, y + h]); return l; };

/** Main office: a big timber loft with tall windows. */
export function office(s) {
  s.box('stone', -5, 5, 0, 0.55, -3.6, 3.2).box('plaster', -4.9, 4.9, 0.55, 5, -3.5, 3.1, { top: false }); s.gable('roof', 'plaster', -4.9, 4.9, -3.5, 3.1, 5, 2.7);
  const F = s.on('front', 3.1); const B = s.on('back', -3.5); const L = s.on('left', -4.9); const R = s.on('right', 4.9);
  s.timber(F, [...frameOf(4.9, 4.45, 0.55, 3.2), [-4.9, 2.95, -1.7, 2.95], [-4.8, 0.7, -3.9, 1.5]]); s.timber(B, [...frameOf(4.9, 4.45, 0.55, 2.2), [-4.9, 2.9, 4.9, 2.9]]);
  for (const [W, z0, z1] of [[L, -3.5, 3.1], [R, -3.1, 3.5]]) { s.timber(W, [[z0, 0.64, z1, 0.64], [z0, 2.9, z1, 2.9], [z0, 4.92, z1, 4.92], [z0 + 0.08, 0.55, z0 + 0.08, 5], [z1 - 0.08, 0.55, z1 - 0.08, 5], [(z0 + z1) / 2, 5, (z0 + z1) / 2, 7.4], [z0 + 1.1, 5, (z0 + z1) / 2, 6.4], [z1 - 1.1, 5, (z0 + z1) / 2, 6.4]]); for (const u of [z0 + 1.7, z1 - 1.7]) { s.window(W, u, 1.1, 1.3, 1.35, { cols: 2, rows: 2, flowers: 4 }); s.window(W, u, 3.25, 1.2, 1.3, { arch: true, cols: 2, rows: 2 }); } }
  s.door(F, 0, 1.25, 2.15, { y: 0.0 }); s.lean('roof', -1.15, 1.15, 3.0, 3.1, 2.45, 4.25); for (const x of [-1, 1]) { s.beam('dark', [x, 2.42, 4.1], [x, 1.6, 3.12], 0.1, 0.12); s.lamp(F, x * 1.35, 1.75); }
  s.window(F, 3.15, 0.95, 2.5, 3.6, { arch: true, cols: 4, rows: 5 }); s.window(F, -3.25, 0.95, 1.9, 1.6, { arch: true, cols: 3, rows: 2, flowers: 6 }); s.window(F, -3.9, 3.3, 1.0, 1.35, { arch: true }); s.window(F, -2.4, 3.3, 1.0, 1.35, { arch: true }); s.window(F, 0, 3.35, 1.3, 1.3, { arch: true, cols: 3 });
  for (const u of [-3.2, 0, 3.2]) { s.window(B, u, 1.0, 1.4, 1.5, { arch: true, cols: 2 }); s.window(B, u, 3.3, 1.2, 1.2); }
  // a dormer and the chimney
  s.box('plaster', -0.9, 0.9, 5.4, 6.8, 1.2, 2.7, { top: false }); s.gable('roof', 'plaster', -0.9, 0.9, 0.2, 2.7, 6.7, 0.75, { along: 'z', over: 0.25, ends: [0, 1] }); s.window(s.on('front', 2.7), 0, 5.75, 1.05, 0.95, { arch: true }); s.chimney(-3.2, -1.2, 6.2, 8.3);
  // the sign: a little screen
  s.beam('dark', [1.9, 3.0, 3.1], [1.9, 3.0, 4.0], 0.07); s.box('plank', 1.86, 1.94, 2.2, 2.9, 3.32, 3.98, { bottom: true }).box(['', { colour: '#2f4a46' }], 1.84, 1.96, 2.42, 2.8, 3.42, 3.88);
  s.ivy([[-4.95, 0.3, 3.2], [-4.95, 2, 3.22], [-4.5, 3.1, 3.22], [-3.2, 2.9, 3.22]], 6).ivy([[4.95, 0.3, 3.2], [4.95, 2.6, 3.22], [4.7, 4.6, 3.22]], 8); s.block(-5, 5, -3.6, 3.2, 7.4);
  s.pot(-1.2, 4.0).pot(1.2, 4.0).pot(4.4, 3.8, 'palm', 0, 1.3); s.bush(-3.4, 3.85, 0.8, '#e2664f').bush(-4.6, 3.8, 0.9); s.bench(-5.9, 1, -PI / 2);
}

/** Design bakery: brick and plaster by the water, with an awning, an oven chimney and tables outside. */
export function bakery(s) {
  s.box('brick', -4.4, 4.4, 0, 1.0, -3.2, 2.8, { top: false }).box('plaster', -4.4, 4.4, 1.0, 3.2, -3.2, 2.8, { top: false }); s.gable('roof', 'plaster', -4.4, 4.4, -3.2, 2.8, 3.2, 2.5, { over: 0.5 }); s.box('plaster', 1.0, 3.6, 3.0, 4.6, 1.3, 2.95, { top: false }); s.gable('roof', 'plaster', 1.0, 3.6, 0.1, 2.95, 4.3, 1.3, { along: 'z', over: 0.35, ends: [0, 1] });
  const F = s.on('front', 2.8); const L = s.on('left', -4.4); const R = s.on('right', 4.4); const B = s.on('back', -3.2);
  s.timber(F, [[-4.4, 1.05, 4.4, 1.05], [-4.4, 3.12, 4.4, 3.12], [-4.3, 0, -4.3, 3.2], [4.3, 0, 4.3, 3.2], [-0.05, 1, -0.05, 3.2], [-1.45, 0, -1.45, 3.2]]); s.timber(s.on('front', 2.95), [[1, 3.25, 3.6, 3.25], [1.6, 4.3, 2.3, 5.2], [3.0, 4.3, 2.3, 5.2]]); s.window(s.on('front', 2.95), 2.3, 3.45, 1.1, 1.05, { flowers: 4 });
  for (const [W, a, b] of [[L, -3.2, 2.8], [R, -2.8, 3.2]]) { s.timber(W, [[a, 1.05, b, 1.05], [a, 3.12, b, 3.12], [a + 0.08, 0, a + 0.08, 3.2], [b - 0.08, 0, b - 0.08, 3.2], [(a + b) / 2, 3.2, (a + b) / 2, 5.4], [a + 0.9, 3.2, (a + b) / 2, 4.7], [b - 0.9, 3.2, (a + b) / 2, 4.7]]); s.window(W, a + 1.6, 1.35, 1.3, 1.3, { flowers: 4, shutters: 'green' }); s.window(W, b - 1.6, 1.35, 1.3, 1.3, { flowers: 4, shutters: 'green' }); }
  s.timber(B, [[-4.4, 1.05, 4.4, 1.05], [-4.3, 0, -4.3, 3.2], [4.3, 0, 4.3, 3.2]]); for (const u of [-2.6, 0, 2.6]) s.window(B, u, 1.35, 1.3, 1.25, { shutters: 'green' });
  s.door(F, -0.75, 1.1, 2.1, { glass: true, mat: 'green' }); s.window(F, 2.15, 1.05, 3.3, 1.6, { cols: 4, rows: 1 }); s.window(F, -2.9, 1.2, 1.7, 1.5, { arch: true, cols: 3, flowers: 5 });
  // bread behind the glass
  for (let i = 0; i < 7; i++) s.round(ball, ['#d9964a', '#c98039', '#e6ae62'][i % 3], F(0.75 + i * 0.46, 1.22 + (i % 2) * 0.05, 0.1), { size: [0.2, 0.12, 0.08], turn: [0, 0, 0.2 * (i % 3)] });
  const n = 9; for (let i = 0; i < n; i++) { const x = 0.35 + i * 0.4; s.lean(['', { colour: i % 2 ? '#f7efdf' : '#cb533f' }], x, x + 0.4, 3.05, 2.85, 2.5, 3.95, { trim: '', thick: 0.02 }); s.box(['', { colour: i % 2 ? '#f7efdf' : '#cb533f' }], x, x + 0.4, 2.3, 2.5, 3.93, 3.96, { bottom: true }); }
  s.lean('roof', -1.6, 0.1, 2.95, 2.8, 2.5, 3.7); s.lamp(F, -1.75, 1.8); s.chimney(-3.0, -1.4, 3.6, 6.6, 1.1);
  // the sign: a big loaf
  s.beam('dark', [-1.45, 2.75, 2.8], [-1.45, 2.75, 3.75], 0.07); s.round(ball, '#d9964a', [-1.45, 2.42, 3.4], { size: [0.13, 0.2, 0.34] }); for (const z of [-0.14, 0, 0.14]) s.round(ball, '#f1c983', [-1.45, 2.56, 3.4 + z], { size: [0.1, 0.07, 0.03], turn: [0.4, 0, 0] });
  for (const [x, z] of [[2.0, 5.0], [4.3, 5.4]]) { s.round(cyl(0.48, 0.48, 0.05), '#b37d47', [x, 0.62, z]).round(cyl(0.05, 0.06, 0.6), '#7d5230', [x, 0.3, z]).round(cyl(0.25, 0.28, 0.05), '#7d5230', [x, 0.03, z]).round(cyl(0.05, 0.04, 0.09, 12), '#f7efdf', [x + 0.15, 0.69, z]); s.post(x, z, 0.42); for (const k of [-1, 1]) { s.round(cyl(0.2, 0.2, 0.05), '#c96f4f', [x + k * 0.78, 0.36, z]).round(cyl(0.04, 0.05, 0.34), '#7d5230', [x + k * 0.78, 0.17, z]); s.post(x + k * 0.78, z, 0.14); } }
  s.round(cyl(0.02, 0.02, 1.9, 8), '#8a5f3c', [4.3, 1.55, 5.4]); s.round(new THREE.ConeGeometry(1.0, 0.45, 10), '#e9a24d', [4.3, 2.4, 5.4]);
  s.barrel(-4.0, 3.5).barrel(-3.4, 3.75); s.pot(0.2, 3.5).pot(-1.9, 3.45, 'palm'); s.box('plank', 3.9, 4.6, 0, 0.75, 3.2, 3.7); for (let i = 0; i < 5; i++) s.round(ball, '#d9964a', [4.02 + i * 0.12, 0.85, 3.45], { size: [0.06, 0.28, 0.06], turn: [0.3, 0, (i - 2) * 0.16] });
  s.ivy([[4.45, 0.2, 2.85], [4.45, 2.2, 2.9], [4.3, 3.4, 3.1]], 8); s.block(-4.4, 4.4, -3.2, 2.8, 5.6).block(3.8, 4.7, 3.1, 3.8);
}

/** Game greenhouse: glass and pale wood, full of plants. */
export function greenhouse(s) {
  const glass = ['', { colour: '#cfeae4', see: 0.24, ink: 0 }]; const W = 'white'; s.box('stone', -4.6, 4.6, 0, 0.75, -3.4, 2.8, { top: false }); s.face('plank', [-4.6, 0.06, 2.8], [4.6, 0.06, 2.8], [4.6, 0.06, -3.4], [-4.6, 0.06, -3.4]);
  const h = 2.9; const up = 2.0; const zm = -0.3; const wall = (a, b) => s.face(glass, [a[0], 0.75, a[1]], [b[0], 0.75, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]); wall([-4.6, 2.8], [4.6, 2.8]); wall([4.6, 2.8], [4.6, -3.4]); wall([4.6, -3.4], [-4.6, -3.4]); wall([-4.6, -3.4], [-4.6, 2.8]);
  s.face(glass, [-4.8, h, 3.0], [4.8, h, 3.0], [4.8, h + up, zm], [-4.8, h + up, zm]).face(glass, [4.8, h, -3.6], [-4.8, h, -3.6], [-4.8, h + up, zm], [4.8, h + up, zm]); for (const x of [-4.6, 4.6]) s.face(glass, [x, h, 2.8], [x, h, -3.4], [x, h + up, zm]);
  for (let i = 0; i <= 8; i++) { const x = -4.6 + i * 1.15; for (const z of [2.8, -3.4]) s.beam(W, [x, 0.75, z], [x, h, z], 0.1); s.beam(W, [x, h, 2.95], [x, h + up, zm], 0.09); s.beam(W, [x, h, -3.55], [x, h + up, zm], 0.09); }
  for (const x of [-4.6, 4.6]) { for (const z of [-3.4, -1.85, -0.3, 1.25, 2.8]) s.beam(W, [x, 0.75, z], [x, h + up * (1 - Math.abs(z - zm) / 3.1), z], 0.1); s.beam(W, [x, h, -3.4], [x, h, 2.8], 0.14); }
  for (const z of [2.8, -3.4]) { s.beam(W, [-4.6, h, z], [4.6, h, z], 0.16); s.beam(W, [-4.6, 0.78, z], [4.6, 0.78, z], 0.16); s.beam(W, [-4.6, 1.85, z], [4.6, 1.85, z], 0.07); } s.beam(W, [-4.9, h + up, zm], [4.9, h + up, zm], 0.18); for (const t of [0.35, 0.7]) { s.beam(W, [-4.6, h + up * t, 2.9 - 3.2 * t], [4.6, h + up * t, 2.9 - 3.2 * t], 0.06); s.beam(W, [-4.6, h + up * t, -3.5 + 3.2 * t], [4.6, h + up * t, -3.5 + 3.2 * t], 0.06); }
  // the round glass top
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; const p = (r, y, k = a) => [Math.cos(k) * r, y, zm + Math.sin(k) * r]; const b = a + PI / 4; s.beam(W, p(1.3, h + up - 0.4), p(1.3, h + up + 0.7), 0.08); s.beam(W, p(1.3, h + up + 0.7), p(0.7, h + up + 1.5), 0.07); s.beam(W, p(0.7, h + up + 1.5), [0, h + up + 1.8, zm], 0.06); s.beam(W, p(1.3, h + up + 0.7), p(1.3, h + up + 0.7, b), 0.1); s.face(glass, p(1.3, h + up - 0.2, b), p(1.3, h + up - 0.2), p(1.3, h + up + 0.7), p(1.3, h + up + 0.7, b)); s.face(glass, p(1.3, h + up + 0.7, b), p(1.3, h + up + 0.7), p(0.7, h + up + 1.5), p(0.7, h + up + 1.5, b)); } s.round(ball, '#e0ab45', [0, h + up + 1.95, zm], { size: 0.13 });
  // the entrance
  s.box(W, -1.05, -0.85, 0, 2.6, 2.75, 3.7).box(W, 0.85, 1.05, 0, 2.6, 2.75, 3.7); s.gable('green', W, -1.05, 1.05, 2.7, 3.7, 2.6, 0.75, { along: 'z', over: 0.2, trim: 'white' }); s.door(s.on('front', 3.0), 0, 1.4, 2.25, { glass: true, mat: 'green', round: false }); s.lamp(s.on('front', 3.7), 0.95, 1.8);
  // plants inside and outside
  for (const [x, z, k] of [[-3.6, 1.6, 1.5], [-2.2, 1.9, 1.1], [2.4, 1.8, 1.3], [3.7, 1.3, 1.6], [3.4, -2.2, 1.7], [-3.4, -2.2, 1.8], [1.4, -2.4, 1.2]]) s.pot(x, z, k > 1.4 ? 'palm' : 'bush', 0.06, k);
  for (let i = 0; i < 10; i++) s.blob(['#6b9a45', '#7dac50', '#8dbb5c'][i % 3], [-4 + i * 0.9, 1.0 + (i % 3) * 0.3, -2.7 + (i % 2) * 0.4], 0.5); s.blob('#7dac50', [0, 2.6, -1.4], [1.2, 1, 1]).blob('#6b9a45', [0.8, 2.2, -1.2], 0.8).round(lock([[0, 0, 0], [0.1, 1, 0], [0, 2.2, 0]], 0.14, 1, 1), '#8a5f3c', [0, 0, -1.4]);
  for (let i = 0; i < 6; i++) { const x = (i < 3 ? -4.3 : 1.7) + (i % 3) * 1.15; s.box('dark', x - 0.5, x + 0.5, 0, 0.34, 3.35, 3.95); for (let j = 0; j < 4; j++) { s.blob('#74a34b', [x - 0.35 + j * 0.23, 0.42, 3.65], 0.16); s.blob(['#e2664f', '#f2b84c', '#e9e2f0'][i % 3], [x - 0.35 + j * 0.23, 0.57, 3.72], 0.06, 'solid'); } } s.block(-4.9, -1.15, 3.3, 4.0).block(1.15, 4.6, 3.3, 4.0);
  s.barrel(4.9, 2.6); s.round(cyl(0.16, 0.18, 0.26), '#8fa3a8', [-1.5, 0.13, 4.4]).round(lock([[0, 0, 0], [0.2, 0.1, 0], [0.34, 0.24, 0]], 0.035, 1, 1), '#8fa3a8', [-1.38, 0.12, 4.4]); s.block(-4.7, 4.7, -3.5, 3.0, 2.4);
}

/** Video station: a platform with a wooden roof, a ticket house, and a steam train behind it. */
export function station(s) {
  const top = 0.0; s.box('stone', -6.2, 6.2, 0, 0.32, -3.9, -1.5); s.box('plank', -6.2, 6.2, 0.32, 0.36, -3.9, -1.5); s.block(-6.2, 6.2, -3.9, -1.5);
  s.box('stone', -3.6, 3.6, 0, 0.45, -1.5, 2.6, { top: false }).box('plaster', -3.6, 3.6, 0.45, 3.0, -1.5, 2.6, { top: false }); s.gable('slate', 'plaster', -3.6, 3.6, -1.5, 2.6, 3.0, 1.7, { over: 0.55 }); const F = s.on('front', 2.6); const L = s.on('left', -3.6); const R = s.on('right', 3.6);
  s.timber(F, [...frameOf(3.6, 2.6, 0.4, 2.4)]); for (const [W, a, b] of [[L, -1.5, 2.6], [R, -2.6, 1.5]]) { s.timber(W, [[a, 0.5, b, 0.5], [a, 2.92, b, 2.92], [a + 0.08, 0.4, a + 0.08, 3], [b - 0.08, 0.4, b - 0.08, 3], [(a + b) / 2, 3, (a + b) / 2, 4.5]]); s.window(W, (a + b) / 2, 1.0, 1.5, 1.5, { arch: true, cols: 3, flowers: 5 }); }
  s.door(F, 0, 1.3, 2.15); s.window(F, -2.4, 1.0, 1.3, 1.5, { arch: true, cols: 2, flowers: 4 }); s.window(F, 2.4, 1.0, 1.3, 1.5, { arch: true, cols: 2, flowers: 4 }); s.lean('slate', -1.3, 1.3, 2.95, 2.6, 2.5, 3.7); for (const x of [-1.15, 1.15]) s.beam('dark', [x, 2.45, 3.55], [x, 1.7, 2.62], 0.1);
  // clock tower
  s.box('plank', -0.75, 0.75, 4.2, 5.7, -0.3, 1.2, { top: false }); s.gable('slate', 'plank', -0.75, 0.75, -0.3, 1.2, 5.7, 0.9, { along: 'z', over: 0.3 }); s.round(cyl(0.5, 0.5, 0.1, 28), '#7d5230', [0, 5.05, 1.24], { turn: [PI / 2, 0, 0] }).round(cyl(0.42, 0.42, 0.12, 28), '#f7efdf', [0, 5.05, 1.26], { turn: [PI / 2, 0, 0] }); s.beam(iron, [0, 5.05, 1.34], [0, 5.33, 1.34], 0.04).beam(iron, [0, 5.05, 1.34], [0.2, 5.0, 1.34], 0.05);
  // the roof over the platform
  for (const x of [-5.7, -3, 0, 3, 5.7]) { s.box('dark', x - 0.09, x + 0.09, 0.36, 3.3, -3.55, -3.37); s.beam('dark', [x, 2.7, -3.46], [x, 3.25, -2.8], 0.1); } s.lean('slate', -6.4, 6.4, 3.75, -1.4, 3.3, -4.2); s.beam('dark', [-6.3, 3.24, -3.46], [6.3, 3.24, -3.46], 0.14); for (const x of [-4.8, 4.8]) { s.box('dark', x - 0.09, x + 0.09, 0.36, 3.6, -1.7, -1.52); }
  // track and train
  const z = -5.4; for (let x = -13; x <= 13; x += 0.65) s.box('dark', x - 0.12, x + 0.12, 0, 0.07, z - 0.95, z + 0.95); for (const k of [-0.55, 0.55]) s.box(iron, -13.2, 13.2, 0.07, 0.17, z + k - 0.04, z + k + 0.04); s.block(-3.7, 2.2, z - 0.95, z + 0.95, 2.7).block(2.5, 11.1, z - 0.95, z + 0.95, 2.7);
  const green = '#4f7a52'; const red = '#b2473a'; const gold = '#dba845'; s.round(cyl(0.72, 0.72, 3.4, 26), green, [-1.6, 1.5, z], { turn: [0, 0, PI / 2] }); for (const x of [-3.1, -2.0, -0.9]) s.round(cyl(0.745, 0.745, 0.09, 26), gold, [x, 1.5, z], { turn: [0, 0, PI / 2] }); s.round(cyl(0.6, 0.6, 0.14, 24), '#3f3d42', [-3.36, 1.5, z], { turn: [0, 0, PI / 2] }).round(ball, '#ffe08a', [-3.45, 1.95, z], { size: [0.12, 0.17, 0.17] }); s.round(cyl(0.28, 0.17, 0.75), '#3f3d42', [-2.8, 2.5, z]).round(cyl(0.33, 0.28, 0.13), gold, [-2.8, 2.9, z]).round(ball, gold, [-1.5, 2.25, z], { size: [0.3, 0.32, 0.3] }); (s.smoke ||= []).push(s.p(-2.8, 3.05, z));
  s.box(['', { colour: red }], -3.5, 2.0, 0.62, 0.84, z - 0.75, z + 0.75, { bottom: true }).box(['', { colour: green }], 0.1, 1.9, 0.84, 2.6, z - 0.8, z + 0.8); s.box('dark', -0.1, 2.15, 2.6, 2.75, z - 0.95, z + 0.95, { bottom: true }); s.window(s.on('front', z + 0.8), 1.0, 1.6, 1.0, 0.75, { frame: 'dark' }).window(s.on('back', z - 0.8), -1.0, 1.6, 1.0, 0.75, { frame: 'dark' });
  for (const [x, r] of [[-2.9, 0.34], [-2.0, 0.34], [-0.7, 0.5], [0.5, 0.5], [1.5, 0.34]]) for (const k of [-0.62, 0.62]) { s.round(cyl(r, r, 0.12, 22), red, [x, r + 0.15, z + k], { turn: [PI / 2, 0, 0] }).round(cyl(r * 0.35, r * 0.35, 0.16, 12), gold, [x, r + 0.15, z + k], { turn: [PI / 2, 0, 0] }); }
  for (const x of [4.6, 9.0]) { s.box(['', { colour: '#a8523f' }], x - 1.95, x + 1.95, 0.75, 1.7, z - 0.8, z + 0.8).box(['', { colour: '#f0e4c8' }], x - 1.95, x + 1.95, 1.7, 2.6, z - 0.8, z + 0.8).box('slate', x - 2.1, x + 2.1, 2.6, 2.8, z - 0.95, z + 0.95); for (const u of [-1.35, -0.45, 0.45, 1.35]) { s.window(s.on('front', z + 0.8), x + u, 1.72, 0.62, 0.68, { frame: 'dark' }); s.window(s.on('back', z - 0.8), -x + u, 1.72, 0.62, 0.68, { frame: 'dark' }); } for (const u of [-1.3, 1.3]) for (const k of [-0.62, 0.62]) s.round(cyl(0.34, 0.34, 0.12, 20), '#4d4a4c', [x + u, 0.49, z + k], { turn: [PI / 2, 0, 0] }); }
  s.block(-3.6, 3.6, -1.5, 2.6, 4.6); s.bench(-4.9, 0.4, 0).bench(4.9, 0.4, 0); s.box('dark', 1.75, 2.45, 0, 0.42, 3.3, 3.75).box('plank', 1.85, 2.35, 0.42, 0.75, 3.35, 3.7); s.post(2.1, 3.5, 0.4); s.lamp(F, -1.0, 1.85); s.pot(-1.6, 3.4).pot(-3.3, 3.2, 'palm'); s.beam('dark', [5.4, 0, 2.6], [5.4, 2.6, 2.6], 0.12); s.beam('dark', [5.4, 2.5, 2.6], [4.9, 2.5, 2.6], 0.07); s.round(cyl(0.1, 0.08, 0.26, 6), '#ffdf7c', [4.9, 2.25, 2.6]).round(new THREE.ConeGeometry(0.16, 0.14, 6), '#4b4038', [4.9, 2.45, 2.6]); s.post(5.4, 2.6, 0.12);
}

/** Observatory: a round stone tower with a dome and a telescope, and a small library beside it. */
export function tower(s) {
  const n = 14; const wall = (r0, r1, y0, y1, mat, z = -0.4, x = -1) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; const b = ((i + 1) / n) * PI * 2; const p = (r, y, k) => [x + Math.sin(k) * r, y, z + Math.cos(k) * r]; s.face(mat, p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a)); } };
  const soft = (m) => [m, { ink: 0 }]; wall(3.05, 2.9, 0, 0.7, soft('stone')); wall(2.8, 2.55, 0.7, 5.8, soft('plaster')); wall(2.75, 2.75, 3.1, 3.35, soft('dark')); wall(2.6, 3.0, 5.6, 6.0, soft('dark')); wall(3.0, 3.0, 6.0, 6.25, soft('plank'));
  s.round(new THREE.SphereGeometry(2.72, 30, 14, 0, PI * 2, 0, PI / 2), '#4f7286', [-1, 6.25, -0.4]); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2; s.round(new THREE.TorusGeometry(2.73, 0.035, 5, 20, PI / 2), '#dba845', [-1, 6.25, -0.4], { turn: [0, a, 0] }); } s.round(new THREE.TorusGeometry(2.78, 0.09, 8, 40), '#dba845', [-1, 6.27, -0.4], { turn: [PI / 2, 0, 0] });
  s.round(new THREE.BoxGeometry(1.0, 2.5, 0.2), '#2b3547', [-1, 7.75, 1.3], { turn: [-0.62, 0, 0] }).round(cyl(0.36, 0.42, 2.6, 18), '#e8d9b4', [-1, 8.0, 1.75], { turn: [0.85, 0, 0] }).round(cyl(0.43, 0.43, 0.28, 18), '#dba845', [-1, 8.8, 2.67], { turn: [0.85, 0, 0] }).round(cyl(0.4, 0.4, 0.2, 18), '#dba845', [-1, 7.6, 1.3], { turn: [0.85, 0, 0] });
  for (const [a, y] of [[-0.55, 3.9], [0.75, 3.9], [2.2, 1.5], [-2.2, 1.5], [3.1, 3.9], [-1.6, 3.9], [1.9, 3.9]]) { const keep = [s.m.clone(), s.turn]; s.m.multiply(new THREE.Matrix4().makeTranslation(-1, 0, -0.4)).multiply(new THREE.Matrix4().makeRotationY(a)); s.turn += a; s.window(s.on('front', y > 3 ? 2.64 : 2.76), 0, y, 0.85, 1.35, { arch: true, cols: 2, rows: 3 }); [s.m, s.turn] = keep; }
  { const F = s.on('front', 2.45); s.box('stone', -1.95, -0.05, 0, 2.55, 1.6, 2.4, { top: false }); s.gable('slate', 'stone', -1.95, -0.05, 1.2, 2.4, 2.55, 0.8, { along: 'z', over: 0.25 }); s.door(F, -1, 1.2, 2.1); s.lamp(F, 0.02, 1.7); s.round(new THREE.TorusGeometry(0.22, 0.05, 8, 24, PI * 1.3), '#f0cb62', [-1, 2.95, 2.5], { turn: [0, 0, 1.0] }); }
  // the library
  s.box('stone', 1.4, 5.0, 0, 0.5, -2.6, 1.6, { top: false }).box('plaster', 1.4, 4.9, 0.5, 2.9, -2.5, 1.5, { top: false }); s.gable('slate', 'plaster', 1.4, 4.9, -2.5, 1.5, 2.9, 1.7); const F = s.on('front', 1.5); const R = s.on('right', 4.9); s.timber(F, [[1.4, 0.6, 4.9, 0.6], [1.4, 2.8, 4.9, 2.8], [4.8, 0.5, 4.8, 2.9], [2.0, 0.5, 2.0, 2.9]]); s.timber(R, [[-1.5, 0.6, 2.5, 0.6], [-1.5, 2.8, 2.5, 2.8], [-1.42, 0.5, -1.42, 2.9], [2.42, 0.5, 2.42, 2.9], [0.5, 2.9, 0.5, 4.4]]); s.window(F, 3.4, 0.9, 1.9, 1.55, { arch: true, cols: 4, flowers: 6 }); s.window(R, 0.5, 0.95, 1.6, 1.5, { arch: true, cols: 3 }); s.window(s.on('back', -2.5), -3.2, 1, 1.5, 1.4); s.chimney(4.0, -1.6, 3.6, 5.6);
  s.ivy([[-3.75, 0.2, 0.7], [-3.6, 2.4, 0.8], [-3.3, 4.2, 0.9]], 9, 0.2).ivy([[1.35, 0.2, 1.7], [1.3, 2.4, 1.7]], 7); const c = s.p(-1, 0, -0.4); s.things.push({ x: c.x, z: c.z, r: 3.0, high: 8 }); s.block(1.3, 5.0, -2.6, 1.6, 4.5).block(-2.0, 0.0, 1.5, 2.5, 3);
  // a brass globe in the garden
  s.round(cyl(0.3, 0.4, 0.7, 10), '#b9b4a6', [3.6, 0.35, 3.8]).round(ball, '#5e8fa8', [3.6, 1.05, 3.8], { size: 0.33 }).round(new THREE.TorusGeometry(0.42, 0.03, 6, 30), '#dba845', [3.6, 1.05, 3.8], { turn: [0.4, 0.3, 0] }); s.post(3.6, 3.8, 0.42); s.bench(-4.6, 2.2, 0.5); s.bush(1.4, 2.6, 0.8, '#b79ad6').pot(-2.4, 3.0).pot(0.4, 3.0);
}

/** The studio cottage from the first picture: two gables, a red door roof and flowers. */
export function cottage(s) {
  const wing = (x0, x1, z1, up) => { s.box('brick', x0, x1, 0, 0.9, -2.8, z1, { top: false }).box('plaster', x0, x1, 0.9, 2.8, -2.8, z1, { top: false }); s.gable('roof', 'plaster', x0, x1, -2.8, z1, 2.8, up, { along: 'z', over: 0.45 }); const F = s.on('front', z1); const m = (x0 + x1) / 2; s.timber(F, [[x0, 0.95, x1, 0.95], [x0, 2.75, x1, 2.75], [x0 + 0.08, 0, x0 + 0.08, 2.8], [x1 - 0.08, 0, x1 - 0.08, 2.8], [x0 + 0.5, 2.8, m - 0.55, 3.9], [x1 - 0.5, 2.8, m + 0.55, 3.9]]); s.window(F, m, 1.0, 1.7, 1.45, { arch: true, cols: 3, flowers: 6 }); s.window(F, m, 3.15, 0.8, 0.95, { flowers: 3 }); };
  s.box('brick', -1.6, 1.7, 0, 0.9, -2.8, 1.2, { top: false }).box('plaster', -1.6, 1.7, 0.9, 2.9, -2.8, 1.2, { top: false }); s.gable('roof', 'plaster', -3.4, 3.4, -2.8, 1.2, 2.9, 2.1, { over: 0.4, ends: [0, 0] }); wing(-4.3, -1.5, 2.6, 2.5); wing(1.6, 4.4, 2.2, 2.3);
  const F = s.on('front', 1.2); s.door(F, 0, 1.15, 2.1); s.lean('roof', -1.0, 1.0, 2.9, 1.2, 2.45, 2.2); for (const x of [-0.9, 0.9]) s.beam('dark', [x, 2.42, 2.1], [x, 1.7, 1.22], 0.1); s.lamp(s.on('right', -1.5), -2.2, 1.9); s.lamp(s.on('left', 1.6), 1.9, 1.9);
  for (const [W, a, b] of [[s.on('left', -4.3), -2.8, 2.6], [s.on('right', 4.4), -2.2, 2.8]]) { s.timber(W, [[a, 0.95, b, 0.95], [a, 2.75, b, 2.75], [a + 0.08, 0, a + 0.08, 2.8], [b - 0.08, 0, b - 0.08, 2.8]]); s.window(W, a + 1.4, 1.15, 1.1, 1.2, { flowers: 3 }).window(W, b - 1.4, 1.15, 1.1, 1.2, { flowers: 3 }); } for (const u of [-2.8, 0, 2.8]) s.window(s.on('back', -2.8), u, 1.15, 1.2, 1.2);
  s.chimney(1.4, -0.8, 4.2, 6.1); s.ivy([[4.45, 0.2, 2.3], [4.45, 2.4, 2.3], [3.9, 2.9, 2.3]], 8).ivy([[-4.35, 0.2, 2.7], [-4.3, 2.4, 2.7], [-3.4, 2.9, 2.7]], 8); s.block(-4.4, -1.4, -2.9, 2.7, 5).block(1.5, 4.5, -2.9, 2.3, 5).block(-1.6, 1.7, -2.9, 1.2, 5);
  s.bush(-2.9, 3.4, 0.9, '#f4f0e6').bush(-4.2, 3.3, 0.8).bush(3.4, 3.0, 0.9, '#e2664f'); s.pot(1.2, 2.7, 'palm'); s.box('dark', 1.9, 2.0, 0, 0.9, 4.2, 4.3).box(['', { colour: '#a9794a' }], 1.7, 2.2, 0.9, 1.25, 3.95, 4.5).box(['', { colour: '#c9443a' }], 2.2, 2.24, 1.1, 1.45, 4.05, 4.12); s.post(1.95, 4.25, 0.25);
}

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
export const EXTERIOR = { company, office, bakery, green: greenhouse, station, tower, cottage };
