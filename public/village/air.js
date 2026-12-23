// Small moving things in the air: dust in the light, steam, smoke, sparks, stars.
import * as THREE from 'three';

const KIND = { // colour, size in metres, how solid, metres it rises, speed
  dust: ['#ffeeb8', 0.022, 0.6, 0.3, 1], pollen: ['#fff3a0', 0.03, 0.75, 0.6, 1], steam: ['#ffffff', 0.06, 0.4, 0.35, 4], spark: ['#ffb649', 0.035, 0.95, 0.4, 6], smoke: ['#fff6ea', 0.42, 0.42, 2.6, 1.6], star: ['#ffffff', 0.09, 0.95, 0, 1],
};
/** list: [kind, how many, picture point, depth k, spread in metres] */
export function makeAir(list, eye) {
  const all = list.flatMap(([kind, n, [x, y], k, spread]) => { const c = eye.spot(x, y, k); return Array.from({ length: n }, () => ({ kind, x: c.x + (Math.random() - 0.5) * spread[0], y: c.y + (Math.random() - 0.5) * spread[1], z: c.z + (Math.random() - 0.5) * spread[2], t: Math.random(), v: 0.5 + Math.random() })); });
  const g = new THREE.BufferGeometry(); const set = (name, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(all.length * n), n)); set('position', 3); set('look', 4); set('size', 1);
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { px: { value: 800 } },
    vertexShader: 'attribute vec4 look; attribute float size; varying vec4 c; uniform float px; void main() { c = look; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(size * px / -p.z, 1.5, 90.0); }',
    fragmentShader: 'varying vec4 c; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c.rgb, c.a * (1.0 - smoothstep(0.35, 1.0, d))); }',
  }));
  points.frustumCulled = false; points.renderOrder = 5; const colour = new THREE.Color(); const { position, look, size } = g.attributes;
  return { points, move(time, px) {
    points.material.uniforms.px.value = px;
    all.forEach((m, i) => {
      const [hex, big, solid, rise, speed] = KIND[m.kind]; colour.setStyle(hex, THREE.LinearSRGBColorSpace); const t = (m.t + time * 0.05 * m.v * speed) % 1;
      const drift = m.kind === 'smoke' ? t * 1.1 : rise ? Math.sin(t * 12 + m.t * 9) * 0.05 : 0;
      position.setXYZ(i, m.x + drift, m.y + t * rise, m.z); look.setXYZW(i, colour.r, colour.g, colour.b, solid * (rise ? Math.sin(t * Math.PI) : Math.max(0, Math.sin(time * 1.4 * m.v + m.t * 30)))); size.setX(i, big * (m.kind === 'smoke' ? 0.4 + t * 1.3 : 1));
    });
    position.needsUpdate = look.needsUpdate = size.needsUpdate = true;
  } };
}
