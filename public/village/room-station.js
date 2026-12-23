// The mountain station at sunset. Numbers are positions in the picture; the place itself is worked out from them.
export const EYE = { f: 1000, horizon: 440, height: 1.5 }; export const BACK = true;
export function plan({ pick, thing, on, spot, V, wallOf, down, flat, far, chain, stood, kAt }) {
  const wood = '#8a5a34'; const dark = '#5b3a24'; const stone = '#9a9287'; const plaster = '#c9a87c';
  far('back', -48, {}, -14, 60, 90, '#6d7a45');
  const floorP = pick('shell', '#c99a68', 0.3); const s = pick('shell', plaster, 0); const b = pick('front', dark); const D = pick('solid', wood);
  // platform, its stone edge, and the ground with the tracks below
  const wall = [[903, 526], [1344, 651]]; const wr = wallOf(...wall);
  const deck = [on(190, 763), on(577, 478), on(700, 478), on(905, 527), on(1500, 695)]; const near = [on(1500, 1250), on(-260, 1086)];
  floorP.level(deck[4], deck[3], near[0]); floorP.level(deck[3], deck[2], deck[1], deck[0], near[1], near[0]);
  const G = -0.42; const under = pick('front', stone, 0.3); under.face(down(near[1], G), down(deck[0], G), deck[0], near[1]); under.face(down(deck[0], G), down(deck[1], G), deck[1], deck[0]);
  pick('shell', '#8b7a55', 0.2, { plain: true }).face(V(-60, G, -1.2), V(3, G, -1.2), V(3, G, -60), V(-60, G, -60));
  pick('back', '#7f8f4d', 0, { plain: true }).face(V(-2, -0.06, -14), V(60, -0.06, -14), V(60, -0.06, -48), V(-2, -0.06, -48));

  // station house, its roof on wooden posts
  const far1 = wr.at(903, 526); const near1 = wr.at(1500, 695); const hi = 3.05; s.face(far1, near1, down(near1, 3.4), down(far1, 3.4)); const back = V(3.2, 0, 0); s.face(far1.clone().add(back), far1, down(far1, 3.4), down(far1, 3.4).add(back));
  const e1 = spot(960, 0, 0.00296); const e2 = spot(630, 355, 0.0153); const roof = flat(e1, e2, wr.at(1344, 215));
  const under2 = pick('front', dark); const rn = down(near1, 0); const top = (p) => { const n = e2.clone().sub(e1).cross(wr.at(1344, 215).sub(e1)); return V(p.x, e1.y - ((p.x - e1.x) * n.x + (p.z - e1.z) * n.z) / n.y, p.z); };
  const out = e1.clone().sub(e2).multiplyScalar(0.35).add(e1); const q = [e2, out, top(rn.clone().add(V(1.6, 0, 1))), top(far1.clone().add(V(1.6, 0, 0)))]; under2.face(q[0], q[3], q[2], q[1]);
  const lid = pick('front', '#8d5a3c', 0.6); const up = q.map((p) => p.clone().add(V(0, 0.1, 0))); lid.face(up[1], up[2], up[3], up[0]); lid.face(q[0], q[1], up[1], up[0]);
  const post = (x, y, half, y1, foot = 1.45) => { const k = kAt(y); const p = spot(x, y, k); const w = half * k; const h = 1.5 + (440 - y1) * k; b.block([V(p.x - w, 0, p.z), V(p.x + w, 0, p.z), V(p.x + w, 0, p.z - w * 2), V(p.x - w, 0, p.z - w * 2)], 0, h); const f = w * foot; b.block([V(p.x - f, 0, p.z + w * 0.4), V(p.x + f, 0, p.z + w * 0.4), V(p.x + f, 0, p.z - w * 2.4), V(p.x - f, 0, p.z - w * 2.4)], 0, 0.42); return p; };
  const P = [post(1220, 790, 25, 70), post(938, 608, 13, 225), post(791, 548, 10, 305), post(713, 508, 9, 352)];
  // beams along the posts, braces, and the end fence
  const h = [2.95, 2.95, 2.8, 2.75]; chain(b, P.map((p, i) => down(p, h[i]).add(V(0, 0, -0.1))), 0.12, 0.14);
  for (const p of P.slice(0, 3)) b.beam(down(p, 2.86), V(p.x + 1.7, 2.86, p.z - 0.1), 0.1, 0.13);
  const F = wallOf([655, 482], [903, 526]); for (const [y0, y1] of [[476, 484], [489, 512]]) b.beam(F.at(660, y0), F.at(903, y1), 0.06, 0.09);
  for (let x = 664; x < 903; x += 13) { const t = F.at(x, 476 + (x - 660) * 0.033); b.beam(down(t, 0), t, 0.05, 0.05); }
  // ticket booth
  { const a = on(1276, 688); const w = 0.95; b.block([a, V(a.x + w, 0, a.z + 0.15), V(a.x + w + 0.1, 0, a.z - 0.75), V(a.x + 0.1, 0, a.z - 0.75)], 0, 0.66); pick('front', '#7c5236').block([V(a.x + 0.06, 0, a.z - 0.05), V(a.x + w, 0, a.z + 0.08), V(a.x + w, 0, a.z - 0.72), V(a.x + 0.1, 0, a.z - 0.7)], 0.66, 1.92); }

  // the train: real round boiler, chimney, cab and coaches standing on the rails
  const k0 = 0.0086; const ahead = V(-72, 0, -1000).normalize(); const side = V(-ahead.z, 0, ahead.x); const nose = spot(214, 664, k0); const at = (x, y, z) => nose.clone().setY(G).addScaledVector(side, x).addScaledVector(ahead, z).add(V(0, y, 0));
  const T = (c, g = 0.1) => pick('front', c, g); const box = (F, x0, x1, y0, y1, z0, z1) => { const c = [at(x0, 0, z0), at(x1, 0, z0), at(x1, 0, z1), at(x0, 0, z1)]; F.block(c, G + y0, G + y1); };
  const tube = (F, c, r, z0, z1, n = 20) => { const p = (i, z) => { const a = (i / n) * Math.PI * 2; return at(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z); }; const ring = [...Array(n).keys()]; F.face(...ring.map((i) => p(i, z0))); ring.forEach((i) => F.face(p(i + 1, z0), p(i, z0), p(i, z1), p(i + 1, z1))); };
  const can = (F, x, z, r0, r1, y0, y1, n = 14) => { const p = (i, r, y) => { const a = (i / n) * Math.PI * 2; const c = at(x, y, z); return V(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); }; const ring = [...Array(n).keys()]; F.face(...ring.map((i) => p(-i, r1, y1))); ring.forEach((i) => F.face(p(i + 1, r0, y0), p(i, r0, y0), p(i, r1, y1), p(i + 1, r1, y1))); };
  const green = '#3f5f3a'; const iron = '#33302f';
  box(T(iron), -0.86, 0.72, 0.12, 0.62, 0.0, 0.3); box(T('#8e3b2c'), -0.98, 0.8, 0.6, 0.92, 0.05, 0.4); box(T(iron), -0.7, 0.62, 0.2, 0.98, 0.4, 5.2);
  box(T('#8e3b2c'), -0.8, 0.86, 0.94, 1.06, 0.3, 5.2); tube(T(iron), [0.06, 1.66], 0.58, 0.24, 0.9); tube(T(green), [0.06, 1.66], 0.54, 0.9, 3.4);
  can(T(iron), 0.18, 0.62, 0.17, 0.17, 2.12, 2.72); can(T(iron), 0.18, 0.62, 0.2, 0.25, 2.72, 2.95); can(T(green), 0.24, 1.75, 0.25, 0.22, 2.1, 2.56); can(T(green), 0.24, 1.75, 0.22, 0.1, 2.56, 2.72);
  box(T(green), -0.72, 0.84, 0.98, 2.52, 3.4, 5.0); box(T('#4b3429'), -0.82, 0.94, 2.52, 2.62, 3.2, 5.2); box(T(green), -0.72, 0.8, 0.5, 1.75, 5.3, 6.6);
  for (const [z0, z1] of [[7, 13], [13.6, 20], [20.6, 27], [27.6, 34]]) { box(T('#7a3f2c'), -0.75, 0.84, 0.5, 2.3, z0, z1); box(T('#6b5140'), -0.7, 0.78, 2.3, 2.5, z0 - 0.1, z1 + 0.1); }
  // wheels
  const wheel = (x, z, r) => { const F = T(iron); const n = 16; const p = (i, dx) => { const a = (i / n) * Math.PI * 2; return at(x + dx, r + Math.sin(a) * r, z + Math.cos(a) * r); }; const ring = [...Array(n).keys()]; F.face(...ring.map((i) => p(-i, 0.09))); ring.forEach((i) => F.face(p(i, 0), p(i + 1, 0), p(i + 1, 0.09), p(i, 0.09))); };
  for (const [z, r] of [[0.7, 0.26], [1.9, 0.42], [2.9, 0.42], [3.9, 0.42], [5.6, 0.28], [6.3, 0.28], [7.8, 0.28], [12.2, 0.28], [14.4, 0.28], [19.2, 0.28]]) wheel(0.72, z, r);

  // things on the platform
  const lampK = P[1].z / -1000; thing('lampB', 0.0056, { round: 14, cross: 0.95 }); thing('clock', lampK * 0.98, { round: 16 }); thing('lampF1', 0.0205, { round: 6 }); thing('lampF2', 0.0142, { round: 8 }); 
  D.block([[930, 790], [1012, 772], [964, 692], [860, 702]].map(([x, y]) => on(x, y)), 0, 0.36); thing('flowers', kAt(706, 0.3), { round: 26 }); stood('case1', 714, { round: 18 }); stood('case2', 772, { round: 22 }); stood('trolley', 692, { round: 22, cross: 0.5 }); stood('cat', 742, { round: 24 });
  stood('bench1', 588, { round: 14, cross: 0.4 }); stood('bench2', 636, { round: 18, cross: 0.4 }); thing('ivy', (P[0].z / -1000) * 0.955, { round: 5 }); stood('planter', 560, { round: 12, cross: 0.6 }); stood('postlamp', 500, { round: 5 }); stood('bin', 536, { round: 10 });
}

// Life on the platform, in picture points on the floor. face: the point somebody looks at.
export const LIFE = {
  sparkle: [['smoke', 22, [240, 312], 0.0091, [0.12, 0.1, 0.12]], ['dust', 40, [640, 500], 0.0072, [6, 2.4, 6]]],
  middle: [0, 1.1, -6.9], turn: 34, air: '#eab27c',
  floor: [[330, 756], [590, 520], [690, 500], [905, 550], [1180, 640], [1150, 790], [860, 900], [330, 900]],
  seats: [],
  desks: [{ at: [520, 712], turn: 40 }, { at: [745, 676], turn: -40 }, { at: [640, 610], turn: 40 }, { at: [850, 600], turn: -40 }, { at: [1000, 640], turn: -50 }, { at: [700, 565], turn: -40 }, { at: [590, 575], turn: 40 }],
  rest: [{ at: [1058, 632], face: [980, 760], sit: 0.3, step: [1010, 660] }, { at: [1118, 640], face: [1040, 780], sit: 0.3, step: [1070, 680] }, { at: [560, 650], face: [420, 640], pose: 'drink', carry: 'cup' }, { at: [900, 660], face: [760, 760], pose: 'read', carry: 'book' }, { at: [800, 590], face: [700, 640], pose: 'read', carry: 'book' }],
  door: [1010, 740], // where you go outside
  front: [[560, 725], [650, 722], [740, 718], [830, 712]], meet: [690, 668], screens: {},
  board: { on: [[958, 318], [1090, 318], [1090, 398], [958, 398]], k: 0.0093 }, wood: '#a06a3e',
};
