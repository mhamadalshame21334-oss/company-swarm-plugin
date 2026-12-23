// Walking through the village: you, the camera behind you, the people who stroll around, and the doors you can go in.
import * as THREE from 'three';
import { Dweller, Living, Walker, facing, makeWays } from './life.js';
import { breeze } from './paints.js';
import { makePerson } from './people.js';
import { lamps, texture } from './room.js';
import { BIG, buildWorld } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const TAU = Math.PI * 2; const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const DOES = { blocked: 'ask', war_room: 'meet' };
const insideOf = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i]; const b = poly[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };

export function createOutside(renderer, canvas) {
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, 1, 0.12, 700); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let world = null; let layout = ''; let ways = null; let living = null; let actors = []; let me = null; let clock = 0; let cw = 1; let ch = 1; let focus = null; let pad = {}; let armed = true; let entered = null; let held = 0; let busy = {}; let fumes = null;
  const view = { yaw: 0, pitch: 0.2, far: 6.2, now: 6.2, at: new THREE.Vector3(), x: 0, y: 0 }; const steer = { x: 0, y: 0, run: false };
  const shade = new THREE.MeshBasicMaterial({ color: '#2a1608', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const disc = new THREE.CircleGeometry(0.29, 24).rotateX(-Math.PI / 2);
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: 0, depthWrite: false })); mark.position.y = 0.03; scene.add(mark);

  const body = async (id, art, free) => { const b = await makePerson(art); b.group.scale.setScalar(BIG); const shadow = new THREE.Mesh(disc, shade); return { id, art, free, body: b, face: await texture(`./room/head-${art}.webp`), high: b.high * BIG, shadow, hop: 0 }; };
  const gone = (a) => { scene.remove(a.body.group, a.shadow); a.body.drop(); };

  function resize() { cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; camera.aspect = cw / ch; camera.fov = cw < ch ? 62 : 50; }

  /** houses: [{ id, plot, art }]. team and villagers: [{ id, look, free }], the people who are not at work. */
  async function open({ houses, people, look }) {
    const key = JSON.stringify(houses.map((h) => [h.id, h.plot, h.art]));
    if (key !== layout) {
      if (world) { scene.remove(world.group); world.drop(); } layout = key; world = buildWorld(houses); scene.add(world.group); world.group.updateMatrixWorld(true);
      ways = makeWays(world.floor.map((p) => new THREE.Vector3(p.x, 0, p.z)), world.things, { cell: 0.3, body: 0.3 }); fumes = null;
      const rest = world.seats.map((s) => ({ shared: true, pos: s.pos, yaw: s.yaw, pose: 'sit', sit: 0.27 })); const ring = [200, 172, 160, 215].map((a) => ways.nearest(new THREE.Vector3(Math.sin((a * Math.PI) / 180) * 3.6, 0, -Math.cos((a * Math.PI) / 180) * 3.6)));
      living = new Living({ ways, seats: [], rest, front: ring, meet: new THREE.Vector3(4.4, 0, -2), eye: new THREE.Vector3(0, 0, 9), pace: 1.25, big: BIG }); actors.forEach((a) => { a.d.room = living; a.d.way = []; a.d.until = 0; });
    }
    const keep = Object.fromEntries(actors.map((a) => [a.id, a])); const cast = await Promise.all(people.map((p) => (keep[p.id]?.art === p.look ? keep[p.id] : body(p.id, p.look, p.free))));
    actors.forEach((a) => { if (!cast.includes(a)) { a.d.leave(); gone(a); } });
    for (const a of cast) if (!a.d) { const home = living.leisure({}); if (home.shared) home.by = a.id; a.d = new Dweller(a.id, a.body, home, living); a.d.want = 'rest'; a.d.until = clock + 2 + Math.random() * 14; scene.add(a.body.group, a.shadow); }
    living.people = cast.map((a) => a.d); actors = cast;
    if (me?.art !== look) { const old = me; me = await body('me', look); me.w = old?.w || new Walker(me.body); me.w.body = me.body; if (old) gone(old); else { me.w.put(new THREE.Vector3(0.6, 0, 12), Math.PI); view.at.copy(me.w.pos); } scene.add(me.body.group, me.shadow); }
    resize();
  }

  const doorOf = (id) => world?.doors.find((d) => d.id === id);
  /** Come out of a building: stand in front of its door, looking at the square. */
  function comeOut(id) { const d = doorOf(id); if (!d || !me) return; me.w.put(ways.nearest(d.front), d.out); view.yaw = d.out + 1.25; view.pitch = 0.18; view.at.copy(me.w.pos); armed = false; focus = null; view.now = 5; }
  function near() { // what you could do from here
    if (!world || !me) return null; const p = me.w.pos; let best = null; const add = (k, id, d, reach) => { if (d < reach && (!best || d < best.d)) best = { k, id, d }; };
    for (const a of actors) add('who', a.id, a.d.pos.distanceTo(p), 1.7); for (const d of world.doors) add(d.plot === 'board' ? 'board' : d.id == null ? 'plot' : 'door', d.id ?? d.plot, d.step.distanceTo(p), d.id == null ? 1.7 : 2.1); return best;
  }

  const hidden = (x, y, z) => world.things.some((t) => t.high > y && (t.poly ? insideOf(t.poly, x, z) : Math.hypot(x - t.x, z - t.z) < t.r + 0.25));
  const from = new THREE.Vector3(); const want = new THREE.Vector3();
  function aim(dt, instant) {
    const k = instant ? 1 : 1 - Math.exp(-dt * 7); const f = focus && actors.find((a) => a.id === focus); want.copy(f ? f.d.pos : me.w.pos); if (f) want.lerp(me.w.pos, 0.15); if (view.at.distanceTo(want) > 14) view.at.copy(want); view.at.lerp(want, k); held -= dt;
    if (!f && held < 0 && me.w.speed > 0.1) { const off = wrap(me.w.yaw + Math.PI - view.yaw); if (Math.abs(off) < 2.5) view.yaw += off * Math.min(1, dt * (me.w.by ? 0.9 : 1.3)); }
    const far = f ? (cw < ch ? 5.2 : 3.9) : view.far; const pitch = f ? 0.14 : view.pitch; from.set(Math.sin(view.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(view.yaw) * Math.cos(pitch)); const eye = 1.45;
    let free = far; for (let d = 0.6; d <= far + 0.3; d += 0.2) if (hidden(view.at.x + from.x * d, eye + from.y * d, view.at.z + from.z * d)) { free = Math.max(0.9, d - 0.45); break; } // walls never come between you and the camera
    view.now += (free - view.now) * (instant ? 1 : 1 - Math.exp(-dt * (free < view.now ? 14 : 3)));
    camera.position.set(view.at.x + from.x * view.now, Math.max(0.35, eye + from.y * view.now), view.at.z + from.z * view.now); camera.rotation.set(-pitch * 0.94, view.yaw, 0, 'YXZ');
    const gx = f ? ((pad.right || 0) - (pad.left || 0)) / 2 : 0; const gy = f ? ((pad.bottom || 0) - (pad.top || 0)) / 2 : -ch * 0.05; view.x += (gx - view.x) * k; view.y += (gy - view.y) * k; camera.setViewOffset(cw, ch, view.x, view.y, cw, ch); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }

  function show(a, pos, yaw, dt, more) {
    let lift = 0; if (a.hop > 0) { lift = Math.sin(a.hop * Math.PI) * 0.22; a.hop = Math.max(0, a.hop - dt * 2.4); } const deck = Math.hypot(pos.x, pos.z) > 26 ? 0.13 : 0; // up on the pier
    a.body.group.position.set(pos.x, lift + deck, pos.z); a.body.group.rotation.y = yaw; a.shadow.position.set(pos.x, 0.02 + deck, pos.z); a.body.move(dt, more.clock ?? clock + a.id.length * 1.7, { busy: 1, calm, ...more });
  }
  let last = 0;
  function frame(time, instant) {
    const dt = instant ? 0.016 : clamp((time - last) / 1000 || 0.016, 0, 0.05); last = time; if (!world || !me) return; clock += dt; living.clock = clock; if (!calm) breeze.value = clock; lamps.value = calm ? 0.5 : 0.5 + 0.3 * Math.sin(clock * 5.3) * Math.sin(clock * 2.1);
    if (me.w.step(dt, steer, view.yaw, ways, 2.7) && focus && me.w.by) focus = null; me.w.apart(actors.map((a) => a.d.pos), 0.62, ways);
    for (const a of actors) { a.d.step(dt, calm); const seat = !a.d.way.length && a.d.place.sit ? a.d.place.sit : 0; a.seat = seat; const you = facing(a.d.pos, me.w.pos); const off = wrap(you - a.d.yaw); const close = a.d.pos.distanceTo(me.w.pos) < 4; show(a, a.d.pos, a.d.yaw, dt, { speed: a.d.speed, seat, turn: close && Math.abs(off) < 1.6 ? THREE.MathUtils.radToDeg(clamp(off, -1, 1)) * 0.8 : 0 }); } // people look at you when you come by
    show(me, me.w.pos, me.w.yaw, dt, { speed: me.w.speed, clock: me.w.clock * 1.12 }); me.shadow.visible = true; me.body.pose = 'stand'; me.body.group.visible = view.now > 1.15;
    mark.material.opacity = Math.max(0, mark.material.opacity - dt * 0.9); mark.scale.setScalar(1 + (1 - mark.material.opacity) * 0.6);
    const door = world.doors.filter((d) => d.id != null).map((d) => [d, d.step.distanceTo(me.w.pos)]).sort((a, b) => a[1] - b[1])[0]; if (!armed && (!door || door[1] > 1.9)) armed = true; if (armed && door && door[1] < 0.62 && !focus) { armed = false; me.w.stop(); entered?.(door[0].id); }
    aim(dt, instant); world.lights.material.uniforms.px.value = (renderer.getPixelRatio() * ch) / (2 * Math.tan((camera.fov * Math.PI) / 360)); renderer.setClearColor('#8cc7ea', 1); renderer.render(scene, camera);
  }

  const v = new THREE.Vector3(); const ray = new THREE.Raycaster(); const seen = (p, y = 0) => { v.copy(p); v.y += y; v.applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * cw, y: ((1 - v.y) / 2) * ch, depth }; };
  const tall = (a) => a.high + (a.seat ? (a.seat + 0.045 - 0.34) * BIG : 0); const blockedView = (p, y) => { const d = v.copy(p).setY(y).sub(camera.position); const n = d.length(); const s = d.clone().divideScalar(n); for (let t = 0.5; t < n - 0.6; t += 0.5) if (hidden(camera.position.x + s.x * t, camera.position.y + s.y * t, camera.position.z + s.z * t)) return true; return false; };
  const floorAt = (x, y) => { v.set((x / cw) * 2 - 1, 1 - (y / ch) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); if (v.y > -0.02) return null; const t = -camera.position.y / v.y; return t > 45 ? null : new THREE.Vector3(camera.position.x + v.x * t, 0, camera.position.z + v.z * t); };
  return {
    open, resize, frame, comeOut, near, steer, camera,
    enter: (f) => { entered = f; }, act() {}, ids: () => actors.map((a) => a.id), artOf: (id) => actors.find((a) => a.id === id)?.art,
    /** Smoke rises from the chimneys of the buildings where somebody works. */
    working(list) { const key = JSON.stringify(list); if (!world || (fumes && busy === key)) return; busy = key; fumes = true; const at = Object.entries(world.smoke).filter(([id]) => list.includes(id)).flatMap(([, p]) => p); world.puff?.(at); },
    head(id) { const a = id === 'me' ? me : actors.find((x) => x.id === id); if (!a) return null; const p = seen(a.body.group.position, tall(a) + 0.05); return p.depth > 0.4 && p.depth < 10 && !blockedView(a.body.group.position, tall(a)) ? p : null; },
    /** The signs over the doors. */
    signs: () => (world ? world.doors.map((d) => { const p = seen(d.sign); const away = d.middle.distanceTo(me.w.pos); p.y = Math.max(p.y, 92); return { id: d.id ?? d.plot, kind: d.plot === 'board' ? 'board' : d.id == null ? 'plot' : 'door', ...p, away, show: p.depth > 1 && p.x > -80 && p.x < cw + 80 && d.step.distanceTo(me.w.pos) > 1.7 && (d.id != null || away < 11) && !(away < 9 && blockedView(d.sign, d.sign.y + 0.2)) }; }) : []),
    pick(x, y) {
      let best = null; for (const a of [me, ...actors]) { if (!a) continue; const t = seen(a.body.group.position, tall(a)); const f = seen(a.body.group.position); const half = ((f.y - t.y) * 0.5) / 2; if (f.depth > 0.5 && y > t.y && y < f.y && Math.abs(x - f.x) < half && (!best || f.depth < best.depth)) best = { id: a.id, depth: f.depth }; }
      if (best) return best.id; if (!world) return null; ray.setFromCamera(new THREE.Vector2((x / cw) * 2 - 1, 1 - (y / ch) * 2), camera); const { origin: o, direction: d } = ray.ray;
      for (let t = 1; t < 60; t += 0.25) { const px = o.x + d.x * t; const py = o.y + d.y * t; const pz = o.z + d.z * t; if (py < 0) return null; if (py < 9 && hidden(px, py, pz)) { const s = [...world.doors].sort((a, b) => Math.hypot(a.middle.x - px, a.middle.z - pz) - Math.hypot(b.middle.x - px, b.middle.z - pz))[0]; return s.id != null ? `door:${s.id}` : null; } } return null;
    },
    /** Walk to where somebody clicked, or to a door and through it. */
    walk(x, y) { const p = floorAt(x, y); if (!p || !me) return false; const q = ways.nearest(p); me.w.go(ways, q); focus = null; mark.position.set(q.x, 0.03, q.z); mark.material.opacity = 1; return true; },
    walkTo(id) { const d = world.doors.find((q) => (q.id ?? q.plot) === id); if (!d) return false; armed = true; me.w.go(ways, d.step, d.id != null ? () => { armed = false; entered?.(id); } : null); if (d.id == null) me.w.way.pop(); return true; },
    ring(id) { actors.forEach((a) => a.body.ring(a.id === id)); me?.body.ring(id === 'me'); }, focus(id, space) { focus = actors.some((a) => a.id === id) ? id : null; pad = space || {}; const a = actors.find((x) => x.id === id); if (a) { a.hop = 1; me.w.stop(); view.yaw = facing(a.d.pos, me.w.pos.distanceTo(a.d.pos) > 6 ? camera.position : me.w.pos) + 0.35; } },
    hop(id) { const a = actors.find((x) => x.id === id); if (a) a.hop = 1; }, visit() {}, cheer() { actors.forEach((a) => { a.hop = 1; a.d.want = 'cheer'; a.d.until = clock; }); }, look() {},
    drag(dx, dy) { view.yaw -= dx * 0.0055; view.pitch = clamp(view.pitch + dy * 0.004, 0.02, 1.25); held = 2.5; }, turn(d) { view.yaw += (d * Math.PI) / 180; held = 2.5; }, zoom(by) { view.far = clamp(view.far * by, 1.6, 24); if (by > 1 && view.far > 9) view.pitch = clamp(view.pitch + (by - 1) * 0.6, 0.02, 0.95); }, rest() { Object.assign(view, { far: 6.2, pitch: 0.2, yaw: me ? me.w.yaw + Math.PI : 0 }); },
    debug: () => ({ world, ways, me, actors, view, living }),
  };
}
