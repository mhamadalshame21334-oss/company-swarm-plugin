// The people of the village: painted heads from the pictures on real bodies with joints, so everyone can walk, sit, type and carry.
import * as THREE from 'three';
import { cutout, paint, puff, texture } from './room.js';
import { glass } from './screens.js';

const INK = '#4a2d20';
const SKIN = '#f2c79a';
// How each head from the pictures is dressed: [clothes, top, sleeves, trousers, second colour, skin]
const DRESS = {
  'office-0': ['collar', '#7b4a35', '#7b4a35', '#4b5568', '#efe6d6'], 'office-1': ['plain', '#cf9a3c', '#cf9a3c', '#5a3d36', '#e0b45c'], 'office-2': ['vest', '#8a7040', '#f1e9da', '#4f4a48', '#f1e9da'],
  'office-3': ['vest', '#8d7763', '#f1e9da', '#48505e', '#f1e9da'], 'office-4': ['apron', '#b5744e', '#b5744e', '#6b4a38', '#efe0c0', SKIN, '#4d6166'],
  'bakery-0': ['apron', '#e0cda6', '#e0cda6', '#6b665e', '#f4e8cc'], 'bakery-1': ['chef', '#f4f1ea', '#f4f1ea', '#5c5a58', '#b8483c'], 'bakery-2': ['apron', '#efe4d0', '#efe4d0', '#4d3b32', '#6f4a34'], 'bakery-3': ['plain', '#b5b58a', '#e9dcc0', '#4f6c8a', '#c8c8a0'],
  'green-0': ['overalls', '#e2c592', '#e2c592', '#5b7fa8', '#5b7fa8'], 'green-1': ['apron', '#c9b184', '#c9b184', '#5c4a38', '#6d6b3c'], 'green-2': ['apron', '#5f8a3d', '#5f8a3d', '#6a5240', '#a3805c'], 'green-3': ['plain', '#cdb98a', '#cdb98a', '#5a6470', '#b06a48'],
  'station-0': ['coat', '#2f3648', '#2f3648', '#2f3648', '#d9a94a'], 'station-1': ['scarf', '#86704e', '#86704e', '#4a4a50', '#c9a05c'], 'station-2': ['coat', '#eebc2c', '#eebc2c', '#4f6070', '#c98f1c'], 'station-3': ['coat', '#2f3648', '#2f3648', '#2f3648', '#d9a94a'], 'station-4': ['dress', '#a04a3c', '#a04a3c', '#7a5040', '#c06a54'], 'station-5': ['plain', '#5c7240', '#5c7240', '#46536a', '#6d8650'],
  'tower-0': ['apron', '#a07a54', '#a07a54', '#6a4a34', '#efe0c0', SKIN, '#7a5638'], 'tower-1': ['scarf', '#3e5a78', '#3e5a78', '#4a4038', '#a5783f'], 'tower-2': ['coat', '#35529a', '#35529a', '#3a4a7a', '#d9b04a'],
  'x-office-front': ['argyle', '#5d8048', '#efe6d6', '#6b4a35', '#a9b86a', '#8d5a3c'], 'x-baker-front': ['apron', '#c9714f', '#c9714f', '#6b5a48', '#f4e8cc', '#c08152'], 'x-botanist-front': ['overalls', '#d9a03c', '#d9a03c', '#5b7fa8', '#5b7fa8'],
};
export const LOOKS_3D = Object.keys(DRESS);
const HATS = { 'bakery-0': 1.14, 'bakery-1': 1.42, 'green-0': 1.2, 'green-1': 1.16, 'station-0': 1.24, 'station-3': 1.18, 'tower-2': 1.32, 'x-baker-front': 1.1, 'x-botanist-front': 1.2, 'x-office-front': 1.06 }; // hats make a head taller

const materials = new Map();
const plain = (colour) => { if (!materials.has(colour)) materials.set(colour, paint(colour)); return materials.get(colour); };
const outline = paint(INK, { shell: 0.0075 });

const shapes = {};
function limb(top, bottom, long) { // a soft tube that hangs down from its joint
  const key = `${top}|${bottom}|${long}`; if (shapes[key]) return shapes[key];
  const p = []; for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push(new THREE.Vector2(Math.sin(a) * bottom, -long - Math.cos(a) * bottom * 0.7)); }
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a) * top, Math.sin(a) * top * 0.7)); }
  p[p.length - 1].x = 0.0001; p[0].x = 0.0001; return (shapes[key] = new THREE.LatheGeometry(p, 12));
}
const ball = (shapes.ball = new THREE.SphereGeometry(1, 14, 10));
function part(geometry, colour, parent, place) {
  const g = new THREE.Group(); const m = new THREE.Mesh(geometry, typeof colour === 'string' ? plain(colour) : colour); const o = new THREE.Mesh(geometry, outline); g.add(m, o); if (place) place(g); parent.add(g); return g;
}

function tunic(kind, long) { // the outside of the upper body, wider at the bottom when it is a coat or a skirt
  const key = `${kind}|${long}`; if (shapes[key]) return shapes[key];
  const flare = long > 0.1 ? 0.185 : 0.135; const p = [[0.0001, -long - 0.02], [flare * 0.8, -long - 0.02], [flare, -long], [0.137, 0.06], [0.132, 0.16], [0.142, 0.25], [0.125, 0.33], [0.075, 0.385], [0.0001, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(p.slice(2, 8)).getPoints(14); const g = new THREE.LatheGeometry([p[0], p[1], ...curve, p[8]], 22, Math.PI); g.scale(1, 1, 0.8); // the front is the middle of the cloth
  const pos = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + long + 0.02) / (0.42 + long)); g.computeVertexNormals(); return (shapes[key] = g);
}

function cloth([kind, top, , trousers, second, skin = SKIN, skirt], long) { // paints the clothes on a flat piece of cloth
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); const h = (m) => 128 - ((m + long + 0.02) / (0.42 + long)) * 128; // m: metres above the hip
  g.fillStyle = top; g.fillRect(0, 0, 256, 128); g.lineJoin = 'round'; g.lineCap = 'round';
  const shape = (pts, fill, line = INK, w = 2.2) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, h(y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  const line = (pts, colour = INK, w = 2) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, h(y))); g.strokeStyle = colour; g.lineWidth = w; g.stroke(); };
  const dots = (list, colour) => { for (const [x, y] of list) { g.beginPath(); g.arc(x, h(y), 3, 0, 7); g.fillStyle = colour; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); } };
  if (skirt) shape([[-4, 0.05], [260, 0.05], [260, -0.3], [-4, -0.3]], skirt);
  if (kind === 'argyle') for (let y = 0; y < 5; y++) for (let x = 0; x < 14; x++) { const X = x * 20 + (y % 2) * 10; const Y = y * 0.075; shape([[X, Y], [X + 8, Y + 0.036], [X, Y + 0.072], [X - 8, Y + 0.036]], null, second, 1.6); }
  if (top === '#c9714f') for (let y = 0; y < 9; y++) line([[0, y * 0.045], [256, y * 0.045]], '#e3a07c', 2.4);
  if (kind === 'vest' || kind === 'argyle') { shape([[106, 0.4], [150, 0.4], [128, 0.25]], '#f1e9da'); line([[0, 0.02], [256, 0.02]], 'rgba(60,35,20,.45)', 2.5); }
  if (kind === 'collar' || kind === 'overalls' || (kind === 'apron' && second !== '#f4e8cc')) shape([[108, 0.4], [148, 0.4], [139, 0.3], [128, 0.335], [117, 0.3]], kind === 'collar' ? second : '#f7efdf');
  if (kind === 'apron') { const low = -long; shape([[102, 0.26], [154, 0.26], [160, 0.09], [178, 0.05], [180, low], [76, low], [78, 0.05], [96, 0.09]], second); line([[104, 0.26], [100, 0.4]], second, 6); line([[152, 0.26], [156, 0.4]], second, 6); line([[0, 0.07], [80, 0.07]], second, 5); line([[176, 0.07], [256, 0.07]], second, 5); shape([[110, 0.03], [146, 0.03], [144, -0.05], [112, -0.05]], null, 'rgba(74,45,32,.7)', 1.6); }
  if (kind === 'overalls') { shape([[-4, 0.09], [98, 0.09], [102, 0.26], [154, 0.26], [158, 0.09], [260, 0.09], [260, -0.3], [-4, -0.3]], second); line([[106, 0.25], [98, 0.4]], second, 7); line([[150, 0.25], [158, 0.4]], second, 7); dots([[106, 0.24], [150, 0.24]], '#e0b04a'); shape([[116, 0.2], [140, 0.2], [139, 0.13], [117, 0.13]], null, '#33506f', 1.8); }
  if (kind === 'coat' || kind === 'chef') { shape([[104, 0.4], [152, 0.4], [128, 0.24]], '#f1ece0'); if (top === '#2f3648') shape([[125, 0.33], [131, 0.33], [133, 0.27], [128, 0.24], [123, 0.27]], '#a03c34', INK, 1); line([[128, 0.24], [128, -0.3]], INK, 2); const gold = kind === 'chef' ? '#6b6258' : second; dots([[117, 0.19], [139, 0.19], [117, 0.1], [139, 0.1], [117, 0.01], [139, 0.01]], gold); if (kind === 'chef') shape([[98, 0.4], [158, 0.4], [146, 0.31], [128, 0.29], [110, 0.31]], second); line([[84, -0.03], [102, -0.03]], INK, 2.4); line([[154, -0.03], [172, -0.03]], INK, 2.4); }
  if (kind === 'scarf') { shape([[-4, 0.42], [260, 0.42], [260, 0.32], [-4, 0.32]], second); shape([[134, 0.33], [150, 0.33], [152, 0.13], [137, 0.13]], second); line([[128, 0.32], [126, -0.3]], INK, 1.8); }
  if (kind === 'dress') { line([[0, 0.07], [256, 0.07]], second, 5); shape([[110, 0.4], [146, 0.4], [128, 0.32]], '#f1e9da'); }
  if (!skirt && !['apron', 'coat', 'dress', 'overalls'].includes(kind)) shape([[-4, 0.012], [260, 0.012], [260, -0.3], [-4, -0.3]], trousers);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

async function makeHead(look, parent) {
  const map = await texture(`./room/head-${look}.webp`); const image = map.image; const w = image.width / 2; const h = image.height;
  const g = puff({ image, w, h, sheet: [image.width, h], snug: true, round: w * 0.4, step: 3 }); const u = g.attributes.uv; const b = g.attributes.back;
  for (let i = 0; i < u.count; i++) if (b.getX(i) < 0) u.setX(i, 1 - u.getX(i)); // the back is painted beside the front, as you see it from behind
  const m = cutout(map, map); m.side = THREE.FrontSide; m.uniforms.tall.value = h; m.uniforms.tuck.value.set(16 / image.width, 16 / h); const mesh = new THREE.Mesh(g, m); const s = (0.53 * (HATS[look] || 1)) / h; mesh.scale.setScalar(s); mesh.position.y = -0.035; parent.add(mesh);
  return { mesh, high: h * s, wide: w * s };
}

const POSES = { // joint angles in degrees. arm: forward, out. fore: bend of the elbow. leg: forward. shin: bend of the knee
  stand: { lean: 0, nod: 0, armL: [4, 9], armR: [4, 9], foreL: 12, foreR: 12, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  sit: { lean: 2, nod: 0, armL: [26, 8], armR: [26, 8], foreL: 58, foreR: 58, legL: 84, legR: 84, shinL: 80, shinR: 80 },
  type: { lean: 9, nod: 8, armL: [44, 6], armR: [44, 6], foreL: 52, foreR: 52, legL: 84, legR: 84, shinL: 80, shinR: 80 },
  carry: { lean: -4, nod: 0, armL: [42, -4], armR: [42, -4], foreL: 56, foreR: 56, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  wave: { lean: 0, nod: -4, armL: [4, 9], armR: [20, 118], foreL: 12, foreR: 42, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  talk: { lean: 2, nod: 0, armL: [18, 12], armR: [48, 16], foreL: 40, foreR: 62, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  drink: { lean: 0, nod: 0, armL: [4, 9], armR: [40, 6], foreL: 12, foreR: 92, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  read: { lean: 3, nod: 14, armL: [36, 2], armR: [36, 2], foreL: 76, foreR: 76, legL: 0, legR: 0, shinL: 0, shinR: 0 },
  cheer: { lean: -4, nod: -8, armL: [12, 146], armR: [12, 146], foreL: 14, foreR: 14, legL: 0, legR: 0, shinL: 0, shinR: 0 },
};
const rad = THREE.MathUtils.degToRad;

export async function makePerson(look) {
  const d = DRESS[look] || DRESS['x-office-front']; const [kind, , sleeve, trousers, , skin = SKIN, skirt] = d; const long = skirt || kind === 'dress' ? 0.17 : kind === 'coat' ? 0.12 : kind === 'apron' ? 0.1 : 0.03;
  const group = new THREE.Group(); const hips = new THREE.Group(); const chest = new THREE.Group(); hips.position.y = 0.34; group.add(hips); hips.add(chest);
  const map = cloth(d, long); const own = paint('#ffffff', { map }); part(tunic(kind, long), own, chest);
  const neck = new THREE.Group(); neck.position.y = 0.365; chest.add(neck); const head = await makeHead(look, neck);
  const arm = (s) => { const a = new THREE.Group(); a.position.set(0.128 * s, 0.315, 0); chest.add(a); part(limb(0.05, 0.043, 0.12), sleeve, a); const f = new THREE.Group(); f.position.y = -0.135; a.add(f); part(limb(0.044, 0.038, 0.09), sleeve, f); part(ball, skin, f, (g) => { g.position.y = -0.135; g.scale.set(0.04, 0.046, 0.04); }); const hand = new THREE.Group(); hand.position.y = -0.15; f.add(hand); return { a, f, hand, s }; };
  const leg = (s) => { const a = new THREE.Group(); a.position.set(0.066 * s, 0.01, 0); hips.add(a); part(limb(0.068, 0.06, 0.13), trousers, a); const f = new THREE.Group(); f.position.y = -0.15; a.add(f); part(limb(0.06, 0.054, 0.11), trousers, f); part(ball, '#5d3a28', f, (g) => { g.position.set(0, -0.158, 0.03); g.scale.set(0.058, 0.042, 0.092); }); return { a, f }; };
  const L = arm(1); const R = arm(-1); const l = leg(1); const r = leg(-1);
  const hold = new THREE.Group(); hold.position.set(0, 0.17, 0.2); chest.add(hold);
  const things = {
    box() { const g = new THREE.Group(); [['#8f4f38', 0.34, 0.09], ['#7f8f58', 0.31, 0.08], ['#e9dfc8', 0.27, 0.06]].reduce((y, [c, w, h]) => { part(new THREE.BoxGeometry(w, h, w * 0.7), c, g, (m) => { m.position.y = y + h / 2; m.rotation.y = y; }); return y + h; }, -0.12); g.position.z = 0.03; return [g, hold]; },
    cup() { const g = new THREE.Group(); part(new THREE.CylinderGeometry(0.036, 0.03, 0.075, 12), '#f4ecdc', g); part(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12), '#7a4a2e', g, (m) => { m.position.y = 0.036; }); g.position.z = 0.03; return [g, R.hand]; },
    book() { const g = new THREE.Group(); for (const s of [1, -1]) part(new THREE.BoxGeometry(0.12, 0.012, 0.16), '#f4ecdc', g, (m) => { m.position.x = s * 0.056; m.rotation.z = s * 0.22; }); part(new THREE.BoxGeometry(0.25, 0.008, 0.175), '#47687a', g, (m) => { m.position.y = -0.016; }); g.rotation.x = 0.7; g.position.set(0, -0.02, 0.02); return [g, hold]; },
    laptop() { const g = new THREE.Group(); part(new THREE.BoxGeometry(0.3, 0.014, 0.2), '#8c8f92', g); part(new THREE.BoxGeometry(0.3, 0.2, 0.012), '#a4a7a9', g, (m) => { m.position.set(0, 0.095, 0.12); m.rotation.x = 0.28; }); g.position.set(0, -0.13, 0.1); return [g, hold]; },
  };
  const held = {}; const at = { ...structuredClone(POSES.stand), y: 0.34, swing: 0, stride: 0, look: 0 }; let carrying = null;
  const near = (a, b, k) => a + (b - a) * k;
  return {
    group, high: 1.24, wide: Math.max(0.42, head.wide), head: head.mesh, pose: 'stand', seat: 0,
    carry(name) { if (name === carrying) return; if (carrying) held[carrying].visible = false; carrying = name || null; if (!name) return; if (!held[name]) { const [g, parent] = things[name](); held[name] = g; parent.add(g); } held[name].visible = true; },
    ring(on) { head.mesh.material.uniforms.ring.value = on ? 1 : 0; },
    /** speed: 0 standing, 1 walking. busy: how fast the hands type. */
    move(dt, clock, { speed = 0, seat = 0, busy = 1, turn = 0, calm = false, quick = false }) {
      const k = quick ? 1 : 1 - Math.exp(-dt * 9); const p = POSES[this.pose] || POSES.stand; const w = calm ? 0 : clock;
      for (const j of ['lean', 'nod', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) at[j] = near(at[j], p[j], k); for (const j of ['armL', 'armR']) at[j] = [near(at[j][0], p[j][0], k), near(at[j][1], p[j][1], k)];
      at.stride = near(at.stride, speed, k); at.y = near(at.y, seat ? seat + 0.045 : 0.34, k); at.look = near(at.look, turn, k);
      const step = Math.sin(clock * 9.5) * at.stride; const lift = Math.abs(Math.cos(clock * 9.5)) * at.stride; const breath = Math.sin(w * 1.9); let aL = 0; let aR = 0; let fL = 0; let fR = 0; let nod = 0; let out = 0;
      if (this.pose === 'type') { aL = Math.sin(w * 13 * busy) * 3; aR = Math.sin(w * 11 * busy + 1) * 3; fL = Math.sin(w * 17 * busy) * 6; fR = Math.sin(w * 15 * busy + 2) * 6; nod = Math.sin(w * 0.8) * 3; }
      if (this.pose === 'wave') out = Math.sin(w * 8) * 14; if (this.pose === 'talk') { aR = Math.sin(w * 4.2) * 14; fR = Math.sin(w * 3.1) * 14; nod = Math.sin(w * 3.6) * 4; }
      if (this.pose === 'drink') { const sip = Math.max(0, Math.sin(w * 0.7)) ** 3; aR = sip * 24; fR = sip * 32; nod = -sip * 8; } if (this.pose === 'cheer') { out = Math.sin(w * 9) * 12; }
      if (this.pose === 'read') nod = Math.sin(w * 0.9) * 3;
      const swing = this.pose === 'carry' ? 0 : 30; hips.position.y = at.y + lift * 0.022; chest.rotation.set(rad(at.lean + at.stride * 4), rad(step * 5), rad(calm ? 0 : Math.sin(w * 0.9) * 0.6)); chest.scale.y = 1 + breath * 0.006;
      neck.rotation.set(rad(at.nod + nod), rad(at.look), rad(step * 2.2 + Math.sin(w * 0.7) * 1.2 * (calm ? 0 : 1)));
      L.a.rotation.set(rad(-(at.armL[0] + aL) + step * swing), 0, rad(at.armL[1] + (this.pose === 'cheer' ? out : 0))); R.a.rotation.set(rad(-(at.armR[0] + aR) - step * swing), 0, -rad(at.armR[1] + out));
      L.f.rotation.x = -rad(at.foreL + fL); R.f.rotation.x = -rad(at.foreR + fR);
      l.a.rotation.x = rad(-at.legL - step * 34); r.a.rotation.x = rad(-at.legR + step * 34); l.f.rotation.x = rad(at.shinL + Math.max(0, -Math.cos(clock * 9.5)) * 42 * at.stride); r.f.rotation.x = rad(at.shinR + Math.max(0, Math.cos(clock * 9.5)) * 42 * at.stride);
    },
    drop() { map.dispose(); own.dispose(); head.mesh.geometry.dispose(); head.mesh.material.dispose(); },
  };
}

/** A laptop with a live screen. It opens towards +z, where its person sits. */
export function makeLaptop(screen, parent = new THREE.Group()) {
  part(new THREE.BoxGeometry(0.34, 0.016, 0.23), '#b9b4a8', parent, (g) => { g.position.set(0, 0.01, 0.05); }); part(new THREE.BoxGeometry(0.28, 0.004, 0.12), '#6d6a64', parent, (g) => { g.position.set(0, 0.021, 0.03); });
  const lid = new THREE.Group(); lid.position.set(0, 0.015, -0.07); lid.rotation.x = -0.2; parent.add(lid); part(new THREE.BoxGeometry(0.34, 0.25, 0.014), '#b9b4a8', lid, (g) => { g.position.y = 0.125; });
  const y0 = 0.018; const y1 = 0.235; lid.add(glass(screen.map, [new THREE.Vector3(-0.152, y1, 0.0085), new THREE.Vector3(0.152, y1, 0.0085), new THREE.Vector3(0.152, y0, 0.0085), new THREE.Vector3(-0.152, y0, 0.0085)])); return parent;
}

/** A small desk with a laptop, and a stool, for people who join later. The person sits on the +z side. */
export function makeDesk(screen, wood = '#b9824c') {
  const g = new THREE.Group(); const top = 0.56; part(new THREE.BoxGeometry(0.86, 0.05, 0.5), wood, g, (m) => { m.position.y = top - 0.025; });
  for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) part(new THREE.BoxGeometry(0.055, top - 0.05, 0.055), wood, g, (m) => { m.position.set(x, (top - 0.05) / 2, z); });
  const l = makeLaptop(screen); l.position.set(0, top, -0.03); g.add(l); part(new THREE.CylinderGeometry(0.036, 0.03, 0.075, 12), '#f4ecdc', g, (m) => { m.position.set(0.32, top + 0.038, 0.04); });
  [['#7f8f58', 0], ['#8f4f38', 0.03]].forEach(([c, y]) => part(new THREE.BoxGeometry(0.15, 0.03, 0.2), c, g, (m) => { m.position.set(-0.32, top + 0.016 + y, 0.02); m.rotation.y = y * 8; }));
  part(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18), '#b5614a', g, (m) => { m.position.set(0, 0.3, 0.42); }); for (const a of [0.8, 2.4, 4, 5.5]) part(new THREE.CylinderGeometry(0.017, 0.022, 0.28, 8), wood, g, (m) => { m.position.set(Math.sin(a) * 0.1, 0.14, 0.42 + Math.cos(a) * 0.1); });
  return g;
}
