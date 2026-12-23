// The heads of the village people: round skulls, combed hair, hats, glasses and beards, all modelled, so a head looks right from every side.
// The faces are drawn like in the pictures and change: people blink, smile and talk.
import * as THREE from 'three';
import { paint } from './room.js';

const INK = '#4a2d20'; const TAU = Math.PI * 2;
const [RX, RY, RZ] = [0.212, 0.208, 0.196]; const MID = 0.225; // half sizes of the skull, and how high its middle is above the neck
const SIZE = 1.13;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const mix = (a, b, t) => a + (b - a) * t; const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tone = (hex, by) => { const c = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); return `rgb(${[c.r, c.g, c.b].map((v) => Math.round(255 * clamp(by > 0 ? mix(v, 1, by) : v * (1 + by), 0, 1))).join(',')})`; };

const BROWN = '#7a5233'; const DARK = '#4b3a30'; const CHESTNUT = '#6b4230';
// cut: how the hair ends in front, at the ears and behind (metres above the middle of the skull). tips: how pointed. bob: hair that hangs straight down
const SHORT = { front: 0.055, ear: -0.015, back: -0.12, tips: 0.045, locks: 15, thick: 0.034 }; const LONG = { front: 0.05, ear: -0.17, back: -0.19, tips: 0.035, locks: 15, thick: 0.034, bob: 1 };
const LOOKS = {
  'office-0': { hair: DARK, cut: SHORT, eyes: 'happy', mouth: 'laugh', tufts: 2 }, 'office-1': { hair: BROWN, cut: { ...LONG, front: 0.075, sweep: 1 }, eyes: 'happy', mouth: 'laugh' },
  'office-2': { hair: BROWN, cut: SHORT, eyes: 'small', mouth: 'open', glasses: 'square', tufts: 3 }, 'office-3': { hair: DARK, cut: { ...SHORT, front: 0.04 }, eyes: 'oval', mouth: 'smile', tufts: 2 }, 'office-4': { hair: '#80583c', cut: LONG, eyes: 'oval', mouth: 'smile' },
  'bakery-0': { hair: CHESTNUT, cut: { ...SHORT, front: 0.035 }, eyes: 'oval', mouth: 'smile', hat: 'cap' }, 'bakery-1': { hair: BROWN, cut: { ...SHORT, front: 0.035 }, eyes: 'oval', mouth: 'open', hat: 'chef' },
  'bakery-2': { hair: CHESTNUT, cut: { ...SHORT, front: 0.08, sweep: 1, tips: 0.02, back: -0.14 }, eyes: 'oval', mouth: 'smile', tail: 'side' }, 'bakery-3': { hair: BROWN, cut: SHORT, eyes: 'happy', mouth: 'laugh', tufts: 2 },
  'green-0': { hair: CHESTNUT, cut: { ...LONG, front: 0.03 }, eyes: 'big', mouth: 'laugh', hat: 'straw' }, 'green-1': { hair: '#d6d5cf', cut: { ...SHORT, ear: -0.05, bald: true }, eyes: 'small', mouth: 'none', glasses: 'round', beard: '#eeece4', brows: '#d6d5cf' },
  'green-2': { hair: '#6f4c2a', cut: { ...SHORT, front: 0.045, tips: 0.06 }, eyes: 'big', mouth: 'smile', tufts: 3, skin: '#eab786' }, 'green-3': { hair: BROWN, cut: LONG, eyes: 'big', mouth: 'laugh' },
  'station-0': { hair: '#573725', cut: { ...SHORT, front: 0.09, tips: 0.02 }, eyes: 'big', mouth: 'laugh', hat: 'guard' }, 'station-1': { hair: '#8a5a32', cut: { ...SHORT, tips: 0.06 }, eyes: 'big', mouth: 'open', tufts: 3 },
  'station-2': { hair: BROWN, cut: { ...LONG, front: 0.06, ear: -0.14 }, eyes: 'big', mouth: 'laugh' }, 'station-3': { hair: '#c9cace', cut: { ...SHORT, front: 0.12, tips: 0.02 }, eyes: 'happy', mouth: 'none', hat: 'guard', moustache: '#e4e2dc', brows: '#b9b8b6' },
  'station-4': { hair: '#7d4a2c', cut: { ...LONG, front: 0.085, sweep: 1, back: -0.24 }, eyes: 'happy', mouth: 'open' }, 'station-5': { hair: DARK, cut: { ...SHORT, front: 0.075 }, eyes: 'happy', mouth: 'open', tufts: 2 },
  'tower-0': { hair: BROWN, cut: { ...SHORT, front: 0.08, sweep: 1, tips: 0.02, back: -0.15 }, eyes: 'big', mouth: 'open', tail: 'braid' }, 'tower-1': { hair: '#6b4d30', cut: { ...SHORT, locks: 19 }, eyes: 'small', mouth: 'smile', glasses: 'round', tufts: 3 },
  'tower-2': { hair: BROWN, cut: { ...SHORT, front: 0.035 }, eyes: 'big', mouth: 'laugh', hat: 'wizard' },
  'x-office-front': { hair: '#4a342b', cut: { front: 0.1, ear: 0.0, back: -0.13, tips: 0.012, locks: 26, thick: 0.05, curls: true }, eyes: 'big', mouth: 'smile', glasses: 'round', skin: '#9a6243' },
  'x-baker-front': { hair: '#6a452f', cut: { ...LONG, front: 0.04 }, eyes: 'big', mouth: 'smile', hat: 'scarf', skin: '#c98d5e' }, 'x-botanist-front': { hair: '#453a36', cut: { ...LONG, front: 0.045, ear: -0.15, back: -0.17 }, eyes: 'big', mouth: 'smile', hat: 'straw', ribbon: '#6f8f4a' },
};
export const FACES = Object.keys(LOOKS);

// ---------- shapes ----------
const skullAt = (x, y, z) => { // a direction on the unit ball becomes a point of the skull: full cheeks and a small chin
  const low = Math.max(0, -y); const t = 1 - 0.2 * low * low; const cheek = 1 + 0.045 * Math.exp(-((y + 0.3) ** 2) / 0.05); return [x * RX * t * cheek, y * RY * (1 + 0.03 * low), z * RZ * t * (z > 0 ? 1.02 : 1)];
};
let skullShape = null;
function skull() {
  if (skullShape) return skullShape; const g = new THREE.SphereGeometry(1, 44, 32); const p = g.attributes.position; const u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const front = p.getZ(i) > 0.02; const q = skullAt(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...q); u.setXY(i, front ? 0.5 + q[0] / 0.48 : 0.01, front ? 0.5 + q[1] / 0.48 : 0.01); }
  g.computeVertexNormals(); return (skullShape = g);
}

/** Hair as one combed shell around the skull. Every lock has its own tip and a rounded back. */
function combed(cut) {
  const { front, ear, back, tips, locks, thick, bob = 0, sweep = 0, bald, curls } = cut; const NA = locks * 8; const NB = 20; const pos = []; const uv = []; const idx = [];
  for (let i = 0; i <= NA; i++) {
    const th = (i / NA) * TAU - Math.PI; const a = Math.abs(th); const w = ((th / TAU) * locks + 200.5) % 1; const lean = sweep ? 0.75 : th < -0.25 ? 0.7 : 0.3; // hair falls away from the parting
    const tip = w < lean ? w / lean : (1 - w) / (1 - lean); const number = Math.floor((th / TAU) * locks + 200.5); const own = 0.75 + 0.5 * Math.abs(Math.sin(number * 7.3));
    let end = a < 1.15 ? mix(front + (sweep ? 0.035 * Math.cos(th + 0.5) : 0), front - 0.02, ease(0.5, 1.15, a)) : mix(ear, back, ease(1.55, 2.1, a)); end = mix(end, a < 1.15 ? mix(front - 0.02, ear, ease(0.95, 1.2, a)) : end, ease(0.95, 1.15, a));
    end -= tips * own * tip * (curls ? 1 : 1); const start = bald ? mix(0.2, 0.13, ease(1.0, 1.5, a)) : RY + thick; const skip = bald && a < 1.12; if (skip) end = start - 0.001;
    const span = start - end; const round = Math.sin(Math.PI * w);
    for (let j = 0; j <= NB + 2; j++) {
      const v = Math.min(1, j / NB); const top = RY + thick; const y = bald ? start - span * v : end + span * (0.5 + 0.5 * Math.cos(Math.PI * v)) * 1; const yy = bald ? y : mix(top * Math.cos(Math.acos(clamp(end / top, -1, 1)) * v), y, bob * ease(0.55, 1, v)); // even steps over the crown
      const Y = j > NB ? yy + 0.012 * (j - NB) : yy; let h = Math.sqrt(Math.max(0, 1 - (Y / top) ** 2)); if (Y < 0) h = mix(h, 1.02 - 1.6 * Math.max(0, -Y - 0.1) ** 1.4, bob); const low = Y < -0.05 ? 1 - 0.55 * (1 - bob) * ease(0.05, 0.2, -Y) * 0.3 : 1;
      let r = 1; if (curls) r += 0.03 * Math.sin(th * 13 + Math.cos(Y * 60) * 1.5) * Math.sin(Y * 62 + th * 3) + 0.012; else r += 0.035 * round * ease(0.25, 1, v) - 0.012;
      let X = Math.sin(th) * h * low * (RX + thick) * r; let Z = Math.cos(th) * h * low * (RZ + thick * 1.05) * r; if (Z < 0) Z *= 1.05;
      if (bald && !j) { X *= 0.84; Z *= 0.84; } if (j > NB) { const s = Math.min(0.99, 0.86 - (j - NB - 1) * 0.12); X *= s; Z *= s; } // the edge folds back to the head
      pos.push(X, Y, Z); uv.push(i / NA, 1 - v);
    }
  }
  const n = NB + 3; for (let i = 0; i < NA; i++) { if (bald && Math.abs(((i + 0.5) / NA) * TAU - Math.PI) < 1.12) continue; for (let j = 0; j < n - 1; j++) { const a = i * n + j; const b = a + n; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < n; j++) { const q = [N.getX(j) + N.getX(NA * n + j), N.getY(j) + N.getY(NA * n + j), N.getZ(j) + N.getZ(NA * n + j)]; const l = Math.hypot(...q) || 1; for (const k of [j, NA * n + j]) N.setXYZ(k, q[0] / l, q[1] / l, q[2] / l); if (!bald && !j) for (let i = 0; i <= NA; i++) N.setXYZ(i * n, 0, 1, 0); }
  return g;
}

/** A soft lock of hair along a bent line, thin at its end. */
export function lock(points, thick, flat = 1, blunt = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); const N = 12; const M = 9; const f = curve.computeFrenetFrames(N, false); const pos = []; const idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N; const c = curve.getPoint(t); const r = thick * Math.max(0.02, Math.sqrt(Math.max(0, 1 - (blunt ? (2 * t - 1) ** 4 : t ** 1.6))) * (blunt ? 1 : 1)); for (let j = 0; j <= M; j++) { const a = (j / M) * TAU; const q = c.clone().addScaledVector(f.normals[i], Math.cos(a) * r).addScaledVector(f.binormals[i], Math.sin(a) * r * flat); pos.push(q.x, q.y, q.z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; const b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= N; i++) { const a = i * (M + 1); const b = a + M; const q = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); }
  return g;
}

/** Many small coloured shapes as one, with one ink line around them all. */
export class Clump {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, colour, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size)); const nm = new THREE.Matrix3().getNormalMatrix(m);
    const c = new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace); const P = g.attributes.position; const N = g.attributes.normal; const base = this.p.length / 3; const v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) this.i.push(base + i); else for (let i = 0; i < P.count; i++) this.i.push(base + i); return this;
  }
  mesh(outline, parent = new THREE.Group()) {
    if (!this.p.length) return parent; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    parent.add(new THREE.Mesh(g, coloured)); if (outline) parent.add(new THREE.Mesh(g, outline)); return parent;
  }
}
const coloured = paint('#ffffff', { tones: true });

// ---------- painting ----------
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
const asMap = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };

function face(look, state) { // state: open, shut (blinking), talk
  const { eyes, mouth, skin = '#f6cda2', brows, hair } = look; const [c, g] = sheet(512, 512); g.fillStyle = skin; g.fillRect(0, 0, 512, 512); const dark = skin !== '#f6cda2' && skin !== '#eab786';
  const X = (m) => 256 + (m / 0.48) * 512; const Y = (m) => 256 - (m / 0.48) * 512; const oval = (x, y, a, b, fill) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = fill; g.fill(); };
  for (const s of [-1, 1]) { const b = g.createRadialGradient(X(s * 0.112), Y(-0.088), 2, X(s * 0.112), Y(-0.088), 42); b.addColorStop(0, dark ? 'rgba(190,80,50,.42)' : 'rgba(240,120,90,.62)'); b.addColorStop(1, 'rgba(240,120,90,0)'); g.fillStyle = b; g.fillRect(0, 0, 512, 512); }
  const ink = '#33201a'; const line = (w, colour = ink) => { g.lineWidth = w; g.strokeStyle = colour; };
  for (const s of [-1, 1]) {
    const x = X(s * 0.081); const y = Y(-0.036); const kind = state === 'shut' && eyes !== 'happy' ? 'shut' : eyes;
    if (kind === 'happy') { line(10); g.beginPath(); g.moveTo(x - 31, y + 14); g.quadraticCurveTo(x, y - 32, x + 31, y + 14); g.stroke(); } else if (kind === 'shut') { line(8); g.beginPath(); g.moveTo(x - 22, y + 6); g.quadraticCurveTo(x, y + 18, x + 22, y + 6); g.stroke(); } else if (kind === 'oval') { oval(x, y, 18, 36, ink); oval(x - 5, y - 15, 7, 10, '#fff'); } else {
      const k = kind === 'small' ? 1 : 1.3; oval(x, y + 1, 27 * k, 31 * k, '#fffaf2'); oval(x + s * -3, y + 1, 20 * k, 29 * k, ink); oval(x + s * -3, y + 12 * k, 13 * k, 13 * k, dark ? '#6b3d20' : '#7a4a2a'); oval(x - 9 * k, y - 11 * k, 7 * k, 9 * k, '#fff'); oval(x + 6 * k, y + 13 * k, 4 * k, 4 * k, '#fff'); line(7 * k); g.beginPath(); g.moveTo(x - 27 * k, y - 14 * k); g.quadraticCurveTo(x, y - 41 * k, x + 27 * k, y - 14 * k); g.stroke();
    }
    line(brows ? 13 : 8, brows || tone(hair, -0.25)); g.beginPath(); g.moveTo(x - 22, y - 56 + (s > 0 ? 0 : 5)); g.quadraticCurveTo(x, y - 68, x + 22, y - 56 + (s > 0 ? 5 : 0)); g.stroke();
  }
  line(5, dark ? '#6b3a24' : '#c98258'); g.beginPath(); g.moveTo(250, Y(-0.071)); g.quadraticCurveTo(256, Y(-0.076), 262, Y(-0.071)); g.stroke();
  const my = Y(-0.108); const talk = state === 'talk'; const kind = mouth === 'none' ? 'none' : talk ? (mouth === 'smile' ? 'open' : 'smile') : mouth;
  if (kind === 'smile') { line(6); g.beginPath(); g.moveTo(230, my); g.quadraticCurveTo(256, my + 19, 282, my); g.stroke(); } else if (kind !== 'none') {
    const [a, b] = kind === 'laugh' ? [38, 44] : [24, 32]; const m = new Path2D(); m.moveTo(256 - a, my - 8); m.quadraticCurveTo(256, my, 256 + a, my - 8); m.bezierCurveTo(256 + a, my + b * 0.8, 256 + a * 0.45, my + b, 256, my + b); m.bezierCurveTo(256 - a * 0.45, my + b, 256 - a, my + b * 0.8, 256 - a, my - 8); g.fillStyle = '#9c3b33'; g.fill(m); g.save(); g.clip(m); oval(256, my + b, a * 0.75, b * 0.45, '#ec8f7c'); g.restore(); line(6); g.stroke(m);
  }
  return asMap(c);
}
const faces = new Map(); const faceOf = (name, state) => { const key = `${name}|${state}`; if (!faces.has(key)) faces.set(key, paint('#ffffff', { map: face(LOOKS[name], state) })); return faces.get(key); };

function strands({ hair, cut }) { // combed lines, a shine around the head and darker gaps between the locks
  const [c, g] = sheet(1024, 256); g.fillStyle = hair; g.fillRect(0, 0, 1024, 256); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const fade = g.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, 'rgba(255,235,200,.06)'); fade.addColorStop(0.7, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(40,15,10,.28)'); g.fillStyle = fade; g.fillRect(0, 0, 1024, 256);
  if (cut.curls) { for (let i = 0; i < 520; i++) { const x = rnd() * 1024; const y = 20 + rnd() * 230; g.beginPath(); g.arc(x, y, 5 + rnd() * 5, rnd() * 6, rnd() * 6 + 2.6); g.strokeStyle = rnd() < 0.35 ? tone(hair, 0.16) : tone(hair, -0.3); g.lineWidth = 2; g.stroke(); } return asMap(c); }
  for (let i = 0; i < 260; i++) { const x = rnd() * 1024; const y = 60 + rnd() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 8, y + 30 + rnd() * 80); g.strokeStyle = rnd() < 0.5 ? tone(hair, 0.09) : tone(hair, -0.18); g.lineWidth = 1 + rnd() * 2; g.globalAlpha = 0.7; g.stroke(); } g.globalAlpha = 1;
  const step = 1024 / cut.locks; for (let i = 0; i <= cut.locks; i++) { const x = i * step; g.beginPath(); g.moveTo(x, 128 + (i % 3) * 14); g.quadraticCurveTo(x + 3, 200, x, 256); g.strokeStyle = tone(hair, -0.45); g.lineWidth = 4; g.stroke(); for (let j = 0; j < 3; j++) { const a = x + step * (0.22 + j * 0.24); const y = 92 + Math.sin(i * 2.4 + j) * 9; g.beginPath(); g.moveTo(a, y); g.lineTo(a + 1, y + 16 + (j === 1 ? 12 : 0)); g.strokeStyle = tone(hair, 0.42); g.globalAlpha = 0.75; g.lineWidth = 5; g.stroke(); g.globalAlpha = 1; } }
  return asMap(c);
}
const hairs = new Map(); function hairOf(name) { if (!hairs.has(name)) { const l = LOOKS[name]; hairs.set(name, [combed(l.cut), paint('#ffffff', { map: strands(l) })]); } return hairs.get(name); }

function star(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2; const d = i % 2 ? r * 0.45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: false }); }
const turned = (list, n = 32) => new THREE.LatheGeometry(new THREE.SplineCurve(list.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y))).getPoints(list.length * 5), n);
const ball = new THREE.SphereGeometry(1, 20, 14);

const HATS = { // everything is placed around the middle of the skull
  chef(k) { k.add(turned([[0.0, 0.05], [0.236, 0.05], [0.244, 0.075], [0.243, 0.19], [0.0, 0.2]]), '#f1f1f2'); k.add(ball, '#fbfbfb', { at: [0, 0.27, -0.01], size: [0.24, 0.12, 0.23] }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.add(ball, i % 2 ? '#fbfbfb' : '#f3f3f5', { at: [Math.sin(a) * 0.185, 0.245 + (i % 3) * 0.012, Math.cos(a) * 0.175], size: [0.098, 0.088, 0.098] }); } return 0.42; },
  cap(k) { k.add(turned([[0.0, 0.06], [0.238, 0.06], [0.25, 0.085], [0.244, 0.115], [0.0, 0.12]]), '#d8cba9'); k.add(ball, '#eee4c9', { at: [0.02, 0.165, -0.035], turn: [-0.18, 0, -0.16], size: [0.275, 0.105, 0.27] }); k.add(ball, '#eee4c9', { at: [0.02, 0.268, -0.05], size: 0.018 }); return 0.31; },
  straw(k, look) { const s = { turn: [-0.1, 0, 0], at: [0, 0.01, -0.01] }; k.add(turned([[0.2, 0.085], [0.3, 0.088], [0.385, 0.066], [0.4, 0.074], [0.388, 0.09], [0.3, 0.108], [0.2, 0.112]], 40), '#e2b45c', s); for (const r of [0.28, 0.33, 0.37]) k.add(new THREE.TorusGeometry(r, 0.0035, 5, 48), '#c18f3e', { at: [0, r > 0.35 ? 0.098 : 0.114, 0], turn: [Math.PI / 2 - 0.1, 0, 0] }); k.add(turned([[0.0, 0.29], [0.1, 0.286], [0.175, 0.262], [0.216, 0.2], [0.238, 0.1], [0.0, 0.09]].reverse()), '#ecc36e', s); k.add(turned([[0.0, 0.1], [0.243, 0.1], [0.236, 0.145], [0.0, 0.15]]), look.ribbon || '#9a4a3a', s); return 0.32; },
  guard(k) { const s = { turn: [-0.05, 0, 0] }; k.add(turned([[0.0, 0.08], [0.24, 0.08], [0.243, 0.15], [0.0, 0.15]]), '#3a4256', s); k.add(turned([[0.0, 0.125], [0.247, 0.125], [0.249, 0.143], [0.0, 0.143]]), '#e0ab45', s); k.add(turned([[0.0, 0.14], [0.24, 0.146], [0.285, 0.2], [0.29, 0.222], [0.26, 0.25], [0.12, 0.27], [0.0, 0.272]], 36), '#3a4256', s); const v = new THREE.CylinderGeometry(0.205, 0.215, 0.014, 30, 1, false, -1.35, 2.7); k.add(v, '#262b38', { at: [0, 0.082, 0.082], turn: [0.24, 0, 0], size: [1.04, 1.2, 1.1] }); k.add(ball, '#e8b54c', { at: [0, 0.19, 0.277], size: [0.032, 0.03, 0.014] }); for (const x of [-1, 1]) k.add(ball, '#d99f38', { at: [x * 0.034, 0.183, 0.272], size: [0.022, 0.018, 0.012] }); return 0.3; },
  wizard(k) { const blue = '#3f5da6'; const s = { turn: [-0.12, 0, 0.05], at: [0, 0, -0.01] }; k.add(turned([[0.18, 0.082], [0.3, 0.085], [0.385, 0.055], [0.4, 0.066], [0.385, 0.082], [0.3, 0.106], [0.18, 0.115]], 40), blue, s); k.add(lock([[0, 0.08, 0], [0, 0.2, -0.01], [0.01, 0.33, -0.03], [0.05, 0.44, -0.08], [0.13, 0.5, -0.13], [0.2, 0.47, -0.16]], 0.236), blue, s); k.add(turned([[0.0, 0.1], [0.24, 0.1], [0.226, 0.148], [0.0, 0.15]]), '#dba845', s); k.add(star(0.045), '#f5cf5c', { at: [0.215, 0.43, -0.17] }); for (const [a, y, r] of [[0.3, 0.2, 0.2], [-0.6, 0.25, 0.175], [1.5, 0.22, 0.19], [2.8, 0.24, 0.185], [-2, 0.19, 0.2], [0.1, 0.31, 0.12]]) k.add(star(0.02), '#f5d778', { at: [Math.sin(a) * r, y, Math.cos(a) * r - 0.012], turn: [0, a, 0] }); return 0.5; },
  scarf(k) { const f = combed({ front: 0.1, ear: 0.06, back: -0.1, tips: 0, locks: 12, thick: 0.045 }); k.add(f, '#f0e6cf'); k.add(ball, '#f0e6cf', { at: [0, -0.07, -0.245], size: [0.034, 0.03, 0.026] }); for (const x of [-1, 1]) k.add(lock([[0, -0.07, -0.25], [x * 0.05, -0.12, -0.265], [x * 0.075, -0.19, -0.255]], 0.034, 0.45), '#e4d8bc'); return 0.26; },
};

const outline = paint(INK, { shell: 0.0075 }); const line = paint(INK, { shell: 0.004 });

/** Builds a head on `parent` (the neck). Returns how high and wide it is and lets the face change. */
export function makeHead(name, parent) {
  const key = LOOKS[name] ? name : 'x-office-front'; const look = LOOKS[key]; const { skin = '#f6cda2', cut, hair, hat, glasses, beard, moustache, tail, tufts = 0 } = look; const g = new THREE.Group(); g.position.y = MID * SIZE; g.scale.setScalar(SIZE); parent.add(g);
  const front = new THREE.Mesh(skull(), faceOf(key, 'open')); g.add(front, new THREE.Mesh(skull(), outline)); const [shape, comb] = hairOf(key); g.add(new THREE.Mesh(shape, comb), new THREE.Mesh(shape, outline));
  const k = new Clump(); const fine = new Clump(); let high = RY + cut.thick;
  for (const s of [-1, 1]) if (!cut.bob || cut.ear > -0.1) { k.add(ball, skin, { at: [s * (RX + 0.012), -0.045, 0.012], turn: [0, s * 0.35, s * -0.12], size: [0.026, 0.046, 0.036] }); fine.add(ball, tone(skin, -0.16), { at: [s * (RX + 0.03), -0.045, 0.024], size: [0.009, 0.024, 0.017] }); }
  const T = high - 0.022; [[0.02, -0.04, 0.05, 0.05, 0.06], [-0.05, -0.02, -0.05, 0.035, 0.07], [0.07, -0.06, 0.06, 0.02, -0.02]].slice(0, tufts).forEach(([x, z, dx, up, dz]) => { if (!hat) k.add(lock([[x, T - 0.02, z], [x + dx * 0.3, T + up * 0.7, z + dz * 0.4], [x + dx, T + up, z + dz]], 0.026, 0.6), hair); });
  if (tail === 'side') { k.add(ball, '#b8483c', { at: [-0.13, -0.13, -0.165], size: 0.026 }); k.add(lock([[-0.13, -0.13, -0.17], [-0.2, -0.16, -0.2], [-0.23, -0.23, -0.17], [-0.2, -0.3, -0.14]], 0.05), hair); }
  if (tail === 'braid') { [[0.05, 0.12, -0.13, -0.175], [0.044, 0.155, -0.19, -0.16], [0.038, 0.17, -0.245, -0.135], [0.03, 0.172, -0.29, -0.11]].forEach(([r, x, y, z]) => k.add(ball, hair, { at: [-x, y, z], size: [r, r * 0.86, r] })); k.add(ball, '#b8483c', { at: [-0.17, -0.318, -0.1], size: 0.018 }); k.add(lock([[-0.17, -0.32, -0.1], [-0.172, -0.35, -0.095], [-0.165, -0.38, -0.09]], 0.022), hair); }
  if (beard) { const b = combed({ front: -0.26, ear: -0.2, back: -0.05, tips: 0.03, locks: 13, thick: 0.03 }); const p = b.attributes.position; const keep = []; const I = b.index.array; for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [0, 1, 2].map((q) => (p.getComponent(I[i], q) + p.getComponent(I[i + 1], q) + p.getComponent(I[i + 2], q)) / 3); if (z > -0.01 && y < -0.085 + 0.2 * Math.max(0, Math.abs(x) - 0.13)) keep.push(I[i], I[i + 1], I[i + 2]); } b.setIndex(keep); k.add(b, beard, { size: [0.97, 1, 1] }); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.2; k.add(ball, i % 2 ? beard : tone(beard, -0.05), { at: [Math.sin(a) * 0.165, -0.165 - Math.cos(a) * 0.05, Math.cos(a) * 0.15], size: [0.058, 0.066, 0.05] }); } }
  if (moustache || beard) for (const s of [-1, 1]) k.add(lock([[s * 0.004, -0.086, RZ + 0.004], [s * 0.05, -0.094, RZ - 0.002], [s * 0.1, -0.105, RZ - 0.028], [s * 0.122, -0.09, RZ - 0.045]], 0.03, 0.75), moustache || '#ffffff');
  if (glasses) { const w = '#3b2822'; const sq = glasses === 'square'; for (const s of [-1, 1]) { fine.add(new THREE.TorusGeometry(0.052, 0.0062, 8, 30), w, { at: [s * 0.083, -0.038, 0.2], turn: [0, s * 0.34, 0], size: sq ? [1.06, 0.86, 1] : 1 }); fine.add(lock([[s * 0.135, -0.03, 0.178], [s * 0.19, -0.03, 0.11], [s * 0.222, -0.035, 0.02]], 0.006, 1, 1), w); } fine.add(lock([[-0.032, -0.034, 0.214], [0, -0.026, 0.219], [0.032, -0.034, 0.214]], 0.006, 1, 1), w); }
  if (hat) high = HATS[hat](k, look); k.mesh(outline, g); fine.mesh(line, g);
  let mood = 'open'; let next = 1 + Math.random() * 4;
  return { group: g, high: (high + MID) * SIZE, wide: hat === 'straw' || hat === 'wizard' ? 0.8 : 0.56,
    /** Called all the time: blinking, and a moving mouth while talking. */
    live(clock, talking) { if (clock > next + 0.13) next = clock + 1.6 + Math.random() * 4; if (next > clock + 8) next = clock + 1; const want = clock > next ? 'shut' : talking && Math.sin(clock * 13) + Math.sin(clock * 7.3) > 0.3 ? 'talk' : 'open'; if (want !== mood) { mood = want; front.material = faceOf(key, want); } } };
}
