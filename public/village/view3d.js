// Looks into a real 3D room: turn around it, rise, zoom in, follow a person.
import * as THREE from 'three';
import { EYE, buildRoom, cutout, kAt, lamps, on, puff, setLight, spot, texture } from './room.js';

export const ROOMS = ['office']; // places that are built in real 3D so far
const MID = new THREE.Vector3(0, 1.2, -8.2); // the middle of the room
const REST = { turn: 0, high: 3, far: 8.2 }; // the painter's own place
const rad = THREE.MathUtils.degToRad;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createRoomView(canvas, renderer, art) {
  const world = new THREE.Scene(); const camera = new THREE.PerspectiveCamera();
  const rooms = new Map(); let room = null; let actors = []; let people = {}; let focus = null; let pad = {};
  const now = { ...REST, at: MID.clone(), x: 0, y: 0 }; const goal = { ...REST }; const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let clock = 0; let cw = 1; let ch = 1; let size = 1;

  const dust = (() => {
    const n = 70; const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([1.2 + Math.random() * 4, Math.random() * 3.2, -9.5 + Math.random() * 3.5], i * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff0c0', size: 0.022, transparent: true, opacity: 0.6, depthWrite: false }));
  })();

  async function person({ id, look, place }) {
    const own = /^office-\d$/.test(look); const file = own ? `./room/${look}.webp` : `${art}${look}.webp`;
    const front = await texture(file); const wide = front.image.width; const w = own ? wide / 2 : wide; const h = front.image.height;
    let rear = front;
    if (own) { front.repeat.x = 1; } else if (look.endsWith('-front')) rear = await texture(`${art}${look.replace('-front', '-back')}.webp`);
    const g = puff({ image: front.image, w, h, round: w * 0.3, step: 2 });
    if (own) { const u = g.attributes.uv; const b = g.attributes.back; for (let i = 0; i < u.count; i++) if (b.getX(i) < 0) u.setX(i, u.getX(i) + 0.5); }
    const m = cutout(front, rear); m.uniforms.tall.value = h;
    const mesh = new THREE.Mesh(g, m); const s = place.k * (place.h / h); mesh.scale.setScalar(s); mesh.position.copy(place.foot);
    return { id, art: look, mesh, home: place.foot.clone(), seated: place.seated, half: place.half, high: h * s, wide: w * s, phase: Math.random() * 6, mood: 'work', hop: 0, path: null, face: 0 };
  }

  async function open(name, team, casting, villagers) {
    if (!rooms.has(name)) rooms.set(name, buildRoom(name)); const next = await rooms.get(name);
    const { people: painted, spots } = next.userData; const used = new Set(); const jobs = []; let free = 0;
    const own = (i) => { const { box: [x, y, w, h], k } = painted[i]; return { foot: spot(x + w / 2, y + h, k), k, h, seated: i < 3, half: i === 2 }; };
    for (const t of team) {
      const look = casting[t.id] || 'x-office-front'; const i = look.startsWith(`${name}-`) ? +look.split('-')[1] : -1;
      if (i >= 0 && !used.has(i)) { used.add(i); jobs.push({ id: t.id, look, place: own(i) }); } else if (free < spots.length) { const [x, y, h] = spots[free++]; jobs.push({ id: t.id, look, place: { foot: on(x, y), k: kAt(y), h } }); }
    }
    if (villagers) painted.forEach((_, i) => { if (!used.has(i)) jobs.push({ id: `villager:${name}:${i}`, look: `${name}-${i}`, place: own(i) }); });
    const cast = await Promise.all(jobs.map(person));
    if (room !== next) { if (room) world.remove(room); room = next; world.add(room, dust); Object.assign(goal, REST); Object.assign(now, REST); now.at.copy(MID); }
    actors.forEach((a) => { world.remove(a.mesh); a.mesh.geometry.dispose(); a.mesh.material.dispose(); });
    actors = cast; actors.forEach((a) => world.add(a.mesh)); people = Object.fromEntries(actors.map((a) => [a.id, a]));
    if (focus && !people[focus]) focus = null;
  }

  function resize() { cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; size = cw < ch ? (ch / EYE.h) * 0.74 : Math.max(cw / EYE.w, ch / EYE.h); }
  const want = new THREE.Vector3();
  function aim(dt, instant) {
    const k = instant || calm ? 1 : 1 - Math.exp(-dt * 5); const f = focus && people[focus];
    lean.x += (lean.tx - lean.x) * Math.min(1, dt * 3); lean.y += (lean.ty - lean.y) * Math.min(1, dt * 3);
    want.copy(MID); if (f) want.copy(f.mesh.position).setY(f.mesh.position.y + f.high * 0.55);
    else { const closer = clamp((REST.far - goal.far) / REST.far, 0, 1); want.y += closer * 0.2; }
    now.at.lerp(want, k); now.turn += (goal.turn - now.turn) * k; now.high += ((f ? now.at.y + 0.55 + (goal.high - 3) * 0.5 : goal.high) - now.high) * k; now.far += ((f ? (cw < ch ? 4.4 : 3.3) : goal.far) - now.far) * k;
    const sway = calm ? 0 : Math.sin(clock * 0.21) * 1.3; const turn = rad(now.turn + sway + lean.x * 2.2);
    const high = now.high + lean.y * 0.12;
    camera.position.set(now.at.x + Math.sin(turn) * now.far, high, now.at.z + Math.cos(turn) * now.far); camera.rotation.set(0, turn, 0); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // Like the painter, keep upright lines upright: slide the picture instead of tilting the head
    const F = EYE.f * size; const gx = f ? ((pad.left || 0) - (pad.right || 0)) / 2 : 0; const gy = f ? ((pad.top || 0) - (pad.bottom || 0)) / 2 : 24 * size;
    now.x += (gx - now.x) * k; now.y += (gy - now.y) * k;
    const horizon = ch / 2 + now.y - (F * (high - now.at.y)) / now.far; const n = 0.25; const z = 60; const m = camera.projectionMatrix.elements;
    m.fill(0); m[0] = (2 * F) / cw; m[5] = (2 * F) / ch; m[8] = -(2 * now.x) / cw; m[9] = -(1 - (2 * horizon) / ch); m[10] = -(z + n) / (z - n); m[11] = -1; m[14] = (-2 * z * n) / (z - n);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); return turn;
  }

  function act(a, dt, turn) {
    const u = a.mesh.material.uniforms; const pace = { work: 2.6, think: 1.2, rest: 0.9, talk: 5 }[a.mood] || 2; const beat = calm ? 0 : Math.sin(clock * pace + a.phase);
    u.bob.value = 0.014 * beat; u.sway.value = calm ? 0 : 0.012 * Math.sin(clock * pace * 0.5 + a.phase); let lift = 0;
    if (a.path) {
      a.path.t += (dt * 0.75) / a.path.long; const t = Math.min(1, a.path.t); a.mesh.position.lerpVectors(a.path.from, a.path.to, t); lift = Math.abs(Math.sin(clock * 9)) * 0.04;
      if (t >= 1) { const { then } = a.path; a.path = null; then?.(); }
    }
    if (a.hop > 0) { lift += Math.sin(a.hop * Math.PI) * 0.16; a.hop = Math.max(0, a.hop - dt * 2.4); }
    const base = a.path ? 0 : a.mesh.userData.y ?? a.home.y; a.mesh.position.y = (a.path ? a.home.y : base) + lift;
    a.mesh.rotation.y = turn * (a.seated ? 0.7 : 0.92); // people turn a little towards you
  }

  function frame(dt, instant) {
    if (!room) return; clock += dt; lamps.value = calm ? 0.5 : 0.5 + 0.3 * Math.sin(clock * 5.3) * Math.sin(clock * 2.1);
    const turn = aim(dt, instant); actors.forEach((a) => act(a, dt, turn));
    const f = focus && people[focus]; const near = f && seen(f.mesh.position); // nobody stands in the way of the person you talk to
    actors.forEach((a) => { const p = f && a !== f ? seen(a.mesh.position) : null; a.mesh.visible = !p || (!a.half && (p.depth > near.depth - 0.1 || Math.abs(p.x - near.x) > ((a.wide + f.wide) * EYE.f * size) / p.depth / 1.6)); });
    const p = dust.geometry.attributes.position; if (!calm) { for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + dt * 0.05) % 3.2); p.needsUpdate = true; }
    renderer.setClearColor(back, 1); renderer.render(world, camera);
  }
  const back = new THREE.Color().setStyle('#3b2f27', THREE.LinearSRGBColorSpace);

  const v = new THREE.Vector3();
  const seen = (p, y = 0) => { v.copy(p); v.y += y; v.applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * cw, y: ((1 - v.y) / 2) * ch, depth }; };
  return {
    open, resize, frame,
    ids: () => actors.map((a) => a.id), artOf: (id) => people[id]?.art,
    head(id) { const a = people[id]; if (!a || !a.mesh.visible) return null; const p = seen(a.mesh.position, a.high * 1.03); return p.depth > 0.3 ? p : null; },
    pick(x, y) {
      let best = null;
      for (const a of actors) { const t = seen(a.mesh.position, a.high); const f = seen(a.mesh.position); const half = ((f.y - t.y) * a.wide) / a.high / 2; if (a.mesh.visible && f.depth > 0.3 && y > t.y && y < f.y && Math.abs(x - f.x) < half * 0.85 && (!best || f.depth < best.depth)) best = { id: a.id, depth: f.depth }; }
      return best?.id || null;
    },
    ring(id) { actors.forEach((a) => { a.mesh.material.uniforms.ring.value = a.id === id ? 1 : 0; }); },
    focus(id, space) { focus = id; pad = space || {}; if (id && people[id]) people[id].hop = 1; },
    hop(id) { if (people[id]) people[id].hop = 1; }, mood(id, mood) { if (people[id]) people[id].mood = mood; },
    walk(id, dx) {
      const a = people[id]; if (!a || a.seated || a.path || calm) return false;
      const to = a.home.clone().add(new THREE.Vector3(dx / 110, 0, Math.abs(dx) / 260)); const long = a.home.distanceTo(to);
      a.path = { from: a.home.clone(), to, t: 0, long, then: () => { a.mesh.userData.y = a.home.y; setTimeout(() => { a.path = { from: to.clone(), to: a.home.clone(), t: 0, long }; }, 1100); } }; return true;
    },
    look(x, y) { lean.tx = clamp(x, -1, 1); lean.ty = clamp(y, -1, 1); },
    drag(dx, dy) { goal.turn = clamp(goal.turn - dx * 0.16, -58, 58); goal.high = clamp(goal.high + dy * 0.012, 1.1, 5.4); },
    turn(d) { goal.turn = clamp(goal.turn + d, -58, 58); },
    zoom(by) { goal.far = clamp(goal.far * by, 3, 9.6); },
    rest() { Object.assign(goal, REST); },
    light: setLight,
  };
}
