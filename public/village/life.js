// How people move through a room: where the floor is free, the way from one place to another, and what they do when they get there.
import * as THREE from 'three';

const CELL = 0.14; const BODY = 0.17; // metres
const inside = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i]; const b = poly[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };
const toEdge = (poly, x, z) => { let d = 1e9; for (let i = 0; i < poly.length; i++) { const a = poly[i]; const b = poly[(i + 1) % poly.length]; const dx = b.x - a.x; const dz = b.z - a.z; const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return d; };

/** floor: corners of the walkable floor. things: [{poly}] or [{x, z, r}] that stand on it. */
export function makeWays(floor, things) {
  const x0 = Math.min(...floor.map((p) => p.x)); const x1 = Math.max(...floor.map((p) => p.x)); const z0 = Math.min(...floor.map((p) => p.z)); const z1 = Math.max(...floor.map((p) => p.z));
  const W = Math.ceil((x1 - x0) / CELL) + 1; const H = Math.ceil((z1 - z0) / CELL) + 1; const free = new Uint8Array(W * H);
  const X = (i) => x0 + (i % W) * CELL; const Z = (i) => z0 + Math.floor(i / W) * CELL;
  const blocked = (x, z, room = BODY) => things.some((t) => (t.poly ? inside(t.poly, x, z) || toEdge(t.poly, x, z) < room : Math.hypot(x - t.x, z - t.z) < t.r + room * 0.6));
  for (let i = 0; i < free.length; i++) free[i] = inside(floor, X(i), Z(i)) && toEdge(floor, X(i), Z(i)) > BODY && !blocked(X(i), Z(i)) ? 1 : 0;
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
    nearest(p) { const i = near(p); return i < 0 ? p.clone() : new THREE.Vector3(X(i), 0, Z(i)); },
    some() { const all = []; for (let i = 0; i < free.length; i++) if (free[i]) all.push(i); const i = all[Math.floor(Math.random() * all.length)]; return new THREE.Vector3(X(i), 0, Z(i)); },
    /** The way from a to b as points on the floor. Starts and ends may be chairs. */
    path(a, b) {
      const s = near(a); const e = near(b); if (s < 0 || e < 0) return [b.clone()];
      const cost = new Map([[s, 0]]); const from = new Map(); const open = [[0, s]]; const far = (i) => Math.hypot(X(i) - X(e), Z(i) - Z(e)) / CELL;
      while (open.length) {
        let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i; const [, c] = open.splice(m, 1)[0]; if (c === e) break;
        for (const [j, step] of around(c)) { const g = cost.get(c) + step; if (g < (cost.get(j) ?? 1e9)) { cost.set(j, g); from.set(j, c); open.push([g + far(j), j]); } }
      }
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
      const goal = this.way[0]; const dx = goal.x - this.pos.x; const dz = goal.z - this.pos.z; const d = Math.hypot(dx, dz); const go = 0.95 * dt;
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
  constructor({ ways, seats, rest, front, meet, eye }) { Object.assign(this, { ways, rest, front, meet, eye }); this.seats = seats; this.clock = 0; this.people = []; }

  beside(other, me) {
    const at = other.place.pos; let best = null; let score = 1e9;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const p = new THREE.Vector3(at.x + Math.sin(a) * 0.72, 0, at.z + Math.cos(a) * 0.72); if (!this.ways.free(p.x, p.z)) continue; const crowd = this.people.some((x) => x !== me && x.place.pos.distanceTo(p) < 0.45); const s = p.distanceTo(me.pos) * 0.4 + (crowd ? 5 : 0) + Math.max(0, p.z - at.z) * 0.8; if (s < score) { score = s; best = p; } }
    const pos = best || this.ways.nearest(at); return { pos, yaw: facing(pos, at), pose: 'talk' };
  }

  stage(me) { const i = Math.max(0, this.people.filter((x) => x === me || x.want === 'ask' || x.want === 'cheer').indexOf(me)); const spot = this.front[i % this.front.length]; const pos = this.ways.nearest(spot); return { pos, yaw: facing(pos, this.eye), pose: 'wave' }; }
  circle(me) { const list = this.people.filter((x) => x.want === 'meet'); const i = Math.max(0, list.indexOf(me)); const n = Math.max(2, list.length); const a = Math.PI + (i / (n - 1) - 0.5) * Math.min(4.2, n * 0.95); const r = 0.5 + n * 0.07; // an open circle, so you can see their faces
    const pos = this.ways.nearest(new THREE.Vector3(this.meet.x + Math.sin(a) * r, 0, this.meet.z + Math.cos(a) * r)); return { pos, yaw: facing(pos, this.meet), pose: i % 2 ? 'talk' : 'read', carry: i % 2 ? null : 'book' }; }
  leisure(me) {
    const open = this.rest.filter((p) => !p.by && p !== me.place); if (open.length && Math.random() < 0.8) return pick(open);
    const pos = this.ways.some(); return { pos, yaw: facing(pos, this.eye) + (Math.random() - 0.5) * 1.4, pose: Math.random() < 0.4 ? 'drink' : 'stand', carry: Math.random() < 0.4 ? 'cup' : null };
  }
}
