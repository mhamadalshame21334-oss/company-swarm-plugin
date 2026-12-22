// Building blocks for the village. Every small part (tile, stone, plank, leaf) is an
// instance of one of a few shapes, so a detailed cottage is still only a few draw calls.
import * as THREE from 'three';

let seed = 7;
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
export const pick = (list) => list[Math.floor(rnd(0, list.length))];

// A cube with soft, hand-made looking edges.
function softBox(segments, power) {
  const g = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2];
    const d = (Math.abs(v[0]) ** power + Math.abs(v[1]) ** power + Math.abs(v[2]) ** power) ** (1 / power);
    const max = Math.max(...v.map(Math.abs)) || 1;
    p.setXYZ(i, (v[0] / d) * max * 0.5, (v[1] / d) * max * 0.5, (v[2] / d) * max * 0.5);
  }
  g.computeVertexNormals();
  return g;
}

const SHAPES = {
  box: new THREE.BoxGeometry(1, 1, 1),
  soft: softBox(3, 7),
  tile: softBox(2, 5),
  ball: new THREE.IcosahedronGeometry(0.5, 2),
  leaf: new THREE.OctahedronGeometry(0.5, 0),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  pot: new THREE.CylinderGeometry(0.5, 0.36, 1, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 4),
};

const steps = new THREE.DataTexture(new Uint8Array([120, 175, 225, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;
export const toon = (options = {}) => new THREE.MeshToonMaterial({ gradientMap: steps, ...options });

const solid = toon();
export const glow = new THREE.MeshBasicMaterial();

const tmpColor = new THREE.Color();
const hsl = {};

export class Kit {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.parts = new Map();
  }

  // vary: how much the shade differs between neighbouring parts (0 = none)
  add(shape, color, pos, size, { rot = [0, 0, 0], matrix = null, vary = 0.03, lit = true } = {}) {
    const m = new THREE.Matrix4();
    if (matrix) {
      m.copy(matrix).scale(new THREE.Vector3(...size)).setPosition(...pos);
    } else {
      m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...size));
    }
    tmpColor.set(color);
    if (vary) {
      tmpColor.getHSL(hsl);
      tmpColor.setHSL(hsl.h + rnd(-vary, vary) * 0.2, hsl.s, THREE.MathUtils.clamp(hsl.l + rnd(-vary, vary), 0, 1));
    }
    const key = `${shape}|${lit}`;
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push([m, tmpColor.clone()]);
    return this;
  }

  box(color, x, y, z, w, h, d, options) { return this.add('box', color, [x, y, z], [w, h, d], options); }

  // A wooden beam between two points
  beam(color, a, b, thick, depth = thick) {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const dir = to.clone().sub(from);
    const length = dir.length();
    dir.normalize();
    const side = Math.abs(dir.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const other = dir.clone().cross(side).normalize();
    const matrix = new THREE.Matrix4().makeBasis(other, dir, other.clone().cross(dir));
    const mid = from.add(to).multiplyScalar(0.5);
    return this.add('box', color, mid.toArray(), [thick, length, depth], { matrix });
  }

  build({ shadows = true } = {}) {
    for (const [key, list] of this.parts) {
      const [shape, lit] = key.split('|');
      const mesh = new THREE.InstancedMesh(SHAPES[shape], lit === 'true' ? solid : glow, list.length);
      list.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); });
      mesh.castShadow = shadows && lit === 'true';
      mesh.receiveShadow = lit === 'true';
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
    return this.group;
  }
}
