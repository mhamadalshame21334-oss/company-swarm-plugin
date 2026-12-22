// One village cottage. The same function makes every building; only the main one has an inside.
import * as THREE from 'three';
import { Kit, pick, rnd } from './kit.js';

export const WOOD = '#6b4229';
const WOOD_LIGHT = '#a8703f';
const PLASTER = '#f3e3bf';
const STONE = ['#a9a394', '#bab3a2', '#98958b', '#c4bba6'];
const BRICK = ['#b8563a', '#a84a32', '#c9694a'];
const LEAVES = ['#5f8f3e', '#78a94a', '#4b7a36', '#93bd58'];
const FLOWERS = ['#f26d6d', '#ffd05c', '#ffffff', '#f7a1c4', '#8fa8f0'];
const FLOOR = 0.55;

// Rows of overlapping roof tiles. u runs along the eave, v runs down the slope.
function tiles(kit, start, u, v, length, slope, colors) {
  const U = new THREE.Vector3(...u).normalize();
  const V = new THREE.Vector3(...v).normalize();
  const N = V.clone().cross(U).normalize();
  if (N.y < 0) N.negate();
  const right = N.clone().cross(V).negate();
  const matrix = new THREE.Matrix4().makeBasis(right, N, right.clone().cross(N));
  const nu = Math.round(length / 0.42);
  const nv = Math.round(slope / 0.44);
  const p = new THREE.Vector3();
  kitSlab(kit, start, U, V, N, matrix, length, slope);
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      p.set(...start)
        .addScaledVector(U, ((i + 0.5 + (j % 2 ? 0.25 : -0.05)) * length) / nu)
        .addScaledVector(V, ((j + 0.5) * slope) / nv)
        .addScaledVector(N, 0.12 + rnd(0, 0.035));
      const tilt = new THREE.Matrix4().makeRotationX(rnd(-0.04, 0.04)).premultiply(matrix);
      kit.add('tile', pick(colors), p.toArray(), [0.42, 0.15, 0.62], { matrix: tilt, vary: 0.035 });
    }
  }
}
function kitSlab(kit, start, U, V, N, matrix, length, slope) {
  const p = new THREE.Vector3(...start).addScaledVector(U, length / 2).addScaledVector(V, slope / 2);
  kit.add('box', WOOD, p.toArray(), [length, 0.12, slope], { matrix });
}

function flowers(kit, x, y, z, width) {
  for (let i = 0; i < width * 26; i++) {
    const leaf = rnd() < 0.55;
    const s = leaf ? rnd(0.12, 0.2) : rnd(0.09, 0.14);
    kit.add(leaf ? 'leaf' : 'ball', leaf ? pick(LEAVES) : pick(FLOWERS),
      [x + rnd(-width / 2, width / 2), y + rnd(0, 0.2) + (leaf ? 0 : 0.08), z + rnd(-0.1, 0.14)], [s, s, s],
      { rot: [rnd(0, 3), rnd(0, 3), 0], vary: 0.05 });
  }
}

function windowUnit(kit, x, y, z, w, h, glassColor, { box = true, brick = true } = {}) {
  if (glassColor.isMaterial) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassColor);
    pane.position.set(x, y, z + 0.02);
    kit.group.add(pane);
  } else kit.add('box', glassColor, [x, y, z], [w, h, 0.05], { lit: false, vary: 0 });
  const f = 0.11;
  for (const s of [-1, 1]) {
    kit.box(WOOD, x + (s * w) / 2, y, z + 0.04, f, h + f, 0.16);
    kit.box(WOOD, x, y + (s * h) / 2, z + 0.04, w + f, f, 0.16);
  }
  kit.box(WOOD_LIGHT, x, y, z + 0.05, 0.06, h, 0.07);
  kit.box(WOOD_LIGHT, x, y + h * 0.12, z + 0.05, w, 0.06, 0.07);
  if (brick) {
    const n = Math.round(w / 0.17);
    for (let i = 0; i <= n; i++) {
      const t = i / n - 0.5;
      kit.add('soft', pick(BRICK), [x + t * (w + 0.35), y + h / 2 + 0.24 - t * t * 0.55, z + 0.03], [0.16, 0.34, 0.2], { rot: [0, 0, -t * 0.7] });
    }
  }
  if (box) {
    kit.box(WOOD_LIGHT, x, y - h / 2 - 0.2, z + 0.24, w + 0.25, 0.24, 0.34);
    flowers(kit, x, y - h / 2 - 0.06, z + 0.26, w + 0.1);
  }
}

export function vine(kit, x, y0, z, height, spread, normal = 'z') {
  let drift = 0;
  for (let i = 0; i < height * 34; i++) {
    const t = i / (height * 34);
    drift += rnd(-0.05, 0.05);
    const off = drift + rnd(-spread, spread) * (1.1 - t);
    const s = rnd(0.11, 0.22);
    const pos = normal === 'z' ? [x + off, y0 + t * height, z + rnd(0, 0.1)] : [x + rnd(0, 0.1), y0 + t * height, z + off];
    kit.add('leaf', pick(LEAVES), pos, [s, s, s * 0.6], { rot: [rnd(-1, 1), rnd(0, 3), rnd(0, 3)], vary: 0.05 });
  }
}

export function plant(kit, x, y, z, size = 1) {
  kit.add('pot', '#c0623d', [x, y + 0.18 * size, z], [0.42 * size, 0.36 * size, 0.42 * size]);
  for (let i = 0; i < 26; i++) {
    const a = rnd(0, Math.PI * 2);
    const h = rnd(0.35, 1.15) * size;
    const r = rnd(0.05, 0.42) * size * (1.25 - h / (1.6 * size));
    kit.add('leaf', pick(LEAVES), [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], [0.3 * size, 0.1 * size, 0.2 * size],
      { rot: [rnd(-0.5, 0.5), -a, rnd(-0.6, 0.6)], vary: 0.05 });
  }
}

export function lantern(kit, x, y, z) {
  kit.box('#3b3330', x, y + 0.2, z, 0.24, 0.05, 0.24);
  kit.add('soft', '#ffd98a', [x, y, z], [0.18, 0.3, 0.18], { lit: false, vary: 0 });
  kit.box('#3b3330', x, y - 0.18, z, 0.22, 0.05, 0.22);
}

export function cottage(parent, {
  x = 0, z = 0, turn = 0, w = 10, d = 7, h = 3.1, rise = 3.1,
  roof = ['#c8502f', '#b94428', '#d9623a', '#c25a38'], glass = '#ffe2a0', wing = -1, simple = false,
} = {}) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = turn;
  parent.add(root);
  const base = new Kit(root); // always there: floor, back and side walls, chimney
  const lid = new Kit(root); // comes off when the team starts: front wall and roof
  const W = w / 2;
  const D = d / 2;
  const top = FLOOR + h;

  // Stone footing
  base.box('#8f897c', 0, FLOOR / 2 - 0.02, 0, w + 0.1, FLOOR, d + 0.1);
  const stones = (len, place) => {
    for (let row = 0; row < 2; row++) {
      for (let t = -len / 2 + (row ? 0.1 : 0.3); t < len / 2;) {
        const s = rnd(0.38, 0.68);
        base.add('soft', pick(STONE), place(t + s / 2, 0.14 + row * 0.27), [s, 0.28, 0.3], { rot: place.rot, vary: 0.03 });
        t += s + 0.02;
      }
    }
  };
  const front = (t, y) => [t, y, D + 0.08]; front.rot = [0, 0, 0];
  const right = (t, y) => [W + 0.08, y, t]; right.rot = [0, Math.PI / 2, 0];
  const left = (t, y) => [-W - 0.08, y, t]; left.rot = [0, Math.PI / 2, 0];
  stones(w, front); stones(d, right); stones(d, left);

  // Side and back walls
  base.box(PLASTER, 0, FLOOR + h / 2, -D, w, h, 0.22, { vary: 0 });
  for (const s of [-1, 1]) {
    base.box(PLASTER, s * W, FLOOR + h / 2, 0, 0.22, h, d, { vary: 0 });
    base.box(WOOD, s * W, top, 0, 0.3, 0.24, d + 0.3);
    base.box(WOOD, s * W, FLOOR + 0.1, 0, 0.3, 0.2, d + 0.2);
    for (const e of [-1, 0, 1]) base.box(WOOD, s * W, FLOOR + h / 2, e * D, 0.32, h, 0.3);
    base.beam(WOOD, [s * (W + 0.04), FLOOR + 0.2, -D + 0.1], [s * (W + 0.04), top, -0.1], 0.2, 0.2);
    base.beam(WOOD, [s * (W + 0.04), FLOOR + 0.2, D - 0.1], [s * (W + 0.04), top, 0.1], 0.2, 0.2);
  }
  base.box(WOOD, 0, top, -D, w + 0.3, 0.24, 0.3);

  // Front wall with timber frame
  lid.box(PLASTER, 0, FLOOR + h / 2, D, w - 0.2, h, 0.2, { vary: 0 });
  lid.box(WOOD, 0, top, D + 0.04, w + 0.3, 0.24, 0.3);
  lid.box(WOOD, 0, FLOOR + 0.1, D + 0.04, w, 0.2, 0.28);
  for (const px of [-W + 0.1, -0.35, 1.35, W - 0.1]) lid.box(WOOD, px, FLOOR + h / 2, D + 0.05, 0.24, h, 0.26);
  for (let i = 0; i < 34; i++) {
    const c = pick([[-W + 0.55, 0.5], [2, 0.6], [W - 0.6, 0.4]]);
    lid.add('soft', pick(BRICK), [c[0] + Math.round(rnd(-2, 2)) * 0.24, FLOOR + 0.3 + Math.round(rnd(0, 4)) * 0.15, D + 0.08], [0.23, 0.13, 0.1]);
  }

  // Door under a little tiled porch
  const doorX = 0.5;
  for (let i = -2; i <= 2; i++) lid.box('#8a5530', doorX + i * 0.25, FLOOR + 1.05, D + 0.14, 0.24, 2.1, 0.1, { vary: 0.04 });
  lid.box('#4a3a30', doorX, FLOOR + 0.6, D + 0.21, 1.2, 0.08, 0.04).box('#4a3a30', doorX, FLOOR + 1.6, D + 0.21, 1.2, 0.08, 0.04);
  lid.add('box', glass, [doorX, FLOOR + 1.72, D + 0.2], [0.36, 0.34, 0.04], { lit: false, vary: 0 });
  lid.add('ball', '#e8b64c', [doorX + 0.45, FLOOR + 1.02, D + 0.24], [0.12, 0.12, 0.12]);
  tiles(lid, [doorX - 1.05, FLOOR + 2.85, D + 0.1], [1, 0, 0], [0, -0.5, 1], 2.1, 1.15, roof);
  for (const s of [-1, 1]) lid.beam(WOOD, [doorX + s * 0.9, FLOOR + 1.75, D + 0.15], [doorX + s * 0.9, FLOOR + 2.4, D + 0.85], 0.12);
  for (let i = 0; i < 3; i++) {
    for (let k = -2; k <= 2; k++) base.add('soft', pick(STONE), [doorX + k * 0.42, 0.45 - i * 0.17, D + 0.4 + i * 0.4], [0.44, 0.3, 0.46]);
  }
  lantern(lid, doorX - 1.0, FLOOR + 1.75, D + 0.4);

  // Front windows and the small gable above
  const gx = wing * 2.75;
  windowUnit(lid, -2.75, FLOOR + 1.45, D + 0.12, 1.9, 1.35, glass);
  windowUnit(lid, 3.1, FLOOR + 1.45, D + 0.12, 1.7, 1.35, glass);
  const gw = 2.1; const gy = top + 2.2; const gz = D + 0.35;
  const shape = new THREE.Shape([new THREE.Vector2(-gw, 0), new THREE.Vector2(gw, 0), new THREE.Vector2(0, 2.1)]);
  const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }), new THREE.MeshToonMaterial({ color: PLASTER }));
  gable.position.set(gx, top, gz - 0.2);
  gable.castShadow = gable.receiveShadow = true;
  lid.group.add(gable);
  lid.box(WOOD, gx, top + 0.05, gz + 0.03, gw * 2 + 0.1, 0.24, 0.26);
  for (const s of [-1, 1]) {
    lid.beam(WOOD, [gx + s * (gw + 0.15), top - 0.1, gz + 0.12], [gx, gy, gz + 0.12], 0.2, 0.24);
    lid.beam(WOOD, [gx + s * 0.62, top + 0.1, gz + 0.04], [gx + s * 0.62, top + 1.35, gz + 0.04], 0.14);
    tiles(lid, [gx, gy + 0.08, gz + 0.35], [0, 0, -1], [s * 1.02, -1, 0], 3.1, 3.25, roof);
  }
  windowUnit(lid, gx, top + 0.85, gz + 0.06, 0.9, 0.95, glass, { brick: false });

  // Main roof, ridge along the length
  const over = 0.55;
  const ridge = top + rise;
  const run = D + over;
  const slope = Math.hypot(run, rise + 0.25);
  for (const s of [-1, 1]) {
    tiles(lid, [-W - over, ridge, 0], [1, 0, 0], [0, -(rise + 0.25), s * run], w + over * 2, slope, roof);
    // end walls under the roof
    const end = new THREE.Mesh(
      new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D, 0), new THREE.Vector2(D, 0), new THREE.Vector2(0, rise - 0.1)]), { depth: 0.2, bevelEnabled: false }),
      gable.material,
    );
    end.rotation.y = Math.PI / 2;
    end.position.set(s * W - 0.1, top, 0);
    end.castShadow = true;
    lid.group.add(end);
    for (const e of [-1, 1]) lid.beam(WOOD, [s * (W + 0.5), top - 0.2, e * (D + 0.4)], [s * (W + 0.5), ridge, 0], 0.2, 0.2);
    lid.beam(WOOD, [s * (W + 0.12), top, 0], [s * (W + 0.12), ridge - 0.3, 0], 0.2);
    lid.beam(WOOD, [s * (W + 0.12), top + 1.1, -1.9], [s * (W + 0.12), top + 1.1, 1.9], 0.18);
  }
  for (let i = 0; i < (w + 1) / 0.45; i++) lid.add('soft', roof[1], [-W - over + 0.2 + i * 0.45, ridge + 0.16, 0], [0.5, 0.26, 0.4]);

  // Chimney on the right end
  const cx = W + 0.45;
  for (let row = 0; row < 25; row++) {
    const wide = row < 9 ? 1.5 : 0.95;
    for (let i = 0; i < Math.round(wide / 0.32); i++) {
      for (const cz of row % 2 ? [-1.75, -1.35] : [-1.72, -1.38]) {
        base.add('soft', row < 9 ? pick(STONE) : pick(BRICK), [cx, 0.14 + row * 0.285, cz + (i - wide / 0.64 + 0.5) * 0.32], [0.86, 0.3, 0.36]);
      }
    }
  }
  base.add('soft', '#8f897c', [cx, 7.25, -1.55], [1.15, 0.22, 1.4]);
  base.add('pot', '#c0623d', [cx, 7.55, -1.55], [0.42, 0.5, 0.42]);

  vine(lid, W - 0.35, FLOOR, D + 0.18, 3.6, 0.42);
  vine(lid, -W + 0.2, FLOOR, D + 0.18, 2.9, 0.3);
  vine(base, -W - 0.16, 0.3, D - 0.8, 3, 0.7, 'x');
  if (!simple) vine(base, W + 0.14, 0.3, D - 1, 2.8, 0.6, 'x');
  return { root, base, lid, W, D, floor: FLOOR, top, smoke: new THREE.Vector3(cx, 7.9, -1.55) };
}

// The room you see once the front and roof are off.
export function inside(kit, { W, D, floor, top }, view) {
  const y = floor;
  for (let r = 0; r < 14; r++) {
    for (let px = -W + 0.1 - (r % 3) * 0.7; px < W - 0.1;) {
      const len = rnd(1.4, 2.4);
      const a = Math.max(px, -W + 0.1); const b = Math.min(px + len, W - 0.1);
      if (b > a) kit.box(pick(['#c58a55', '#b97d4a', '#d09a63']), (a + b) / 2, y + 0.03, -D + 0.35 + r * 0.485, b - a - 0.02, 0.08, 0.465, { vary: 0.02 });
      px += len;
    }
  }
  // Wood panelling and posts
  const back = -D + 0.13;
  for (let px = -W + 0.3; px < W; px += 0.3) kit.box('#a06c3f', px, y + 0.45, back + 0.03, 0.28, 0.85, 0.08, { vary: 0.025 });
  kit.box(WOOD, 0, y + 0.92, back + 0.07, W * 2, 0.1, 0.16);
  for (const px of [-W + 0.25, -1.65, 1.7, W - 0.25]) kit.box(WOOD, px, (y + top) / 2, back + 0.1, 0.24, top - y, 0.24);
  for (let pz = -D + 0.4; pz < D; pz += 0.3) for (const s of [-1, 1]) kit.box('#a06c3f', s * (W - 0.14), y + 0.45, pz, 0.08, 0.85, 0.28, { vary: 0.025 });

  // Back windows with a view
  for (const px of [0, 3.3]) {
    windowUnit(kit, px, y + 1.95, back + 0.06, 1.7, 1.5, view, { brick: false, box: false });
    for (let i = 0; i < 14; i++) {
      const s = rnd(0.25, 0.5);
      kit.add('ball', pick(['#8fc06a', '#a7d07c', '#79b05c']), [px + rnd(-0.65, 0.65), y + 1.38 + rnd(0, 0.18), back + 0.07], [s, s, 0.02], { lit: false });
    }
    kit.box(WOOD_LIGHT, px, y + 1.12, back + 0.22, 2, 0.08, 0.34);
    for (const s of [-1, 1]) kit.box('#e7765a', px + s * 0.98, y + 1.95, back + 0.18, 0.3, 1.75, 0.1);
  }
  plant(kit, 0.5, y + 1.15, back + 0.24, 0.45);
  plant(kit, 3.8, y + 1.15, back + 0.24, 0.45);

  // Idea board
  kit.box(WOOD, -3.3, y + 1.95, back + 0.1, 2.5, 1.6, 0.1).box('#d9a76a', -3.3, y + 1.95, back + 0.15, 2.3, 1.4, 0.06, { vary: 0 });
  for (let i = 0; i < 12; i++) {
    kit.add('box', pick(['#fff3a8', '#ffc4b8', '#c9e8f2', '#d9efb8', '#ffffff']), [-4.1 + (i % 4) * 0.52, y + 2.4 - Math.floor(i / 4) * 0.45, back + 0.2], [0.36, 0.33, 0.02], { rot: [0, 0, rnd(-0.12, 0.12)], vary: 0 });
  }

  // Bookshelf on the right wall
  const sx = W - 0.4;
  for (const pz of [0.2, 1.9]) kit.box(WOOD, sx, y + 1.2, pz, 0.5, 2.4, 0.1);
  for (let s = 0; s < 5; s++) {
    kit.box(WOOD_LIGHT, sx, y + 0.1 + s * 0.56, 1.05, 0.5, 0.08, 1.7);
    if (s < 4) for (let bz = 0.32; bz < 1.8;) {
      const t = rnd(0.07, 0.13);
      if (rnd() > 0.12) kit.box(pick(['#c94f3d', '#3f7f8c', '#e0b04a', '#6d8f4e', '#7a5a8c', '#e9dcc0']), sx - 0.04, y + 0.34 + s * 0.56, bz, 0.34, rnd(0.3, 0.42), t);
      bz += t + 0.015;
    }
  }
  plant(kit, sx, y + 2.38, 1.5, 0.55);

  // Fireplace against the chimney
  for (let row = 0; row < 7; row++) for (let i = 0; i < 6; i++) {
    if (row < 4 && i > 0 && i < 5) continue;
    kit.add('soft', pick(BRICK), [W - 0.42, y + 0.2 + row * 0.24, -2.3 + i * 0.3], [0.7, 0.25, 0.31]);
  }
  kit.box('#2f2420', W - 0.25, y + 0.55, -1.55, 0.3, 0.95, 1.2, { vary: 0 }).box(WOOD, W - 0.5, y + 1.85, -1.55, 0.9, 0.14, 2.1);
  for (let i = 0; i < 7; i++) kit.add('leaf', pick(['#ffb03a', '#ff7a2e', '#ffe07a']), [W - 0.5, y + 0.35 + rnd(0, 0.25), -1.55 + rnd(-0.3, 0.3)], [0.2, rnd(0.3, 0.6), 0.2], { lit: false });

  // Rugs, sofa and tea table
  kit.box('#c9573f', 0.2, y + 0.09, 1.0, 5.6, 0.04, 2.5, { vary: 0 }).box('#f0d9a8', 0.2, y + 0.1, 1.0, 5.2, 0.04, 2.1, { vary: 0 }).box('#d9735a', 0.2, y + 0.11, 1.0, 4.9, 0.04, 1.8, { vary: 0 });
  kit.add('soft', '#4f8a8b', [-W + 0.55, y + 0.35, 1.2], [0.95, 0.5, 2.3]);
  kit.add('soft', '#437778', [-W + 0.3, y + 0.75, 1.2], [0.4, 0.95, 2.3]);
  for (const s of [-1, 1]) kit.add('soft', '#437778', [-W + 0.55, y + 0.55, 1.2 + s * 1.1], [0.95, 0.55, 0.32]);
  kit.add('soft', '#ffd05c', [-W + 0.6, y + 0.78, 0.6], [0.2, 0.5, 0.5], { rot: [0, 0, 0.3] });
  kit.add('tube', WOOD_LIGHT, [-W + 1.65, y + 0.48, 1.3], [0.85, 0.08, 0.85]).add('tube', WOOD, [-W + 1.65, y + 0.25, 1.3], [0.12, 0.45, 0.12]);
  for (const [mx, mz] of [[-0.18, 0.1], [0.2, -0.12]]) kit.add('pot', '#ffffff', [-W + 1.65 + mx, y + 0.59, 1.3 + mz], [0.15, 0.15, 0.15]);
  plant(kit, -W + 0.55, y + 0.05, -0.6, 1.25);
  plant(kit, W - 0.7, y + 0.05, 2.8, 1.1);
  plant(kit, 1.72, y + 0.05, -D + 0.65, 1);

  // Beam across the room with lights
  kit.beam(WOOD, [-W, top + 0.02, -0.9], [W, top + 0.02, -0.9], 0.24);
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const bx = -W + 0.2 + t * (W * 2 - 0.4);
    kit.add('ball', '#fff0b8', [bx, top - 0.28 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.28, -0.88], [0.12, 0.15, 0.12], { lit: false, vary: 0 });
  }
}

export function desk(kit, x, y, z, side = 1) {
  kit.box('#a5673a', x, y + 0.72, z, 1.75, 0.1, 0.85);
  for (const s of [-1, 1]) kit.box(WOOD, x + s * 0.72, y + 0.36, z, 0.26, 0.66, 0.74);
  kit.box('#8a5530', x, y + 0.5, z + 0.36, 1.2, 0.38, 0.06);
  // screen, turned a little so the worker's face stays visible
  const rot = [0, side * 0.45, 0];
  const turned = (dx, dy, dz) => [x + side * 0.56 + dx * Math.cos(rot[1]) + dz * Math.sin(rot[1]), y + dy, z + 0.04 - dx * Math.sin(rot[1]) + dz * Math.cos(rot[1])];
  kit.add('soft', '#d9cba8', turned(0, 1.07, -0.08), [0.58, 0.5, 0.24], { rot });
  kit.add('soft', '#c4b48e', turned(0, 1.05, 0.12), [0.42, 0.36, 0.3], { rot });
  kit.add('box', '#7fd6c2', turned(0, 1.08, -0.2), [0.42, 0.32, 0.03], { rot, lit: false, vary: 0 });
  kit.add('box', '#a3926c', turned(0, 0.8, 0), [0.36, 0.08, 0.3], { rot });
  for (let i = 0; i < 4; i++) kit.add('box', '#7d6d4d', turned(0, 0.96 + i * 0.055, 0.265), [0.24, 0.02, 0.03], { rot, vary: 0 });
  kit.box('#f6ecd6', x, y + 0.79, z - 0.18, 0.55, 0.04, 0.2);
  kit.box('#ffffff', x - side * 0.5, y + 0.78, z + 0.1, 0.32, 0.03, 0.4);
  kit.add('pot', pick(['#e7765a', '#4f8a8b', '#ffd05c']), [x - side * 0.72, y + 0.85, z - 0.15], [0.15, 0.17, 0.15]);
  for (let i = 0; i < 3; i++) kit.box(pick(['#c94f3d', '#3f7f8c', '#e0b04a']), x - side * 0.62, y + 0.8 + i * 0.07, z + 0.26, 0.4, 0.065, 0.26, { rot: [0, rnd(-0.2, 0.2), 0] });
  // stool
  kit.add('tube', '#8a5530', [x, y + 0.36, z - 0.72], [0.56, 0.08, 0.56]).add('tube', WOOD, [x, y + 0.18, z - 0.72], [0.14, 0.34, 0.14]);
}
