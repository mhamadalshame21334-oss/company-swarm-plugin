// Looks into a real 3D room: turn around it, rise, zoom in, follow a person. The people in it walk, sit down and work.
import * as THREE from 'three';
import { makeAir } from './air.js';
import { Dweller, Living, Walker, facing, makeWays } from './life.js';
import { makePerson, makeDesk, makeLaptop } from './people.js';
import { buildRoom, lamps, paint, setLight, texture } from './room.js';
import { glass, makeScreen } from './screens.js';

const rad = THREE.MathUtils.degToRad;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DOES = { working: 'desk', blocked: 'ask', war_room: 'meet', waiting: 'rest', idle: 'rest', done: 'rest' };

export function createRoomView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // paintings are shown exactly as drawn
  const world = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(); const MID = new THREE.Vector3(0, 1.2, -8.2); // the middle of the room
  let eye = { w: 1344, h: 756, f: 820, horizon: 250, height: 3 }; let REST = { turn: 0, high: 3, far: 8.2 }; // the painter's own place
  let sides = 58;
  const rooms = new Map(); let room = null; let actors = []; let people = {}; let focus = null; let pad = {}; let living = null; let work = {}; let boardAt = 0; let boardId = null;
  const now = { ...REST, at: MID.clone(), x: 0, y: 0 }; const goal = { ...REST }; const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let clock = 0; let cw = 1; let ch = 1; let size = 1;

  const steer = { x: 0, y: 0, run: false }; let me = null; let along = false; let zoomed = 1; let leave = null; let armed = false; // you, in this room. along: the camera walks with you

  // ---------- the room, its ways and its screens ----------
  async function ready(name) {
    const r = await buildRoom(name); const { life, stand, eye: { kAt, spot, on, height } } = r.userData; const P = ([x, y], h = 0) => on(x, y, h);
    const floor = life.floor.map((p) => P(p)); r.userData.air = makeAir(life.sparkle || [], r.userData.eye); r.add(r.userData.air.points);
    const seat = (s) => { const pos = P(s.at); return { ...s, pos, yaw: facing(pos, P(s.face)), pose: 'type' }; };
    const desk = (d) => { const p = P(d.at); const yaw = rad(d.turn); return { made: true, desk: p, yaw, pos: new THREE.Vector3(p.x - Math.sin(yaw) * 0.42, 0, p.z - Math.cos(yaw) * 0.42), sit: 0.34, pose: 'type' }; };
    r.userData.seats = [...life.seats.map(seat), ...life.desks.map(desk)];
    r.userData.rest = life.rest.map((s) => ({ ...s, shared: true, pos: P(s.at), yaw: facing(P(s.at), P(s.face)), pose: s.pose || 'sit' }));
    r.userData.front = life.front.map((p) => P(p)); r.userData.door = P(life.door); r.userData.meet = P(life.meet); r.userData.floor = floor; r.userData.stand = stand;
    r.userData.shadows = new Map(); const screens = (r.userData.screens = {}); const from = new THREE.Vector3(0, height, 0);
    for (const [id, s] of Object.entries(life.screens || {})) { // glass on a painted monitor, a little in front of it
      const k = s.k || kAt(s.y, s.h); const c = s.on.map(([x, y]) => { const p = spot(x, y, k); return p.addScaledVector(from.clone().sub(p).normalize(), s.out); });
      const screen = makeScreen(); screens[id] = screen; r.add(glass(screen.map, c));
    }
    if (life.board) { // the big board that shows everybody's work in turn
      const b = life.board; const w = b.wall && r.userData.eye.wallOf(...b.wall); const c = b.on.map(([x, y]) => spot(x, y, w ? w.k(x) * 0.99 : b.k)); const board = makeScreen({ w: 512, h: Math.round((512 * c[0].distanceTo(c[3])) / c[0].distanceTo(c[1])), big: true }); r.userData.board = board;
      const m = glass(board.map, c); m.userData.board = true; r.add(m); r.userData.boardGlass = m;
      const mid = c[0].clone().add(c[2]).multiplyScalar(0.5); const wide = c[0].distanceTo(c[1]); const high = c[0].distanceTo(c[3]); const across = c[1].clone().sub(c[0]).normalize(); const up = c[0].clone().sub(c[3]).normalize(); const back = across.clone().cross(up);
      const frame = new THREE.Group(); frame.matrix.makeBasis(across, up, back); frame.quaternion.setFromRotationMatrix(frame.matrix); frame.position.copy(mid);
      const wood = paint('#8f5f3a'); const ink = paint('#4a2d20', { shell: 0.012 }); const t = 0.075; const bar = (w, h, x, y) => { const g = new THREE.BoxGeometry(w, h, 0.09); for (const q of [wood, ink]) { const n = new THREE.Mesh(g, q); n.position.set(x, y, 0); frame.add(n); } };
      bar(wide + t * 2, t, 0, high / 2 + t / 2); bar(wide + t * 2, t, 0, -high / 2 - t / 2); bar(t, high, -wide / 2 - t / 2, 0); bar(t, high, wide / 2 + t / 2, 0); const rear = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.03), wood); rear.position.z = -0.03; frame.add(rear); r.add(frame);
    }
    return r;
  }

  const shade = new THREE.MeshBasicMaterial({ color: '#2a1608', transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const disc = new THREE.CircleGeometry(0.2, 24).rotateX(-Math.PI / 2);

  async function open(name, team, casting, villagers, myLook) {
    if (!rooms.has(name)) rooms.set(name, ready(name)); const next = await rooms.get(name); const { userData: u } = next;
    const jobs = team.map((t) => ({ id: t.id, look: casting[t.id] || 'x-office-front' })); const taken = new Set(jobs.map((j) => j.look));
    if (villagers) u.people.forEach((_, i) => { if (!taken.has(`${name}-${i}`) && jobs.length < 7) jobs.push({ id: `villager:${name}:${i}`, look: `${name}-${i}`, free: true }); });
    const same = room === next; const keep = same ? people : {}; // people who stay keep doing what they do
    const cast = await Promise.all(jobs.map(async (j) => (keep[j.id]?.art === j.look ? keep[j.id] : { id: j.id, art: j.look, free: j.free, body: await makePerson(j.look), face: await texture(`./room/head-${j.look}.webp`), hop: 0, high: 0 })));
    if (!same) { if (room) world.remove(room); room = next; world.add(room); eye = u.eye; MID.set(...(u.life.middle || [0, 1.2, -8.2])); REST = { turn: 0, high: eye.height, far: -MID.z }; sides = u.life.turn || 58; back.setStyle(u.life.air || '#3b2f27', THREE.LinearSRGBColorSpace); resize(); Object.assign(goal, REST); Object.assign(now, REST); now.at.copy(MID); }
    actors.forEach((a) => { if (!cast.includes(a)) { world.remove(a.body.group, a.shadow, ...(a.props || [])); a.d.leave(); a.body.drop(); a.screen?.drop?.(); } });
    // desks: the one from the picture first, then any free one, then a new little desk
    const seats = u.seats; const used = new Set(cast.filter((a) => a.home).map((a) => a.home)); const workers = cast.filter((a) => !a.free);
    for (const a of workers) if (!a.home) { const own = seats.find((s) => s.like != null && `${name}-${s.like}` === a.art && !used.has(s)); if (own) { a.home = own; used.add(own); } }
    for (const a of workers) if (!a.home) { a.home = seats.find((s) => !used.has(s)) || { ...seats[seats.length - 1], pos: seats[seats.length - 1].pos.clone().add(new THREE.Vector3(0.4, 0, 0.3)) }; used.add(a.home); }
    const extra = [];
    for (const a of workers) {
      if (!a.props) { a.props = [];
        if (a.home.made) { a.screen = makeScreen(); const d = makeDesk(a.screen, u.life.wood); d.position.copy(a.home.desk); d.rotation.y = a.home.yaw + Math.PI; a.props.push(d); }
        if (a.home.laptop) { a.screen = makeScreen(); const [[x, y], h] = a.home.laptop; const d = makeLaptop(a.screen); d.position.copy(u.eye.on(x, y, h)); d.rotation.y = a.home.yaw + Math.PI; a.props.push(d); }
        if (u.screens[a.home.screen]) a.screen = { ...u.screens[a.home.screen], drop: null };
        if (a.props.length) world.add(...a.props);
      }
      if (a.home.made) extra.push({ x: a.home.desk.x, z: a.home.desk.z, r: 0.3 });
    }
    const ways = makeWays(u.floor, [...u.stand, ...extra]);
    const old = living; living = new Living({ ways, seats, rest: u.rest, front: u.front, meet: u.meet, eye: new THREE.Vector3(0, 0, 0) }); living.clock = old?.clock || 0; if (!same) u.rest.forEach((p) => { p.by = null; });
    for (const a of cast) {
      if (!a.d) {
        const home = a.home || living.leisure({}); if (home.shared) home.by = a.id;
        a.d = new Dweller(a.id, a.body, home, living); a.d.want = a.free ? 'rest' : 'desk'; a.d.until = Math.random() * 8 + living.clock; a.high = a.body.high; a.shadow = new THREE.Mesh(disc, shade); world.add(a.body.group, a.shadow);
      }
      a.d.room = living;
    }
    if (myLook && me?.art !== myLook) { const old = me; const body = await makePerson(myLook); me = { art: myLook, body, high: body.high, w: old?.w || new Walker(body), shadow: new THREE.Mesh(disc, shade) }; me.w.body = body; if (old) { world.remove(old.body.group, old.shadow); old.body.drop(); } world.add(body.group, me.shadow); }
    if (me && !same) { u.exit ||= ways.nearest(u.door); const inward = facing(u.exit, u.meet); me.w.put(u.exit, inward); along = false; armed = false; zoomed = 1; mat.position.set(u.exit.x, 0.012, u.exit.z); }
    living.people = cast.map((a) => a.d); actors = cast; people = Object.fromEntries(actors.map((a) => [a.id, a])); act(work);
    actors.forEach((a) => move(a, 0.001, 0, true)); if (focus && !people[focus]) focus = null;
  }

  /** What everybody is doing: { id: { status, k, name, doing, title, lines, dir } } */
  function act(all) {
    work = all;
    for (const a of actors) {
      const w = all[a.id]; if (!w || a.free) continue; a.d.set(DOES[w.status] || 'desk', w.k === 'read' || w.k === 'search' ? 0.45 : 1);
      a.screen?.show(w.status === 'working' ? { id: a.id, ...w } : { id: a.id, k: w.status === 'blocked' ? 'ask' : 'wait', title: w.title, lines: w.lines });
    }
    turnBoard(true);
  }
  function turnBoard(stay) {
    const board = room?.userData.board; if (!board) return; const list = Object.keys(work).filter((id) => work[id].status === 'working'); const pool = list.length ? list : Object.keys(work);
    if (!pool.length) { board.show(null); return; } const chosen = focus && work[focus] ? focus : stay && pool.includes(boardId) ? boardId : pool[(pool.indexOf(boardId) + 1) % pool.length];
    boardId = chosen; board.show({ id: chosen, ...work[chosen], face: people[chosen]?.face }); if (!stay) boardAt = clock + 8;
  }

  function resize() { cw = canvas.clientWidth || 1; ch = canvas.clientHeight || 1; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(cw, ch, false); size = cw < ch ? (ch / eye.h) * 0.74 : Math.max(cw / eye.w, ch / eye.h); }
  const mat = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd25a', transparent: true, opacity: 0.75, depthWrite: false })); world.add(mat); // the way out
  const want = new THREE.Vector3();
  function aim(dt, instant) {
    const k = instant || calm ? 1 : 1 - Math.exp(-dt * 5); const f = (focus && people[focus]) || (along && me ? { d: { pos: me.w.pos, seat: 0 }, high: me.high, you: true } : null);
    lean.x += (lean.tx - lean.x) * Math.min(1, dt * 3); lean.y += (lean.ty - lean.y) * Math.min(1, dt * 3);
    want.copy(MID); if (f) want.copy(f.d.pos).setY((f.d.seat ? f.d.seat * 0.5 : 0) + f.high * 0.5);
    else { const closer = clamp((REST.far - goal.far) / REST.far, 0, 1); want.y += closer * 0.2; }
    now.at.lerp(want, k); now.turn += (goal.turn - now.turn) * k; now.high += ((f ? now.at.y + (0.55 * eye.f) / 820 + (goal.high - REST.high) * 0.5 + (f.you ? 0.55 : 0) : goal.high) - now.high) * k; now.far += ((f ? Math.min(REST.far * 1.1, ((cw < ch ? 4.4 : 3.3) * (f.you ? 1.5 * zoomed : 1) * eye.f) / 820) : goal.far) - now.far) * k;
    const sway = calm ? 0 : Math.sin(clock * 0.21) * 1.3; const turn = rad(now.turn + sway + lean.x * 2.2);
    const high = now.high + lean.y * 0.12;
    camera.position.set(now.at.x + Math.sin(turn) * now.far, high, now.at.z + Math.cos(turn) * now.far); camera.rotation.set(0, turn, 0); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    // Like the painter, keep upright lines upright: slide the picture instead of tilting the head
    const F = eye.f * size; const gx = f ? ((pad.left || 0) - (pad.right || 0)) / 2 : 0; const gy = f ? ((pad.top || 0) - (pad.bottom || 0)) / 2 : (cw < ch ? 24 : room?.userData.life.lift ?? -30) * size; // on wide screens a little higher, so the buttons below do not hide the people
    now.x += (gx - now.x) * k; now.y += (gy - now.y) * k;
    lastTurn = turn; const horizon = ch / 2 + now.y - (F * (high - now.at.y)) / now.far; const n = Math.max(0.25, now.far * 0.1); const z = now.far * 1.6 + 60; const m = camera.projectionMatrix.elements;
    m.fill(0); m[0] = (2 * F) / cw; m[5] = (2 * F) / ch; m[8] = -(2 * now.x) / cw; m[9] = -(1 - (2 * horizon) / ch); m[10] = -(z + n) / (z - n); m[11] = -1; m[14] = (-2 * z * n) / (z - n);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); return turn;
  }

  const wrap = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  function move(a, dt, turn, quick) {
    const { d, body } = a; d.step(dt, calm); const g = body.group; const seat = !d.way.length && d.place.sit ? d.place.sit : 0; d.seat = seat; let lift = 0;
    if (a.hop > 0) { lift = Math.sin(a.hop * Math.PI) * 0.16; a.hop = Math.max(0, a.hop - dt * 2.4); }
    g.position.set(d.pos.x, lift, d.pos.z); g.rotation.y = d.yaw; a.shadow.position.set(d.pos.x, 0.006, d.pos.z);
    // like in a cartoon, a head never stays in pure profile: it turns a little towards you
    const you = Math.atan2(camera.position.x - d.pos.x, camera.position.z - d.pos.z); const off = wrap(you - d.yaw); const look = Math.abs(off) < 0.5 ? off * 0.5 : Math.abs(off) < 2.1 ? clamp(off, -1, 1) * 0.72 : 0;
    body.move(dt, clock + a.id.length * 1.7, { speed: d.speed, seat, busy: d.busy, turn: THREE.MathUtils.radToDeg(look), calm, quick });
  }

  let lastTurn = 0;
  function walkMe(dt) {
    if (!me || !living) return; const u = room.userData; if (me.w.step(dt, steer, lastTurn, living.ways, 1.75) && me.w.by) { along = true; if (focus) focus = null; } if (me.w.by) me.w.apart(actors.map((a) => a.d.pos), 0.4, living.ways);
    if (me.w.by) goal.turn = clamp(goal.turn - steer.x * dt * 16, -sides, sides); // the view leans the way you go
    const p = me.w.pos; me.body.group.position.set(p.x, 0, p.z); me.body.group.rotation.y = me.w.yaw; me.shadow.position.set(p.x, 0.006, p.z); me.body.pose = 'stand'; me.body.move(dt, me.w.clock * 1.12, { speed: me.w.speed, calm });
    const d = p.distanceTo(u.exit); if (!armed && d > 0.8) armed = true; if (armed && d < 0.28 && !me.w.way.length) { armed = false; me.w.stop(); leave?.(); } mat.material.opacity = 0.55 + 0.25 * Math.sin(clock * 3);
  }
  let last = 0;
  function frame(time, instant) { // time in milliseconds, as the browser gives it
    const dt = instant ? 0.016 : clamp((time - last) / 1000 || 0.016, 0, 0.05); last = time;
    if (!room) return; clock += dt; living.clock = clock; lamps.value = calm ? 0.5 : 0.5 + 0.3 * Math.sin(clock * 5.3) * Math.sin(clock * 2.1);
    walkMe(dt); aim(dt, instant); actors.forEach((a) => move(a, dt, 0, false));
    if (clock > boardAt) turnBoard(false); actors.forEach((a) => a.screen?.tick(dt, clock)); room.userData.board?.tick(dt, clock); for (const s of Object.values(room.userData.screens)) if (!actors.some((a) => a.screen?.map === s.map)) { s.show(null); s.tick(dt, clock); }
    const f = focus && people[focus]; const near = f && seen(f.d.pos); // nobody stands in the way of the person you talk to
    actors.forEach((a) => { const p = f && a !== f ? seen(a.d.pos) : null; const show = !p || p.depth > near.depth - 0.1 || Math.abs(p.x - near.x) > (0.9 * eye.f * size) / p.depth / 1.6; a.body.group.visible = show; if (f && me && a === f) me.body.group.visible = me.shadow.visible = f.d.pos.distanceTo(me.w.pos) > 0.5; a.shadow.visible = show && !a.d.seat; });
    if (!calm || instant) room.userData.air.move(clock, eye.f * size * renderer.getPixelRatio());
    renderer.setClearColor(back, 1); renderer.render(world, camera);
  }
  const back = new THREE.Color().setStyle('#3b2f27', THREE.LinearSRGBColorSpace);

  const v = new THREE.Vector3(); const ray = new THREE.Raycaster(); const tall = (a) => a.high + (a.d.seat ? a.d.seat + 0.045 - 0.34 : 0);
  const seen = (p, y = 0) => { v.copy(p); v.y += y; v.applyMatrix4(camera.matrixWorldInverse); const depth = -v.z; v.applyMatrix4(camera.projectionMatrix); return { x: ((v.x + 1) / 2) * cw, y: ((1 - v.y) / 2) * ch, depth }; };
  return {
    open, resize, frame, act, steer, leave: (f) => { leave = f; },
    /** What you could do from here: talk to somebody, or go outside. */
    near() { if (!me || !room) return null; const p = me.w.pos; let best = null; for (const a of actors) { const d = a.d.pos.distanceTo(p); if (d < 0.95 && (!best || d < best.d)) best = { k: 'who', id: a.id, d }; } const d = p.distanceTo(room.userData.exit); return best || (d < 0.95 ? { k: 'out', d } : null); },
    signs() { if (!me || !room) return []; const p = seen(room.userData.exit, 0.02); return [{ id: 'out', kind: 'out', ...p, away: 0, show: me.w.pos.distanceTo(room.userData.exit) > 0.95 && p.depth > 0.3 && p.x > -60 && p.x < cw + 60 }]; },
    /** Walk to a point on the floor. */
    walk(x, y) { if (!me || !living) return false; v.set((x / cw) * 2 - 1, 1 - (y / ch) * 2, 0.5).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld).sub(camera.position); if (v.y > -1e-4) return false; const t = -camera.position.y / v.y; const p = new THREE.Vector3(camera.position.x + v.x * t, 0, camera.position.z + v.z * t); const q = living.ways.nearest(p); if (q.distanceTo(p) > 1.2) return false; me.w.go(living.ways, q); return true; },
    walkTo() { me.w.go(living.ways, room.userData.exit, () => { armed = false; leave?.(); }); return true; },
    ids: () => actors.map((a) => a.id), artOf: (id) => people[id]?.art,
    head(id) { if (id === 'me') { if (!me) return null; const p = seen(me.w.pos, me.high + 0.03); return p.depth > 0.3 ? p : null; } const a = people[id]; if (!a || !a.body.group.visible) return null; const p = seen(a.body.group.position, tall(a) + 0.03); return p.depth > 0.3 ? p : null; },
    pick(x, y) {
      let best = null;
      for (const a of actors) { const t = seen(a.body.group.position, tall(a)); const f = seen(a.body.group.position); const half = ((f.y - t.y) * 0.5) / tall(a) / 2; if (a.body.group.visible && f.depth > 0.3 && y > t.y && y < f.y && Math.abs(x - f.x) < half && (!best || f.depth < best.depth)) best = { id: a.id, depth: f.depth }; }
      if (me) { const t = seen(me.w.pos, me.high); const f = seen(me.w.pos); if (y > t.y && y < f.y && Math.abs(x - f.x) < ((f.y - t.y) * 0.5) / me.high / 2 && (!best || f.depth < best.depth)) return 'me'; }
      if (best) return best.id;
      const b = room?.userData.boardGlass; if (b && boardId) { v.set((x / cw) * 2 - 1, 1 - (y / ch) * 2, 0.5).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld); ray.set(camera.position, v.sub(camera.position).normalize()); if (ray.intersectObject(b).length) return `screen:${boardId}`; }
      return null;
    },
    ring(id) { actors.forEach((a) => a.body.ring(a.id === id)); me?.body.ring(id === 'me'); },
    focus(id, space) { focus = id; pad = space || {}; if (id && people[id]) people[id].hop = 1; turnBoard(true); },
    hop(id) { if (people[id]) people[id].hop = 1; },
    /** Someone walks over to a teammate. carry: what they bring. */
    visit(from, to, carry) { const a = people[from]; const b = people[to]; if (a && b) a.d.visitTo(b.d, carry); },
    cheer() { actors.forEach((a) => { a.d.want = 'cheer'; a.d.until = clock + Math.random() * 0.8; }); },
    look(x, y) { lean.tx = clamp(x, -1, 1); lean.ty = clamp(y, -1, 1); },
    drag(dx, dy) { goal.turn = clamp(goal.turn - dx * 0.16, -sides, sides); goal.high = clamp(goal.high + (dy * 0.012 * REST.far) / 8.2, Math.min(1.1, REST.high), REST.high + (2.4 * REST.far) / 8.2); },
    turn(d) { goal.turn = clamp(goal.turn + d, -sides, sides); },
    zoom(by) { if (along && !focus) { zoomed = clamp(zoomed * by, 0.55, 2.4); if (zoomed >= 2.3 && by > 1) { along = false; zoomed = 1; } return; } goal.far = clamp(goal.far * by, REST.far * 0.37, REST.far * 1.17); },
    rest() { Object.assign(goal, REST); along = false; zoomed = 1; },
    renderer, light: setLight, debug: () => ({ living, people, me, room }),
  };
}
