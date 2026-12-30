// The light cables between desks. They only show what is really there: who gives work to whom, who hands a result to whom, who wrote to whom.
// Light runs along a cable, in the direction of the work, while that work is going on.
import * as THREE from 'three';

export const CABLE = { lead: '#ffb52e', pass: '#2f9bff', talk: '#c05cff' };
const LIFT = { lead: 0.95, pass: 0.62, talk: 0.8 }; const SIDE = { lead: 0, pass: 0.13, talk: -0.13 };

const skin = (colour, on, clock) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { colour: { value: new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace) }, on: { value: on }, clock, metres: { value: 1 } },
  vertexShader: 'varying vec2 u; varying float f; void main() { u = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); f = abs(dot(normalize(normalMatrix * normal), normalize(-v.xyz))); gl_Position = projectionMatrix * v; }',
  fragmentShader: `uniform vec3 colour; uniform float on; uniform float clock; uniform float metres; varying vec2 u; varying float f;
    void main() { float core = smoothstep(0.72, 0.93, f); float s = fract(u.x * metres / 1.5 - clock * 0.75); float bead = smoothstep(0.66, 0.95, s) * (1.0 - smoothstep(0.95, 1.0, s)) * on;
      vec3 c = mix(colour, vec3(1.0, 0.98, 0.9), core * (0.28 + 0.6 * bead)); float a = mix(0.16, 0.5, on) * f * f + core * mix(0.45, 0.62, on) + bead * f * 0.8; gl_FragColor = vec4(c, min(1.0, a)); }` });

/** at: where each person's cable ends, { id: Vector3 }. links: [{ a, b, k, on }]. */
export function makeCables(scene) {
  const group = new THREE.Group(); scene.add(group); const clock = { value: 0 }; let key = ''; let list = [];
  const clear = () => { for (const l of list) { group.remove(l.mesh); l.mesh.geometry.dispose(); l.mesh.material.dispose(); } list = []; };
  return {
    show(links, at, roof = 3.1) {
      const here = links.filter((l) => at[l.a] && at[l.b] && at[l.a].distanceTo(at[l.b]) > 0.05); const next = JSON.stringify(here.map((l) => [l.a, l.b, l.k, at[l.a].x, at[l.b].x]));
      if (next !== key) {
        key = next; clear();
        for (const l of here) {
          const a = at[l.a]; const b = at[l.b]; const far = a.distanceTo(b); const across = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(SIDE[l.k]); const top = Math.min(roof, Math.max(a.y, b.y) + LIFT[l.k] * (0.55 + far * 0.12));
          const from = a.clone().addScaledVector(across, 0.5); const to = b.clone().addScaledVector(across, 0.5); const p = (t, y) => from.clone().lerp(to, t).add(across).setY(y);
          const line = new THREE.CatmullRomCurve3([from, p(0.06, from.y + (top - from.y) * 0.55), p(0.24, top), p(0.5, top - 0.08), p(0.76, top), p(0.94, to.y + (top - to.y) * 0.55), to], false, 'centripetal'); const mat = skin(CABLE[l.k], l.on ? 1 : 0, clock); mat.uniforms.metres.value = Math.round(line.getLength());
          const mesh = new THREE.Mesh(new THREE.TubeGeometry(line, 64, l.on ? 0.042 : 0.034, 10), mat); mesh.renderOrder = 3; group.add(mesh); list.push({ ...l, mesh });
        }
      }
      for (const l of list) { const now = here.find((x) => x.a === l.a && x.b === l.b && x.k === l.k); l.mesh.material.uniforms.on.value = now?.on ? 1 : 0; }
    },
    /** One person's cables stand out while you look at them. */
    only(id) { for (const l of list) l.mesh.visible = !id || l.a === id || l.b === id; },
    move(dt) { clock.value += dt; }, clear() { key = ''; clear(); }, get count() { return list.length; },
  };
}
