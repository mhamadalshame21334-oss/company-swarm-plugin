// The place you walk through with your own eyes: the square with a building for every company, and the office floors inside them.
import * as THREE from 'three';
import { makeCables } from './cables.js';
import { Dweller, Living, Walker, facing, makeWays } from './life.js';
import { buildOffice } from './office.js';
import { breeze } from './paints.js';
import { makePerson } from './people.js';
import { lamps, setLight, texture } from './room.js';
import { glass, makeScreen } from './screens.js';
import { BIG, buildWorld } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const TAU = Math.PI * 2; const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const DOES = { working: 'desk', blocked: 'ask', war_room: 'meet', waiting: 'rest', idle: 'desk', done: 'rest' }; const EYE = 1.5; const REST = { pitch: 0.05, far: 0 };
const insideOf = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i]; const b = poly[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(60, 1, 0.08, 700); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const cables = makeCables(scene);
  let set = null; let layout = ''; let ways = null; let living = null; let actors = []; let me = null; let clock = 0; let cw = 1; let ch = 1; let focus = null; let pad = {}; let armed = true; let entered = null; let held = 0; let fumes = ''; let bob = 0;
  let work = {}; let links = []; let boardAt = 0; let boardId = null; let screens = []; const steer = { x: 0, y: 0, turn: 0, run: false }; const view = { yaw: 0, now: 0, x: 0, y: 0, ...REST };
  const shade = new THREE.MeshBasicMaterial({ color: '#2a1608', transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const disc = new THREE.CircleGeometry(0.29, 24).rotateX(-Math.PI / 2);
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: 0, depthWrite: false })); mark.position.y = 0.05; scene.add(mark);

  const body = async (id, art) => { const b = await makePerson(art); b.group.scale.setScalar(BIG); return { id, art, body: b, face: await texture(`./room/head-${art}.webp`), high: b.high * BIG, shadow: new THREE.Mesh(disc, shade), hop: 0, seat: 0 }; };
  const gone = (a) => { scene.remove(a.body.group, a.shadow); a.body.drop(); };
  let sharp = Math.min(devicePixelRatio || 1, 2); let before = 0; let slow = 0; // on a slow computer the picture gets a little softer, so walking stays smooth
  const pace = (t) => { const d = t - before; before = t; if (d > 0 && d < 400) slow = slow * 0.97 + d * 0.03; if (slow > 30 && sharp > 0.7) { sharp = Math.max(0.7, sharp * 0.8); slow = 16; resize(); } };
  function resize() { cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; renderer.setPixelRatio(sharp); renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.fov = cw < ch ? 72 : 58; }

  function build(place) {
    for (const s of screens) s.drop(); screens = []; if (set) { scene.remove(set.group); set.drop(); } cables.clear(); fumes = ''; boardId = null;
    set = place.kind === 'floor' ? buildOffice(place) : buildWorld(place.houses); scene.add(set.group); set.group.updateMatrixWorld(true); const V = (p) => new THREE.Vector3(p.x, 0, p.z);
    ways = makeWays(set.floor.map(V), set.things, set.inside ? { cell: 0.2, body: 0.25 } : { cell: 0.3, body: 0.3 });
    if (set.desks) for (const d of set.desks) { d.screen = makeScreen(); screens.push(d.screen); d.glass = glass(d.screen.map, d.corner); set.group.add(d.glass); d.screen.show(null); d.screen.tick(0, 0); }
    living = new Living({ ways, seats: [], rest: set.rest || [], front: set.sides || [new THREE.Vector3()], meet: set.meet || new THREE.Vector3(), eye: me.w.pos, pace: 1.35, big: BIG });
  }

  /** place: { kind: 'square', houses } or { kind: 'floor', key, floor, department, colour, people, sockets }. people: [{ id, look }], at their desks. from: the door you come in through. */
  async function open(place, people, look, from) {
    if (me?.art !== look) { const old = me; const next = await body('me', look); next.w = old?.w || new Walker(next.body); next.w.body = next.body; if (old) gone(old); me = next; scene.add(me.body.group, me.shadow); }
    const cast = await Promise.all(people.map((p) => actors.find((a) => a.id === p.id && a.art === p.look) || body(p.id, p.look))); const key = JSON.stringify(place); const moved = key !== layout;
    if (moved) { actors.forEach((a) => { scene.remove(a.body.group, a.shadow); a.d.leave(); a.d = null; a.home = null; }); const same = layout && JSON.parse(layout).key === place.key && set; const keep = same && [me.w.pos.clone(), me.w.yaw]; layout = key; build(place); if (keep) me.w.put(ways.nearest(keep[0]), keep[1]); else arrive(from); }
    actors.forEach((a) => { if (!cast.includes(a)) { a.d?.leave(); gone(a); } }); const taken = new Set(cast.map((a) => a.home).filter(Boolean));
    for (const a of cast) if (!a.d) { a.home = set.desks?.find((d) => !taken.has(d)) || living.leisure({}); taken.add(a.home); if (a.home.shared) a.home.by = a.id; a.d = new Dweller(a.id, a.body, a.home, living); a.d.until = clock + Math.random() * 5; scene.add(a.body.group, a.shadow); }
    living.people = cast.map((a) => a.d); actors = cast; if (focus && !actors.some((a) => a.id === focus)) focus = null; act(work, links); resize(); return moved;
  }
  function arrive(from) { // stand in front of the door you came through
    const d = from && set.doors.find((x) => x.id === from || (from.kind && x.kind === from.kind)); focus = null; armed = false; Object.assign(view, REST, { now: 0 });
    if (d) { me.w.put(ways.nearest(d.front), d.out + Math.PI); view.yaw = d.out + Math.PI; if (set.inside) view.yaw = d.kind === 'lift' ? Math.atan2(me.w.pos.x + 0.6, me.w.pos.z - 0.6) : view.yaw; } else { me.w.put(ways.nearest(set.start?.pos || new THREE.Vector3(0, 0, 13.5)), 0); view.yaw = set.start?.yaw || 0; } held = 0;
  }

  /** What everybody is doing: { id: { status, k, name, doing, title, lines, dir } }, and the cables between them. */
  function act(all, cords = links) {
    work = all; links = cords; if (!set?.desks) { cables.clear(); return; } const at = { ...set.wires };
    for (const a of actors) { const w = all[a.id]; if (!w) continue; a.d.set(w.asleep ? 'desk' : DOES[w.status] || 'desk', w.asleep || w.status === 'idle' ? 0 : w.k === 'read' || w.k === 'search' ? 0.45 : 1); if (a.home.plug) at[a.id] = a.home.plug; a.home.screen?.show(w.asleep ? null : w.status === 'working' ? { id: a.id, ...w } : { id: a.id, k: w.status === 'blocked' ? 'ask' : 'wait', title: w.title, lines: w.lines || [] }); }
    cables.show(cords, at); turnBoard(true);
  }
  function turnBoard(stay) {
    const board = set?.board; if (!board) return; const here = actors.map((a) => a.id).filter((id) => work[id] && !work[id].asleep); const busy = here.filter((id) => work[id].status === 'working'); const pool = busy.length ? busy : here; if (!pool.length) { board.show(null); boardId = null; return; }
    boardId = focus && here.includes(focus) ? focus : stay && pool.includes(boardId) ? boardId : pool[(pool.indexOf(boardId) + 1) % pool.length]; board.show({ id: boardId, ...work[boardId], lines: work[boardId].lines || [], face: actors.find((a) => a.id === boardId)?.face }); if (!stay) boardAt = clock + 8;
  }

  const hidden = (x, y, z) => (set.inside && (y > 3.5 || !insideOf(set.floor, x, z))) || set.things.some((t) => t.high > y && (t.poly ? insideOf(t.poly, x, z) : Math.hypot(x - t.x, z - t.z) < t.r + 0.25));
  function near() { // what you could do from here
    if (!set || !me) return null; const p = me.w.pos; let best = null; const add = (k, id, d, reach) => { if (d < reach && (!best || d < best.d)) best = { k, id, d }; };
    for (const a of actors) add('who', a.id, a.d.pos.distanceTo(p), 1.9); for (const d of set.doors) add(d.kind, d.id, d.step.distanceTo(p), 1.9); return best;
  }

  const dir = new THREE.Vector3();
  function aim(dt, instant) { // your eyes. With the wheel you can step out of yourself and look over your own shoulder
    const k = instant ? 1 : 1 - Math.exp(-dt * 7); const f = focus && actors.find((a) => a.id === focus); const p = me.w.pos; held -= dt; if (steer.turn) view.yaw -= steer.turn * dt * 2.3;
    if (f && !me.w.by) { const h = f.body.group.position; const d = Math.max(0.6, Math.hypot(h.x - p.x, h.z - p.z)); view.yaw += wrap(Math.atan2(p.x - h.x, p.z - h.z) - view.yaw) * k; view.pitch += (clamp(Math.atan2(EYE - tall(f) * 0.86, d), -0.4, 0.5) - view.pitch) * k; } else if (held < 0 && me.w.way.length) view.yaw += wrap(me.w.yaw + Math.PI - view.yaw) * Math.min(1, dt * 3);
    dir.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)); let free = view.far; for (let d = 0.4; d <= view.far + 0.2; d += 0.15) if (hidden(p.x + dir.x * d, EYE + dir.y * d, p.z + dir.z * d)) { free = Math.max(0, d - 0.4); break; }
    view.now += (free - view.now) * (instant ? 1 : 1 - Math.exp(-dt * (free < view.now ? 14 : 5))); bob += dt * me.w.speed * (steer.run ? 13 : 9.5); const up = calm || view.now > 0.5 ? 0 : Math.sin(bob) * 0.022 * me.w.speed; const deck = !set.inside && Math.hypot(p.x, p.z) > 26 ? 0.13 : 0;
    camera.position.set(p.x + dir.x * view.now, Math.max(0.3, EYE + deck + up + dir.y * view.now), p.z + dir.z * view.now); camera.rotation.set(-view.pitch, view.yaw, 0, 'YXZ');
    const gx = f ? ((pad.right || 0) - (pad.left || 0)) / 2 : 0; const gy = f ? ((pad.bottom || 0) - (pad.top || 0)) / 2 : 0; view.x += (gx - view.x) * k; view.y += (gy - view.y) * k; camera.setViewOffset(cw, ch, view.x, view.y, cw, ch); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }

  function show(a, pos, yaw, dt, more) { let lift = 0; if (a.hop > 0) { lift = Math.sin(a.hop * Math.PI) * 0.2; a.hop = Math.max(0, a.hop - dt * 2.4); } a.body.group.position.set(pos.x, lift, pos.z); a.body.group.rotation.y = yaw; a.shadow.position.set(pos.x, 0.035, pos.z); a.shadow.visible = !a.seat && a.body.group.visible; a.body.move(dt, more.clock ?? clock + a.id.length * 1.7, { busy: 1, calm, ...more }); }
  let last = 0;
  function frame(time, instant) {
    if (!instant) pace(time); const dt = instant ? 0.016 : clamp((time - last) / 1000 || 0.016, 0, 0.05); last = time; if (!set || !me) return; clock += dt; living.clock = clock; if (!calm) { breeze.value = clock; cables.move(dt); } lamps.value = calm ? 0.5 : 0.5 + 0.3 * Math.sin(clock * 5.3) * Math.sin(clock * 2.1);
    me.w.step(dt, steer, view.yaw, ways, set.inside ? 2.3 : 3.2); if (focus && me.w.by) { focus = null; cables.only(null); } if (!focus) me.w.apart(actors.map((a) => a.d.pos), 0.6, ways);
    for (const a of actors) { a.d.step(dt, calm); a.seat = !a.d.way.length && a.d.place.sit ? a.d.place.sit : 0; const off = wrap(facing(a.d.pos, me.w.pos) - a.d.yaw); const close = a.d.pos.distanceTo(me.w.pos) < (a.id === focus ? 4 : 1.8); const asleep = work[a.id]?.asleep; show(a, a.d.pos, a.d.yaw, dt, { speed: a.d.speed, seat: a.seat, busy: a.d.busy, calm: calm || asleep, turn: close && !asleep && Math.abs(off) < 2.2 ? THREE.MathUtils.radToDeg(clamp(off, -1.1, 1.1)) * 0.9 : 0 }); } // people look up when you come to them
    show(me, me.w.pos, me.w.yaw, dt, { speed: me.w.speed, clock: me.w.clock * 1.12 }); me.body.pose = 'stand'; me.body.group.visible = me.shadow.visible = view.now > 1.1; mark.material.opacity = Math.max(0, mark.material.opacity - dt * 0.9); mark.scale.setScalar(1 + (1 - mark.material.opacity) * 0.6);
    const door = set.doors.filter((d) => d.kind === 'door' || d.kind === 'out').map((d) => [d, d.step.distanceTo(me.w.pos)]).sort((a, b) => a[1] - b[1])[0]; if (!armed && (!door || door[1] > 1.2)) armed = true; if (armed && door && door[1] < 0.55 && !focus) { armed = false; me.w.stop(); entered?.(door[0].kind, door[0].id); }
    if (set.board) { if (clock > boardAt) turnBoard(false); set.board.tick(dt, clock); for (const s of screens) s.tick(dt, clock); } aim(dt, instant); set.lights.material.uniforms.px.value = (renderer.getPixelRatio() * ch) / (2 * Math.tan((camera.fov * Math.PI) / 360)); renderer.setClearColor('#8cc7ea', 1); renderer.render(scene, camera);
  }

  const v = new THREE.Vector3(); const ray = new THREE.Raycaster(); const seen = (p, y = 0) => { v.copy(p); v.y += y; v.applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * cw, y: ((1 - v.y) / 2) * ch, depth }; };
  const tall = (a) => a.high + (a.seat ? (a.seat + 0.045 - 0.34) * BIG : 0); const behind = (p, y) => { const d = v.copy(p).setY(y).sub(camera.position); const n = d.length(); const s = d.clone().divideScalar(n); for (let t = 0.5; t < n - 0.6; t += 0.5) if (hidden(camera.position.x + s.x * t, camera.position.y + s.y * t, camera.position.z + s.z * t)) return true; return false; };
  const floorAt = (x, y) => { v.set((x / cw) * 2 - 1, 1 - (y / ch) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); if (v.y > -0.02) return null; const t = -camera.position.y / v.y; return t > 45 ? null : new THREE.Vector3(camera.position.x + v.x * t, 0, camera.position.z + v.z * t); };
  return {
    open, resize, frame, act, near, light: setLight, renderer, camera, onEnter: (f) => { entered = f; }, outdoors: () => !!set && !set.inside, ids: () => actors.map((a) => a.id), steer(x, y, run, turn = 0) { Object.assign(steer, { x, y, run, turn }); },
    /** Smoke rises from the buildings where somebody works. */
    working(list) { const key = JSON.stringify(list); if (!set?.puff || fumes === key) return; fumes = key; set.puff(Object.entries(set.smoke).filter(([id]) => list.includes(id)).flatMap(([, p]) => p)); },
    head(id) { const a = actors.find((x) => x.id === id); if (!a) return null; const p = seen(a.body.group.position, tall(a) + 0.07); return p.depth > 0.4 && p.depth < 14 ? p : null; },
    /** The words over doors and cable plugs. */
    signs: () => (set ? [...set.doors.map((d) => { const p = seen(d.sign); const away = d.middle.distanceTo(me.w.pos); p.y = Math.max(p.y, 92); const big = d.kind === 'door'; return { id: d.id, kind: d.kind, ...p, away, show: p.depth > 0.8 && p.x > -80 && p.x < cw + 80 && d.step.distanceTo(me.w.pos) > 1.2 && (big || away < 12) && (set.inside || !(away < 9 && behind(d.sign, d.sign.y + 0.2))) }; }), ...Object.entries(set.wires || {}).map(([id, at]) => { const p = seen(at); return { id: `wire:${id}`, kind: 'wire', who: id, ...p, away: 0, show: p.depth > 0.6 && p.depth < 5.5 && p.x > 0 && p.x < cw }; })] : []),
    pick(x, y) {
      let best = null; for (const a of [view.now > 1.1 && me, ...actors]) { if (!a) continue; const t = seen(a.body.group.position, tall(a)); const f = seen(a.body.group.position); const half = ((f.y - t.y) * 0.5) / 2; if (f.depth > 0.4 && y > t.y && y < f.y && Math.abs(x - f.x) < half && (!best || f.depth < best.depth)) best = { id: a.id, depth: f.depth }; }
      if (!set) return null; ray.setFromCamera(new THREE.Vector2((x / cw) * 2 - 1, 1 - (y / ch) * 2), camera); const { origin: o, direction: d } = ray.ray;
      if (set.desks) for (const s of [...set.desks, ...(set.boardGlass && boardId ? [{ glass: set.boardGlass, id: boardId }] : [])]) { const hit = ray.intersectObject(s.glass)[0]; const id = s.id || actors.find((a) => a.home === s)?.id; if (hit && id && (!best || hit.distance < best.depth)) best = { id: `screen:${id}`, depth: hit.distance }; }
      if (best) return best.id; for (let t = 0.6; t < 60; t += 0.25) { const px = o.x + d.x * t; const py = o.y + d.y * t; const pz = o.z + d.z * t; if (py < 0) return null; if (set.inside) { const s = set.doors.find((q) => py < 2.5 && Math.hypot(q.middle.x - px, q.middle.z - pz) < 0.85); if (s) return `door:${s.id}`; if (!insideOf(set.floor, px, pz)) return null; } else if (py < 26 && hidden(px, py, pz)) { const s = [...set.doors].sort((a, b) => Math.hypot(a.middle.x - px, a.middle.z - pz) - Math.hypot(b.middle.x - px, b.middle.z - pz))[0]; return s.kind === 'plot' ? null : `door:${s.id}`; } } return null;
    },
    /** Walk to where somebody clicked, or to a door and through it. */
    walk(x, y) { const p = floorAt(x, y); if (!p || !me) return false; const q = ways.nearest(p); me.w.go(ways, q); focus = null; cables.only(null); held = 0; mark.position.set(q.x, 0.05, q.z); mark.material.opacity = 1; return true; },
    walkTo(id) { const d = set.doors.find((q) => String(q.id) === String(id)); if (!d) return false; focus = null; held = 0; armed = false; me.w.go(ways, d.step, () => { armed = false; entered?.(d.kind, d.id); }); return true; },
    ring(id) { actors.forEach((a) => a.body.ring(a.id === id)); },
    /** Go and stand with somebody, so that you see their face and their screen. */
    focus(id, space) {
      const a = actors.find((x) => x.id === id); const was = focus; focus = a ? id : null; pad = space || {}; cables.only(focus); if (!a) return; turnBoard(true); if (was === id) return; a.hop = 1; let spot = null; let score = 1e9;
      for (const r of [1.8, 2.1, 2.5]) for (let i = 0; i < 20; i++) { const t = (i / 20) * TAU; const p = new THREE.Vector3(a.d.pos.x + Math.sin(t) * r, 0, a.d.pos.z + Math.cos(t) * r); if (!ways.free(p.x, p.z)) continue; const s = Math.abs(Math.abs(wrap(t - a.d.yaw)) - (a.d.place.sit ? 1.15 : 0.2)) * 2 + p.distanceTo(me.w.pos) * 0.06 + Math.abs(r - 2.1); if (s < score) { score = s; spot = p; } } if (spot) me.w.go(ways, spot);
    },
    hop(id) { const a = actors.find((x) => x.id === id); if (a) a.hop = 1; }, visit(from, to, carry) { const a = actors.find((x) => x.id === from); const b = actors.find((x) => x.id === to); if (a && b) a.d.visitTo(b.d, carry); }, cheer() { actors.forEach((a) => { a.hop = 1; a.d.want = 'cheer'; a.d.until = clock; }); },
    drag(dx, dy) { view.yaw -= dx * 0.0045; view.pitch = clamp(view.pitch + dy * 0.0035, view.far ? -0.05 : -1.15, 1.2); held = 3; }, turn(d) { view.yaw -= (d * Math.PI) / 180; held = 3; }, rest() { Object.assign(view, REST); },
    zoom(by) { const was = view.far; view.far = by > 1 ? clamp(Math.max(0.9, was) * by, 0, set?.inside ? 7 : 24) : was * by < 1.15 ? 0 : was * by; if (view.far > 1 && view.pitch < 0.18) view.pitch = 0.18; if (!view.far && was) view.pitch = REST.pitch; }, debug: () => ({ set, ways, me, actors, view, living, cables, scene, camera }),
  };
}
