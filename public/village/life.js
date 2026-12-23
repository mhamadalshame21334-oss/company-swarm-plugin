// How people move through a room: where the floor is free, the way from one place to another, and what they do when they get there.
import * as THREE from 'three';

const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i]; const b = poly[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };
const toEdge = (poly, x, z) => { let d = 1e9; for (let i = 0; i < poly.length; i++) { const a = poly[i]; const b = poly[(i + 1) % poly.length]; const dx = b.x - a.x; const dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return d; };

function heap() { // the smallest number comes out first
  const k = []; const v = []; const swap = (i, j) => { [k[i], k[j]] = [k[j], k[i]]; [v[i], v[j]] = [v[j], v[i]]; };
  return { size: () => k.length, put(n, x) { let i = k.push(n) - 1; v.push(x); while (i && k[(i - 1) >> 1] > k[i]) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1; } },
    take() { const x = v[0]; const n = k.pop(); const y = v.pop(); if (k.length) { k[0] = n; v[0] = y; let i = 0; for (;;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < k.length && k[j] < k[m]) m = j; if (m === i) break; swap(i, m); i = m; } } return x; } };
}

/** floor: corners of the walkable floor. things: [{poly}] or [{x, z, r}] that stand on it. cell: how fine the map is, body: how wide a person is, in metres. */
export function makeWays(floor, things, { cell: CELL = 0.14, body: BODY = 0.17 } = {}) {
  const x0 = Math.min(...floor.map((p) => p.x)); const x1 = Math.max(...floor.map((p) => p.x)); const z0 = Math.min(...floor.map((p) => p.z)); const z1 = Math.max(...floor.map((p) => p.z));
  const W = Math.ceil((x1 - x0) / CELL) + 1; const H = Math.ceil((z1 - z0) / CELL) + 1; const free = new Uint8Array(W * H);
  const X = (i) => x0 + (i % W) * CELL; const Z = (i) => z0 + Math.floor(i / W) * CELL;
  const all = things.map((t) => (t.poly ? { ...t, a: Math.min(...t.poly.map((p) => p.x)), b: Math.max(...t.poly.map((p) => p.x)), c: Math.min(...t.poly.map((p) => p.z)), d: Math.max(...t.poly.map((p) => p.z)) } : { ...t, a: t.x - t.r, b: t.x + t.r, c: t.z - t.r, d: t.z + t.r }));
  const blocked = (x, z, room = BODY) => all.some((t) => x > t.a - room && x < t.b + room && z > t.c - room && z < t.d + room && (t.poly ? inside(t.poly, x, z) || toEdge(t.poly, x, z) < room : Math.hypot(x - t.x, z - t.z) < t.r + room * 0.6));
  const open = (x, z, room = BODY) => inside(floor, x, z) && toEdge(floor, x, z) > room && !blocked(x, z, room);
  for (let i = 0; i < free.length; i++) free[i] = open(X(i), Z(i)) ? 1 : 0;
  // keep only the biggest connected piece, so nobody walks to a place that is cut off
  const zone = new Int32Array(W * H); let best = 0; let most = 0; let n = 0;
  const around = (i) => { const x = i % W; const r = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if ((a || b) && x + a >= 0 && x + a < W && j >= 0 && j < free.length && free[j] && (!a || !b || (free[i + a] && free[i + b * W]))) r.push([j, a && b ? 1.414 : 1]); } return r; };
  for (let i = 0; i < free.length; i++) if (free[i] && !zone[i]) { n += 1; let size = 0; const todo = [i]; zone[i] = n; while (todo.length) { const c = todo.pop(); size += 1; for (const [j] of around(c)) if (!zone[j]) { zone[j] = n; todo.push(j); } } if (size > most) { most = size; best = n; } }
  for (let i = 0; i < free.length; i++) if (zone[i] !== best) free[i] = 0;
  const near = (p) => { let r = -1; let d = 1e9; for (let i = 0; i < free.length; i++) if (free[i]) { const e = (X(i) - p.x) ** 2 + (Z(i) - p.z) ** 2; if (e < d) { d = e; r = i; } } return r; };
  const at = (x, z) => { const i = Math.round((x - x0) / CELL); const j = Math.round((z - z0) / CELL); return i >= 0 && j >= 0 && i < W && j < H && free[j * W + i]; };
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); for (let t = 0; t <= d; t += CELL / 2) if (!at(a.x + ((b.x - a.x) * t) / (d || 1), a.z + ((b.z - a.z) * t) / (d || 1))) return false; return true; };
  return {
    size: most, free: at,
    /** Is there room for a person exactly here? A little less strict than the map, so nobody gets stuck on a corner. */
    open: (x, z) => open(x, z, BODY * 0.8),
    nearest(p) { const i = near(p); return i < 0 ? p.clone() : new THREE.Vector3(X(i), 0, Z(i)); },
    some() { const all = []; for (let i = 0; i < free.length; i++) if (free[i]) all.push(i); const i = all[Math.floor(Math.random() * all.length)]; return new THREE.Vector3(X(i), 0, Z(i)); },
    /** The way from a to b as points on the floor. Starts and ends may be chairs. */
    path(a, b) {
      const s = near(a); const e = near(b); if (s < 0 || e < 0) return [b.clone()];
      const cost = new Map([[s, 0]]); const from = new Map(); const todo = heap(); todo.put(0, s); const far = (i) => Math.hypot(X(i) - X(e), Z(i) - Z(e)) / CELL;
      const done = new Uint8Array(W * H);
      while (todo.size()) { const c = todo.take(); if (c === e) break; if (done[c]) continue; done[c] = 1; for (const [j, step] of around(c)) { const g = cost.get(c) + step; if (g < (cost.get(j) ?? 1e9)) { cost.set(j, g); from.set(j, c); todo.put(g + far(j), j); } } }
      const cells = [e]; while (from.has(cells[0])) cells.unshift(from.get(cells[0])); const pts = cells.map((i) => new THREE.Vector3(X(i), 0, Z(i)));
      const out = [pts[0]]; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j -= 1; out.push(pts[j]); i = j; }
      out.push(b.clone()); return out;
    },
  };
}

const TAU = Math.PI * 2; const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
export const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** One person living in a room. `home` is their desk. */
export class Dweller {
  constructor(id, body, home, room) {
    Object.assign(this, { id, body, home, room, pos: home.pos.clone(), yaw: home.yaw, way: [], place: home, doing: 'desk', want: 'desk', busy: 1, until: 0, speed: 0, hop: 0, seat: home.sit || 0, visit: null });
    this.settle(home);
  }

  settle(place) { this.place = place; this.body.pose = place.pose || (place.sit ? 'sit' : 'stand'); this.body.carry(place.carry || null); }
  leave() { if (this.place?.by === this.id) this.place.by = null; }
  go(place, carry) {
    if (place === this.place) { this.settle(place); return; }
    this.leave(); if (place.shared) place.by = this.id;
    this.way = this.room.ways.path(this.pos, place.pos); this.place = place; this.carrying = carry; this.body.pose = carry ? 'carry' : 'stand'; this.body.carry(carry || null);
  }

  /** what: desk, ask, rest, meet, cheer */
  set(what, busy = 1) { this.busy = busy; if (what === this.want) return; this.want = what; if (!this.visit) this.until = Math.min(this.until, this.room.clock + 0.4); }
  /** Walk over to a teammate, tell them something, then go back to what you were doing. */
  visitTo(other, carry) { if (other === this || this.visit || this.want === 'ask') return; this.visit = other; this.go(this.room.beside(other, this), carry); this.until = 1e9; }

  choose() { // called whenever nothing holds this person where they are
    const { room } = this; const t = room.clock;
    if (this.want === 'desk') { this.go(this.home); this.until = t + 6; } else if (this.want === 'ask') { this.go(room.stage(this)); this.until = t + 4; } else if (this.want === 'meet') { this.go(room.circle(this)); this.until = t + 8; } else if (this.want === 'cheer') { this.go({ ...room.stage(this), pose: 'cheer' }); this.until = t + 9; this.want = 'rest'; } else { this.go(room.leisure(this)); this.until = t + 14 + Math.random() * 20; }
  }

  step(dt, calm) {
    const { room } = this; const t = room.clock; const walking = this.way.length > 0; let aim = this.place.yaw;
    if (walking) {
      const goal = this.way[0]; const dx = goal.x - this.pos.x; const dz = goal.z - this.pos.z; const d = Math.hypot(dx, dz); const go = (room.pace || 0.95) * dt;
      if (d <= go || calm) { this.pos.set(goal.x, 0, goal.z); this.way.shift(); if (!this.way.length) this.arrive(); } else { this.pos.x += (dx / d) * go; this.pos.z += (dz / d) * go; }
      if (d > 0.02) aim = Math.atan2(dx, dz);
      if (calm && this.way.length) return this.step(dt, calm);
    } else if (t > this.until) { if (this.visit) { this.visit.listening = null; this.visit = null; } this.choose(); }
    if (this.listening && !walking && !this.place.sit) aim = facing(this.pos, this.listening.pos);
    this.yaw += wrap(aim - this.yaw) * (calm ? 1 : Math.min(1, dt * 8)); this.speed = this.way.length ? 1 : 0;
    return undefined;
  }

  arrive() {
    if (this.visit) { this.body.pose = 'talk'; this.body.carry(null); this.place = { ...this.place, yaw: facing(this.pos, this.visit.pos) }; this.until = this.room.clock + 6; this.visit.listening = this; this.said?.(); return; }
    this.settle(this.place); this.doing = this.want;
  }
}

/** The places of one room, made from the room's own list. */
export class Living {
  constructor({ ways, seats, rest, front, meet, eye, pace, big }) { Object.assign(this, { ways, rest, front, meet, eye }); this.pace = pace; this.big = big; this.seats = seats; this.clock = 0; this.people = []; }

  beside(other, me) {
    const at = other.place.pos; let best = null; let score = 1e9; const near = 0.72 * (this.big || 1);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const p = new THREE.Vector3(at.x + Math.sin(a) * near, 0, at.z + Math.cos(a) * near); if (!this.ways.free(p.x, p.z)) continue; const crowd = this.people.some((x) => x !== me && x.place.pos.distanceTo(p) < 0.45 * (this.big || 1)); const s = p.distanceTo(me.pos) * 0.4 + (crowd ? 5 : 0) + Math.max(0, p.z - at.z) * 0.8; if (s < score) { score = s; best = p; } }
    const pos = best || this.ways.nearest(at); return { pos, yaw: facing(pos, at), pose: 'talk' };
  }

  stage(me) { const i = Math.max(0, this.people.filter((x) => x === me || x.want === 'ask' || x.want === 'cheer').indexOf(me)); const spot = this.front[i % this.front.length]; const pos = this.ways.nearest(spot); return { pos, yaw: facing(pos, this.eye), pose: 'wave' }; }
  circle(me) { const list = this.people.filter((x) => x.want === 'meet'); const i = Math.max(0, list.indexOf(me)); const n = Math.max(2, list.length); const a = Math.PI + (i / (n - 1) - 0.5) * Math.min(4.2, n * 0.95); const r = (0.5 + n * 0.07) * (this.big || 1); // an open circle, so you can see their faces
    const pos = this.ways.nearest(new THREE.Vector3(this.meet.x + Math.sin(a) * r, 0, this.meet.z + Math.cos(a) * r)); return { pos, yaw: facing(pos, this.meet), pose: i % 2 ? 'talk' : 'read', carry: i % 2 ? null : 'book' }; }
  leisure(me) {
    const open = this.rest.filter((p) => !p.by && p !== me.place); if (open.length && Math.random() < 0.8) return pick(open);
    const pos = this.ways.some(); return { pos, yaw: facing(pos, this.eye) + (Math.random() - 0.5) * 1.4, pose: Math.random() < 0.4 ? 'drink' : 'stand', carry: Math.random() < 0.4 ? 'cup' : null };
  }
}

/** You: walks where the keys, the stick or a click say, and slides along walls instead of getting stuck. */
export class Walker {
  constructor(body) { Object.assign(this, { body, pos: new THREE.Vector3(), yaw: 0, way: [], speed: 0, clock: 0, then: null, by: false }); }
  put(pos, yaw) { this.pos.copy(pos).setY(0); this.yaw = yaw; this.stop(); }
  stop() { this.way = []; this.then = null; }
  /** Walk to a place on the floor, then do something. */
  go(ways, to, then = null) { this.way = ways.path(this.pos, to).slice(1); this.then = then; }
  /** Nobody walks through somebody else. */
  apart(others, room, ways) { for (const o of others) { const dx = this.pos.x - o.x; const dz = this.pos.z - o.z; const d = Math.hypot(dx, dz); if (d >= room || d < 1e-4) continue; const nx = o.x + (dx / d) * room; const nz = o.z + (dz / d) * room; if (ways.open(nx, nz)) this.pos.set(nx, 0, nz); } }
  /** steer: { x: right, y: forward, run }. turn: where the camera stands around you. pace: metres in a second. */
  step(dt, steer, turn, ways, pace) {
    let { x, y } = steer; const push = Math.min(1, Math.hypot(x, y)); this.by = push > 0.08; const v = (steer.run ? 1.8 : 1) * pace; let went = 0;
    if (this.by) {
      this.stop(); const k = push / Math.hypot(x, y); x *= k; y *= k; const a = Math.atan2(-Math.sin(turn) * y + Math.cos(turn) * x, -Math.cos(turn) * y - Math.sin(turn) * x); const go = v * push * dt; const stuck = !ways.open(this.pos.x, this.pos.z);
      for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]) { const d = go * Math.cos(off); const nx = this.pos.x + Math.sin(a + off) * d; const nz = this.pos.z + Math.cos(a + off) * d; if (ways.open(nx, nz)) { this.pos.set(nx, 0, nz); went = Math.cos(off); break; } }
      if (!went && stuck) { const p = ways.nearest(this.pos); const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z) || 1; this.pos.x += ((p.x - this.pos.x) / d) * go; this.pos.z += ((p.z - this.pos.z) / d) * go; went = 1; }
      this.yaw += wrap(a - this.yaw) * Math.min(1, dt * 11);
    } else if (this.way.length) {
      const p = this.way[0]; const dx = p.x - this.pos.x; const dz = p.z - this.pos.z; const d = Math.hypot(dx, dz); const far = d + this.way.slice(1).reduce((n, q, i) => n + q.distanceTo(this.way[i]), 0); const go = v * (far > 9 ? 1.5 : 1) * dt; went = 1;
      if (d <= go) { this.pos.set(p.x, 0, p.z); this.way.shift(); if (!this.way.length) { const { then } = this; this.then = null; then?.(); } } else { this.pos.x += (dx / d) * go; this.pos.z += (dz / d) * go; }
      if (d > 0.03) this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 9);
    }
    this.speed = went * (this.by ? Math.max(0.5, push) : 1); this.clock += dt * (steer.run && this.by ? 1.45 : 1); return went > 0;
  }
}
