// One floor of a company from the inside: a warm timber office with real windows, desks with live screens, a lift, and a wall where the cables
// to the other floors come out. Everything is modelled, so you can look and walk in every direction.
import * as THREE from 'three';
import { Site } from './build.js';
import { dice, motes, sky } from './paints.js';
import { glass, makeScreen } from './screens.js';
import { BIG } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z); const cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n); const ball = new THREE.SphereGeometry(1, 14, 10); const PI = Math.PI;
const X = 7.2; const Z = 5.6; const H = 3.7; const STOREY = 3.4; const flat = (colour, more) => ['', { colour, ...more }];  const flat2 = ['plaster', { ink: 0 }];
// Where the desks stand, the middle first. turn: towards the middle, so that you see faces and screens
const SPOTS = [[-2.0, -2.2, -0.85], [2.0, -2.2, 0.85], [-2.1, 0.75, -0.85], [2.1, 0.75, 0.85], [-5.0, -2.3, -0.7], [5.0, -2.3, 0.7], [-5.2, 0.55, -0.7], [5.2, 0.55, 0.7]];

function desk(s, x, z, turn, i, used) { // the person sits on the +z side and looks to -z
  s.at(x, z, turn); const h = 0.8; s.box('plank', -0.8, 0.8, h - 0.06, h, -0.4, 0.4, { bottom: true }).box('dark', -0.76, -0.36, 0.06, h - 0.06, -0.36, 0.34).box('dark', 0.68, 0.76, 0, h - 0.06, -0.36, 0.34).box('dark', -0.36, 0.7, 0.3, h - 0.1, -0.36, -0.32);
  for (const y of [0.14, 0.36, 0.55]) { s.panel('plank', s.on('front', 0.34), [[-0.73, y], [-0.39, y], [-0.39, y + 0.16], [-0.73, y + 0.16]], 0.01); s.round(ball, '#e0ab45', [-0.56, y + 0.08, 0.37], { size: 0.022 }); }
  const old = i % 3 !== 1; const shell = old ? '#e4d8bd' : '#c9c6bd'; if (old) s.box(flat(shell), -0.27, 0.27, h + 0.06, h + 0.5, -0.3, 0.0, { bottom: true }).box(flat('#cfc2a4'), -0.19, 0.19, h + 0.1, h + 0.42, -0.4, -0.3).box(flat('#cfc2a4'), -0.17, 0.17, h, h + 0.06, -0.26, -0.03); else s.box(flat(shell), -0.33, 0.33, h + 0.12, h + 0.55, -0.12, -0.06, { bottom: true }).box(flat('#a9a69d'), -0.04, 0.04, h, h + 0.14, -0.16, -0.1).box(flat('#a9a69d'), -0.15, 0.15, h, h + 0.02, -0.22, -0.02);
  s.box(flat('#efe6d0'), -0.24, 0.24, h, h + 0.028, 0.12, 0.27).box(flat('#d9cfb6'), -0.22, 0.22, h + 0.028, h + 0.036, 0.135, 0.255); s.round(ball, '#efe6d0', [0.34, h + 0.015, 0.2], { size: [0.03, 0.02, 0.045] });
  s.round(cyl(0.042, 0.036, 0.09), ['#f4ecdc', '#c9714f', '#7eb7c9', '#8fb653'][i % 4], [0.56, h + 0.045, 0.16]); const books = [['#8f4f38', 0.05], ['#596946', 0.045], ['#3e5a78', 0.05]]; let y = h; if (i % 2) for (const [c, t] of books) { s.box(flat(c), -0.7, -0.44, y, y + t, -0.1, 0.1); y += t; } else for (let k = 0; k < 3; k++) s.box(flat('#f7f1e1'), -0.71 + k * 0.012, -0.45 + k * 0.012, h + k * 0.012, h + 0.012 + k * 0.012, -0.08, 0.24);
  s.beam(flat('#5d7a5c'), [0.62, h, -0.24], [0.68, h + 0.34, -0.26], 0.025).beam(flat('#5d7a5c'), [0.68, h + 0.34, -0.26], [0.5, h + 0.44, -0.16], 0.025).round(new THREE.ConeGeometry(0.085, 0.11, 12), '#6f8f6c', [0.47, h + 0.41, -0.14], { turn: [0.5, 0, -0.6] }).round(cyl(0.075, 0.08, 0.02), '#4d6a4c', [0.62, h + 0.01, -0.24]); if (i % 3 === 0) s.pot(-0.62, -0.26, 'bush', h, 0.36);
  // the chair
  const c = used ? 0.68 : 0.62; s.round(cyl(0.25, 0.25, 0.08, 20), '#b0553f', [0, 0.44, c]).round(cyl(0.03, 0.03, 0.34, 8), '#4b4038', [0, 0.25, c]); s.box(flat('#b0553f'), -0.21, 0.21, 0.6, 0.98, c + 0.24, c + 0.3, { bottom: true }).beam(flat('#4b4038'), [0, 0.44, c + 0.2], [0, 0.66, c + 0.29], 0.04); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; s.beam(flat('#4b4038'), [0, 0.07, c], [Math.sin(a) * 0.25, 0.04, c + Math.cos(a) * 0.25], 0.04); }
  s.block(-0.85, 0.85, -0.45, 0.42); if (!used) s.post(0, 0.72, 0.24); const p = (a, b, d) => s.p(a, b, d); const corner = old ? [[-0.215, h + 0.455], [0.215, h + 0.455], [0.215, h + 0.12], [-0.215, h + 0.12]].map(([a, b]) => p(a, b, 0.006)) : [[-0.3, h + 0.52], [0.3, h + 0.52], [0.3, h + 0.15], [-0.3, h + 0.15]].map(([a, b]) => p(a, b, -0.055));
  return { pos: p(0, 0, c - 0.02), yaw: turn + PI, sit: 0.33, pose: 'type', corner, plug: p(0, h + (old ? 0.52 : 0.57), -0.15) };
}

const shelf = (s, W, u, y, w, seed) => { const r = dice(seed); s.beam('dark', W(u - w / 2, y, 0.16), W(u + w / 2, y, 0.16), 0.3, 0.05); let a = u - w / 2 + 0.06; while (a < u + w / 2 - 0.14) { const t = 0.045 + r() * 0.05; const h = 0.2 + r() * 0.13; if (r() < 0.86) s.beam(flat(['#8f4f38', '#596946', '#3e5a78', '#c98f3c', '#7a5638', '#a8523f', '#e0cda6'][Math.floor(r() * 7)]), W(a + t / 2, y + 0.025, 0.15), W(a + t / 2, y + 0.025 + h, 0.15), t, 0.2, [1, 0, 0]); a += t + 0.012; } };
const notes = (s, W, u, y, w, h, seed) => { const r = dice(seed); s.beam('dark', W(u - w / 2 - 0.05, y + h, 0.03), W(u + w / 2 + 0.05, y + h, 0.03), 0.07, 0.09).beam('dark', W(u - w / 2 - 0.05, y, 0.03), W(u + w / 2 + 0.05, y, 0.03), 0.07, 0.09); s.panel(flat('#c99a62'), W, [[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]], 0.03); for (let i = 0; i < 9; i++) { const a = u - w / 2 + 0.16 + (i % 3) * ((w - 0.2) / 3); const b = y + 0.1 + Math.floor(i / 3) * ((h - 0.1) / 3); const c = 0.13 + r() * 0.1; s.panel(flat(['#f6f0df', '#f4e2ac', '#dbe8d2', '#f0c4b4'][Math.floor(r() * 4)]), W, [[a - c / 2, b], [a + c / 2, b], [a + c / 2, b + 0.16], [a - c / 2, b + 0.16]], 0.04); } };

// Small things that show which department this is
const EXTRA = {
  product_hq(s) { s.at(5.6, 3.6).round(cyl(0.8, 0.8, 0.07, 26), '#a8733f', [0, 0.76, 0]).round(cyl(0.07, 0.1, 0.74), '#7d5230', [0, 0.37, 0]).round(cyl(0.38, 0.42, 0.05), '#7d5230', [0, 0.03, 0]).post(0, 0, 0.8); for (const [a, c] of [[0.3, '#f7f1e1'], [2.4, '#f4e2ac'], [4.4, '#dbe8d2']]) s.box(flat(c), Math.sin(a) * 0.4 - 0.13, Math.sin(a) * 0.4 + 0.13, 0.8, 0.81, Math.cos(a) * 0.4 - 0.17, Math.cos(a) * 0.4 + 0.17); },
  software_dev(s) { s.at(6.3, 3.6); s.box(flat('#5a5f63'), -0.35, 0.35, 0, 1.9, -0.4, 0.4); for (let i = 0; i < 6; i++) { s.box(flat('#3d4245'), -0.38, -0.35, 0.2 + i * 0.28, 0.42 + i * 0.28, -0.34, 0.34); for (let k = 0; k < 3; k++) s.round(ball, ['#8fd48a', '#e9b44c', '#7eb7c9'][(i + k) % 3], [-0.39, 0.31 + i * 0.28, -0.22 + k * 0.14], { size: 0.022 }); } s.block(-0.4, 0.4, -0.45, 0.45); },
  ui_ux_agency(s) { s.at(5.9, 3.7, -0.7); for (const x of [-0.42, 0.42]) s.beam('plank', [x, 0, 0.2], [x * 0.3, 1.95, -0.1], 0.06); s.beam('plank', [0, 0, -0.5], [0, 1.8, -0.1], 0.06).box('white', -0.6, 0.6, 0.75, 1.65, 0.0, 0.05, { bottom: true }); for (const [x, y, r, c] of [[-0.25, 1.25, 0.18, '#ce624c'], [0.1, 1.1, 0.22, '#e9b44c'], [0.32, 1.38, 0.13, '#7eb7c9']]) s.round(cyl(r, r, 0.02, 24), c, [x, y, 0.07], { turn: [PI / 2, 0, 0] }); s.post(0, 0, 0.6); },
  game_dev_studio(s) { s.at(6.3, 3.5, -PI / 2); s.box(flat('#596946'), -0.42, 0.42, 0, 1.0, -0.4, 0.4).box(flat('#4a5a3a'), -0.42, 0.42, 1.0, 2.0, -0.4, 0.05).box(flat('#e9b44c'), -0.44, 0.44, 1.75, 2.02, 0.05, 0.12, { bottom: true }).box(flat('#24312d'), -0.32, 0.32, 1.12, 1.66, 0.05, 0.07); s.round(cyl(0.02, 0.02, 0.16, 8), '#3a2a20', [-0.18, 1.08, 0.22]).round(ball, '#d8523c', [-0.18, 1.18, 0.22], { size: 0.05 }); for (const [x, c] of [[0.05, '#e9b44c'], [0.19, '#7eb7c9']]) s.round(cyl(0.045, 0.045, 0.04), c, [x, 1.01, 0.22]); for (const [x, y] of [[-0.16, 1.3], [-0.05, 1.42], [0.1, 1.33], [0.2, 1.5]]) s.box(flat('#8fd48a'), x, x + 0.06, y, y + 0.06, 0.07, 0.08); s.block(-0.45, 0.45, -0.45, 0.45); },
  video_dev_studio(s) { s.at(5.8, 3.6, -0.6); for (const a of [0, 2.1, 4.2]) s.beam('dark', [Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45], [0, 1.15, 0], 0.05); s.box(flat('#4d4a4c'), -0.16, 0.16, 1.15, 1.45, -0.3, 0.25, { bottom: true }).round(cyl(0.1, 0.12, 0.22), '#2f2d30', [0, 1.3, 0.36], { turn: [PI / 2, 0, 0] }); for (const z of [-0.18, 0.1]) s.round(cyl(0.15, 0.15, 0.06), '#5b534c', [0, 1.6, z], { turn: [0, 0, PI / 2] }); s.post(0, 0, 0.45); },
  security_firm(s) { s.at(6.0, 3.7, -0.8); for (const a of [0, 2.1, 4.2]) s.beam('dark', [Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45], [0, 1.1, 0], 0.05); s.round(cyl(0.08, 0.11, 1.1), '#c98f3c', [0, 1.3, 0], { turn: [1.1, 0, 0] }).round(cyl(0.13, 0.13, 0.08), '#7d5230', [0, 1.55, 0.5], { turn: [1.1, 0, 0] }); s.post(0, 0, 0.45); },
  marketing_studio(s) { s.at(6.0, 3.6); [[0, 0, 0, 0.6], [0.05, 0.48, 0.02, 0.45], [-0.62, 0, 0.12, 0.46], [0.1, 0, -0.75, 0.5]].forEach(([x, y, z, w], i) => { s.box(flat(i % 2 ? '#d3a566' : '#c5955a'), x - w / 2, x + w / 2, y, y + w * 0.8, z - w / 2, z + w / 2).box(flat('#eadcb8'), x - 0.05, x + 0.05, y, y + w * 0.8 + 0.006, z - w / 2 - 0.006, z + w / 2 + 0.006); }); s.block(-0.9, 0.4, -1, 0.4); },
};

/** floor: which storey, 0 is the ground floor. people: how many work here. sockets: people on other floors with a cable to this one. */
export function buildOffice({ floor = 0, department = 'custom', colour = '#a67c56', people = 0, sockets = [], art }) {
  const group = new THREE.Group(); const s = new Site(); const things = []; const doors = []; const rnd = dice(31 + floor * 7);
  // floor, ceiling and beams
  s.face('plank', [-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]).face('plank', [-X, H, -Z], [X, H, -Z], [X, H, Z], [-X, H, Z]);
  for (const x of [-4.8, 0, 4.8]) s.box('dark', x - 0.13, x + 0.13, H - 0.3, H, -Z, Z, { bottom: true, top: false }); for (const z of [-3.4, 0, 3.4]) s.box('dark', -X, X, H - 0.17, H - 0.02, z - 0.08, z + 0.08, { bottom: true, top: false });
  // walls. Each one looks into the room
  const back = s.on('front', -Z); const front = s.on('back', Z); const left = s.on('right', -X); const right = s.on('left', X);
  const tall = (u) => ({ u, y: 0.75, w: 2.0, h: 2.45, arch: true }); const small = (u) => ({ u, y: 1.05, w: 1.5, h: 1.6, arch: true });
  const holes = { back: [tall(-5.2), tall(5.2)], left: [small(-3.1), small(0), small(3.1)], right: [small(-1.1), small(2.6)], front: [small(-4.6), small(4.6)] };
  for (const [name, W, a] of [['back', back, X], ['left', left, Z], ['right', right, Z], ['front', front, X]]) {
    s.wall(flat2, W, -a, a, 0, H, holes[name]); for (const o of holes[name]) s.window(W, o.u, o.y, o.w, o.h, { arch: true, view: true, frame: 'dark', cols: o.w > 1.8 ? 4 : 3, rows: o.w > 1.8 ? 4 : 3, flowers: o.w > 1.8 ? 0 : 4 });
    s.timber(W, [[-a, 0.12, a, 0.12], [-a, H - 0.1, a, H - 0.1], [-a + 0.1, 0, -a + 0.1, H], [a - 0.1, 0, a - 0.1, H]], 0.24); for (let u = -a; u <= a; u += 0.42) if (!holes[name].some((o) => o.y < 0.8 && Math.abs(u - o.u) < o.w / 2)) s.panel(u % 0.84 < 0.42 ? 'dark' : 'plank', W, [[u, 0.2], [Math.min(a, u + 0.42), 0.2], [Math.min(a, u + 0.42), 0.68], [u, 0.68]], 0.015); s.bar('dark', W, [-a, 0.7], [a, 0.7], 0.08, 0.04);
  }
  s.timber(back, [[-3.7, 0, -3.7, H], [3.7, 0, 3.7, H]], 0.2); s.timber(left, [[-1.55, 0, -1.55, H], [1.55, 0, 1.55, H]], 0.2); s.timber(right, [[0.75, 0, 0.75, H]], 0.2);
  // carpets in the department's colour
  const rug = (x0, x1, z0, z1, y = 0.012) => s.face(flat('#eadcb8'), [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]).face(flat(colour), [x0 + 0.1, y + 0.004, z1 - 0.1], [x1 - 0.1, y + 0.004, z1 - 0.1], [x1 - 0.1, y + 0.004, z0 + 0.1], [x0 + 0.1, y + 0.004, z0 + 0.1]).face(flat('#eadcb8', { ink: 0.4 }), [x0 + 0.22, y + 0.008, z1 - 0.22], [x1 - 0.22, y + 0.008, z1 - 0.22], [x1 - 0.22, y + 0.008, z0 + 0.22], [x0 + 0.22, y + 0.008, z0 + 0.22]).face(flat(colour, { ink: 0 }), [x0 + 0.28, y + 0.012, z1 - 0.28], [x1 - 0.28, y + 0.012, z1 - 0.28], [x1 - 0.28, y + 0.012, z0 + 0.28], [x0 + 0.28, y + 0.012, z0 + 0.28]);
  rug(-0.62, 0.62, -3.9, 4.4); rug(-6.5, -3.2, 2.5, 4.9);
  // sunlight through the windows
  for (const u of [-3.1, 0, 3.1]) s.face(flat('#ffeeb8', { see: 0.2, ink: 0 }), [-X + 0.7, 0.03, -u + 0.5], [-X + 2.6, 0.03, -u + 1.1], [-X + 2.6, 0.03, -u - 0.1], [-X + 0.7, 0.03, -u - 0.7]);

  // desks
  const show = Math.max(4, Math.min(SPOTS.length, people)); const seats = SPOTS.slice(0, show).map(([x, z, t], i) => desk(s, x, z, t, i + floor, i < people)); s.at(0, 0);
  // the corner to take a break: sofa, table, coffee
  s.box(flat('#c98a6a'), -6.4, -4.2, 0.12, 0.42, 4.35, 5.1).box(flat('#b97858'), -6.4, -4.2, 0.42, 0.86, 5.0, 5.25).box(flat('#b97858'), -6.55, -6.35, 0.12, 0.62, 4.35, 5.25).box(flat('#b97858'), -4.25, -4.05, 0.12, 0.62, 4.35, 5.25); for (const [x, c] of [[-6.0, '#e9b44c'], [-4.6, colour]]) s.round(ball, c, [x, 0.58, 4.95], { size: [0.2, 0.18, 0.1], turn: [-0.3, 0, 0] }); s.block(-6.6, -4.0, 4.3, 5.4);
  s.round(cyl(0.5, 0.5, 0.05, 24), '#b37d47', [-5.3, 0.44, 3.45]); for (const a of [0.5, 2.6, 4.7]) s.beam('dark', [-5.3 + Math.sin(a) * 0.3, 0, 3.45 + Math.cos(a) * 0.3], [-5.3 + Math.sin(a) * 0.2, 0.43, 3.45 + Math.cos(a) * 0.2], 0.05); s.round(cyl(0.05, 0.04, 0.08), '#f4ecdc', [-5.15, 0.51, 3.4]).round(cyl(0.05, 0.04, 0.08), '#c9714f', [-5.5, 0.51, 3.55]); s.post(-5.3, 3.45, 0.5);
  s.box('dark', -3.55, -2.35, 0, 0.92, 4.95, 5.5).box('plank', -3.6, -2.3, 0.92, 0.98, 4.9, 5.55).box(flat('#8c8f92'), -3.3, -2.95, 0.98, 1.42, 5.0, 5.35).round(cyl(0.07, 0.06, 0.13), '#5a3a28', [-3.12, 1.05, 4.96]); for (let i = 0; i < 3; i++) s.round(cyl(0.045, 0.038, 0.08), ['#f4ecdc', '#7eb7c9', '#c9714f'][i], [-2.75 + i * 0.14, 1.02, 5.1]); s.block(-3.6, -2.3, 4.9, 5.6);
  // plants, shelves, notes, lamps
  for (const [x, z, k, size] of [[-6.6, -4.9, 'palm', 1.9], [3.9, -4.95, 'palm', 1.4], [-3.5, -5.1, 'bush', 1.15], [-6.7, 1.75, 'palm', 1.4], [6.7, 1.9, 'bush', 1.3], [2.0, 5.1, 'palm', 1.5]]) s.pot(x, z, k, 0, size);
  for (const y of [2.72, 3.12]) shelf(s, left, y > 3 ? -1.55 : 1.55, y, 1.3, 11 + floor + Math.round(y * 10)); shelf(s, right, 0.75, 2.85, 1.5, 23 + floor); shelf(s, front, -2.6, 2.5, 1.7, 5 + floor); notes(s, right, -3.05, 1.25, 1.35, 0.95, 7 + floor); notes(s, front, 2.6, 1.3, 1.3, 1.0, 9 + floor);
  for (const [W, u] of [[back, -3.7], [back, 3.7], [left, -1.55], [left, 1.55], [right, 0.75]]) s.lamp(W, u, 2.15);
  for (const [x, z] of [[-3.3, -1.1], [3.3, -1.1], [0, 1.9]]) { s.beam('dark', [x, H - 0.2, z], [x, 2.98, z], 0.025); s.round(new THREE.ConeGeometry(0.3, 0.22, 16), colour, [x, 2.9, z]).round(ball, '#ffe9a0', [x, 2.8, z], { size: 0.09 }); s.lamps.push(V(x, 2.78, z)); }
  for (const [x, z] of [[-6.5, -1.6], [6.5, -2.2], [-1.6, 5.1]]) { s.beam('straw', [x, H, z], [x, 2.75, z], 0.02); s.round(cyl(0.17, 0.11, 0.2), '#c26f48', [x, 2.68, z]); for (let i = 0; i < 7; i++) { const a = i * 0.9; s.blob(i % 2 ? '#6d9447' : '#7fa653', [x + Math.sin(a) * 0.18, 2.72 - (i % 3) * 0.16, z + Math.cos(a) * 0.18], [0.13, 0.17, 0.13]); } }
  for (let i = 0; i < 15; i++) { const x = -3.4 + i * 0.486; const y = 3.18 - Math.abs(Math.sin((i / 14) * PI * 2)) * 0.17; s.round(ball, '#ffdf7c', [x, y, -Z + 0.22], { size: 0.045 }); if (i) { const b = x - 0.486; s.beam(flat('#4b4038'), [b, 3.22 - Math.abs(Math.sin(((i - 1) / 14) * PI * 2)) * 0.17, -Z + 0.22], [x, y + 0.04, -Z + 0.22], 0.014); } }
  (EXTRA[department] || (() => {}))(s); s.at(0, 0);

  // the big board in the middle of the back wall
  const b = { x0: -1.75, x1: 1.75, y0: 1.1, y1: 2.95 }; s.box('dark', b.x0 - 0.1, b.x1 + 0.1, b.y0 - 0.1, b.y1 + 0.1, -Z, -Z + 0.08, { bottom: true }); const board = makeScreen({ w: 512, h: 271, big: true }); const z = -Z + 0.09; const boardGlass = glass(board.map, [V(b.x0, b.y1, z), V(b.x1, b.y1, z), V(b.x1, b.y0, z), V(b.x0, b.y0, z)]); group.add(boardGlass);
  // the wall where the cables from other floors arrive
  const wires = {}; if (sockets.length) { const w = 1.2; const u = 2.85; const y1 = 2.75; s.box('dark', u - w / 2, u + w / 2, 0.95, y1, -Z, -Z + 0.07, { bottom: true }); sockets.slice(0, 8).forEach((id, i) => { const x = u - 0.28 + (i % 2) * 0.56; const y = y1 - 0.28 - Math.floor(i / 2) * 0.43; s.round(cyl(0.085, 0.085, 0.05), '#e0ab45', [x, y, -Z + 0.1], { turn: [PI / 2, 0, 0] }); wires[id] = V(x, y, -Z + 0.14); }); }
  // the lift, in the right wall, and on the ground floor the door to the square
  const lift = -4.1; s.box('dark', X - 0.12, X, 0, 2.55, -lift - 0.95, -lift + 0.95); for (const k of [-1, 1]) s.panel(flat('#c98f3c'), right, k < 0 ? [[lift - 0.72, 0.03], [lift - 0.02, 0.03], [lift - 0.02, 2.15], [lift - 0.72, 2.15]] : [[lift + 0.02, 0.03], [lift + 0.72, 0.03], [lift + 0.72, 2.15], [lift + 0.02, 2.15]], 0.14);
  for (const k of [-0.37, 0.37]) for (let i = 0; i < 4; i++) s.beam(flat('#8a5f2c'), right(lift + k - 0.24 + i * 0.16, 0.2, 0.15), right(lift + k - 0.24 + i * 0.16, 2.0, 0.15), 0.025); s.round(ball, '#ffe08a', right(lift + 0.86, 1.2, 0.15), { size: 0.045 });
  doors.push({ id: 'lift', kind: 'lift', step: V(X - 0.75, 0, lift), front: V(X - 1.5, 0, lift), out: -PI / 2, sign: V(X - 0.2, 2.45, lift), middle: V(X, 0, lift) });
  if (!floor) { s.door(front, 0, 1.4, 2.3); s.lamp(front, -1.1, 1.9).lamp(front, 1.1, 1.9); rug(-0.75, 0.75, 4.55, 5.35, 0.03); doors.push({ id: 'out', kind: 'out', step: V(0, 0, Z - 0.55), front: V(0, 0, Z - 1.4), out: PI, sign: V(0, 2.55, Z - 0.2), middle: V(0, 0, Z) }); } else { s.window(front, 0, 1.05, 1.5, 1.6, { arch: true, lit: true, cols: 3, rows: 3 }); s.box('plank', -0.9, 0.9, 0.3, 0.42, 4.95, 5.4); s.box('dark', -0.85, -0.7, 0, 0.3, 5, 5.35).box('dark', 0.7, 0.85, 0, 0.3, 5, 5.35); s.block(-0.95, 0.95, 4.9, 5.6); }
  group.add(s.finish()); things.push(...s.things);

  // what you see through the windows: sky, meadow and trees, lower when you are higher up
  const down = -floor * STOREY; const dome = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), sky()); dome.frustumCulled = false; dome.renderOrder = -1; group.add(dome); const land = new Site(); land.rough = true; land.at(0, 0, 0, down - 0.4).face(flat('#93b356', { ink: 0 }), [-90, 0, 90], [90, 0, 90], [90, 0, -90], [-90, 0, -90]);
  for (let i = 0; i < 46; i++) { const a = rnd() * PI * 2; const r = 11.5 + rnd() ** 1.6 * 30; land.tree(Math.sin(a) * r * 1.1, Math.cos(a) * r, 1 + rnd() * 0.9, [0, 1, 0, 2, 3][Math.floor(rnd() * 5)]); } group.add(land.finish());

  const lights = motes(s.lamps.map((at) => ({ at, kind: 2, t: 0 }))); group.add(lights); group.traverse((o) => { o.matrixAutoUpdate = false; });
  const sofa = [-5.85, -5.3, -4.75].map((x) => ({ shared: true, pos: V(x, 0, 4.62), yaw: PI, pose: 'sit', sit: 0.3 })); const stand = [[-2.95, 4.4, 0, 'drink', 'cup'], [6.0, 0.9, PI / 2, 'read', 'book'], [-6.0, -4.0, PI, 'drink', 'cup']].map(([x, zz, yaw, pose, carry]) => ({ shared: true, pos: V(x, 0, zz), yaw, pose, carry }));
  const e = 0.25; return { group, things, doors, seats: [], desks: seats, rest: [...sofa, ...stand], smoke: {}, lights, board, boardGlass, wires, big: BIG, start: { pos: floor ? V(X - 1.5, 0, lift) : V(0, 0, 3.6), yaw: floor ? PI / 2 : 0 }, meet: V(2.6, 0, 3.2), sides: [V(-1, 0, 2.6), V(1, 0, 2.6), V(0, 0, 2.2), V(-1.9, 0, 2.7), V(1.9, 0, 2.7)], inside: true,
    floor: [[-X + e, -Z + e], [X - e, -Z + e], [X - e, Z - e], [-X + e, Z - e]].map(([x, zz]) => ({ x, z: zz })), drop() { group.traverse((o) => { o.geometry?.dispose(); }); board.drop(); } };
}
