// The hilltop observatory at night: a round tower, open at the front like a doll's house.
// Numbers are positions in the picture; the tower itself is worked out from them.
export const EYE = { f: 5000, horizon: -280, height: 9.5 }; export const BACK = true;
export function plan({ pick, thing, V, down, slab, box, far, chain, put, stood }) {
  const wood = '#a06c3c'; const dark = '#7a4c2a'; const stone = '#9d9aa3'; const plaster = '#bfa27c'; const blue = '#4a5f96';
  const K = 9.5 / 935; const Z = -5000 * K; const R = 3.35; const OUT = 3.76;
  // a point of the round tower. a: 0 is straight back, -90 left, 90 right, 180 front
  const P = (r, a, h) => { const t = (a * Math.PI) / 180; return V(r * Math.sin(t), h, Z - r * Math.cos(t)); };
  const turn = (a0, a1, step, f) => { const n = Math.max(1, Math.round((a1 - a0) / step)); for (let i = 0; i < n; i++) f(a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n); };
  far('back', Z - 17, {}, -30, 40, 60, '#24382f');
  pick('back', '#31492f', 0, { plain: true }).face(V(-60, -0.12, Z + 14), V(60, -0.12, Z + 14), V(60, -0.12, Z - 17), V(-60, -0.12, Z - 17));
  const s = pick('shell', plaster, 0); const S = pick('front', stone, 0.25); const b = pick('front', dark); const D = pick('solid', wood); const F = pick('shell', '#b9a08a', 0.2); const own = pick('shell', stone, 0.35);

  // stone floor, the low wall in front, and the round wall behind
  turn(-180, 180, 12, (a, c) => F.face(V(0, 0, Z), P(R, c, 0), P(R, a, 0)));
  turn(90, 270, 9, (a, c) => { S.face(P(R, c, 0.12), P(R, a, 0.12), P(OUT, a, 0.12), P(OUT, c, 0.12)); S.face(P(OUT, a, -0.4), P(OUT, a, 0.12), P(OUT, c, 0.12), P(OUT, c, -0.4)); });
  const eaves = 3.58; turn(-90, 90, 9, (a, c) => { s.face(P(R, a, 0), P(R, c, 0), P(R, c, eaves), P(R, a, eaves)); own.face(P(OUT, c, -0.4), P(OUT, a, -0.4), P(OUT, a, eaves), P(OUT, c, eaves)); });
  for (const e of [-1, 1]) { const q = [V(e * R, 0, Z), V(e * OUT, 0, Z)]; if (e < 0) q.reverse(); S.face(q[0], q[1], down(q[1], eaves), down(q[0], eaves)); S.face(V(e * R, 0, Z + (e < 0 ? 0 : -0.01)), V(e * R, 0, Z - (e < 0 ? 0.01 : 0)), V(e * R, eaves, Z - (e < 0 ? 0.01 : 0)), V(e * R, eaves, Z + (e < 0 ? 0 : -0.01))); }
  // wooden rings around the tower
  for (const [y0, y1] of [[274, 334], [470, 520]]) for (const e of [-1, 1]) { const h = (y) => (655 - y) * K; const c = [V(e * 3.3, 0, Z + 0.12), V(e * 3.86, 0, Z + 0.12), V(e * 3.86, 0, Z - 0.5), V(e * 3.3, 0, Z - 0.5)]; b.block(c, h(y1), h(y0)); }

  // the dome: painted inside, blue tiles outside, a wooden arch where it is cut open
  const top = 2.62; const dome = (r, up, a, e) => { const t = (e * Math.PI) / 180; return P(r * Math.cos(t), a, eaves + up * Math.sin(t)); };
  const roof = pick('front', blue, 0.4);
  turn(-90, 90, 10, (a, c) => turn(0, 90, 10, (l, u) => { s.face(...[dome(R, 2.5, a, l), dome(R, 2.5, c, l), dome(R, 2.5, c, u), dome(R, 2.5, a, u)].slice(0, u > 89 ? 3 : 4)); roof.face(...(u > 89 ? [dome(OUT, top, c, l), dome(OUT, top, a, l), dome(OUT, top, a, u)] : [dome(OUT, top, c, l), dome(OUT, top, a, l), dome(OUT, top, a, u), dome(OUT, top, c, u)])); }));
  const arc = (r, up, t) => V(r * Math.cos(t), eaves + up * Math.sin(t), Z + 0.02); for (let i = 0; i < 30; i++) { const t0 = (i / 30) * Math.PI; const t1 = ((i + 1) / 30) * Math.PI; if (t0 > 1.72 && t1 < 2.05) continue; b.face(arc(3.16, 2.38, t0), arc(OUT, top, t0), arc(OUT, top, t1), arc(3.16, 2.38, t1)); }

  // first floor: a round gallery with a railing
  const H = 1.62; const r0 = 1.78; const G = pick('solid', wood); turn(-90, 90, 9, (a, c) => { G.face(P(r0, a, H), P(r0, c, H), P(R, c, H), P(R, a, H)); G.face(P(r0, c, H - 0.16), P(r0, a, H - 0.16), P(R, a, H - 0.16), P(R, c, H - 0.16)); G.face(P(r0, a, H - 0.16), P(r0, c, H - 0.16), P(r0, c, H), P(r0, a, H)); });
  const rails = pick('front', dark); for (const e of [-1, 1]) { rails.beam(V(e * r0, H - 0.09, Z + 0.03), V(e * R, H - 0.09, Z + 0.03), 0.1, 0.2); rails.beam(V(e * r0, H + 0.4, Z), V(e * R, H + 0.4, Z), 0.07, 0.07); for (let x = r0 + 0.12; x < R; x += 0.2) rails.beam(V(e * x, H, Z), V(e * x, H + 0.4, Z), 0.04, 0.04); }
  const ring = []; for (let a = -90; a <= 90; a += 9) ring.push(P(r0, a, H + 0.4)); chain(rails, ring, 0.07, 0.07); for (let a = -84; a <= 84; a += 6) rails.beam(P(r0, a, H), P(r0, a, H + 0.4), 0.035, 0.035);
  // posts, and the round deck of the telescope with its beams
  for (const [x0, x1] of [[458, 484], [859, 885]]) { const a = (x0 - 672) * K; const c = (x1 - 672) * K; b.block([V(a, 0, Z), V(c, 0, Z), V(c, 0, Z - 0.24), V(a, 0, Z - 0.24)], 0, 3.38); }
  const up = 3.56; const rd = 1.45; const deck = pick('solid', wood); deck.face(...[...Array(28).keys()].map((i) => P(rd, 180 - (i * 360) / 28, up))); turn(0, 360, 12, (a, c) => { deck.face(P(rd, c, up - 0.24), P(rd, a, up - 0.24), P(rd, a, up), P(rd, c, up)); }); pick('shell', dark).face(...[...Array(28).keys()].map((i) => P(rd, (i * 360) / 28, up - 0.24)));
  for (const e of [-1, 1]) b.beam(V(e * 1.35, 3.45, Z), V(e * 3.4, 3.45, Z), 0.24, 0.26);
  const hi = []; for (let a = -90; a <= 90; a += 10) hi.push(P(R - 0.12, a, 3.98)); chain(pick('shell', dark), hi, 0.1, 0.12);

  // the study: desk and book stacks
  slab(D, 0.5, [[624, 632], [746, 662], [800, 640], [690, 612]]); box(D, 0.45, [[628, 684], [690, 696], [708, 684], [650, 672]]); box(D, 0.45, [[736, 708], [748, 712], [798, 692], [786, 686]]);
  // the little house next door
  { const x0 = (1040 - 672) * K; const x1 = (1126 - 672) * K; const z = Z - 0.6; const c = [V(x0 - 0.3, 0, z), V(x1, 0, z), V(x1, 0, z - 1.8), V(x0 - 0.3, 0, z - 1.8)]; S.block(c, -0.2, 1.5); const w = V(x1 + 0.2, 1.36, z + 0.15); const e = V(x0 - 0.35, 2.6, z + 0.15); const T = pick('front', blue, 0.4); const deep = V(0, 0, -2.1); T.face(e, w, w.clone().add(deep), e.clone().add(deep)); T.face(V(e.x, 1.36, z + 0.02), V(w.x, 1.36, z + 0.02), V(e.x, 2.55, z + 0.02)); T.beam(e, w, 0.12, 0.1); }

  // telescope, lamps, books, plants
  thing('scope', K * 0.997, { round: 26 }); thing('stool', K * 0.995, { round: 10, cross: 0.8 }); thing('owl', K * 1.03, { round: 14 });
  const back = K * 1.052; for (const id of ['lanA', 'lanB', 'lanC', 'lanD']) thing(id, back, { round: 7, cross: 0.9 }); for (const id of ['mapA', 'mapB', 'mapC', 'mapD']) thing(id, K * 0.996, { round: 2 }); thing('big', back, { round: 3 });
  for (const id of ['herbA', 'herbB', 'herbC']) thing(id, K * 1.01, { round: 6, cross: 0.8 }); thing('plantU', K * 1.045, { round: 7, cross: 0.9 }); thing('plantL', K * 1.02, { round: 6, cross: 0.8 }); thing('plantR', K * 1.02, { round: 10 }); thing('boxes', K * 1.03, { round: 9 });
  const g = { round: 10, cross: 0.8 }; stood('scrolls', 650, g); stood('basket', 640, g); put('lantern', 632, 0.5, g); put('globe', 645, 0.5, { round: 16 }); put('cup', 655, 0.5, { round: 6 }); stood('stackA', 674, { round: 12, cross: 0.9 }); stood('stackB', 708, { round: 14, cross: 0.9 });
  stood('ladder2', 666, { round: 4 }); stood('stove', 654, { round: 20 });
  const tree = { round: 22, cross: 0.9 }; stood('treeL', 668, tree); stood('treeR', 656, tree); stood('treeS', 632, tree); stood('treeT', 628, tree); stood('bushR', 660, tree); stood('bushL', 698, tree); stood('rockL', 688, { round: 12 }); stood('rockR', 702, { round: 12 });
}

// Life on the ground floor, in picture points. face: the point somebody looks at.
export const LIFE = {
  sparkle: [['spark', 12, [934, 618], 0.01, [0.3, 0.15, 0.1]], ['pollen', 26, [672, 500], 0.0102, [5, 4, 3]], ['star', 70, [672, 120], 0.0128, [22, 6, 1]]],
  middle: [0, 2.6, -50.8], turn: 40, air: '#1d2b52',
  floor: [[400, 640], [440, 676], [520, 698], [672, 708], [830, 698], [910, 676], [946, 648], [860, 622], [740, 612], [600, 612], [480, 622]],
  seats: [{ at: [716, 624], face: [712, 700], laptop: [[712, 641], 0.5], sit: 0.3, like: 0 }],
  desks: [{ at: [548, 664], turn: 25 }, { at: [858, 676], turn: -25 }, { at: [650, 700], turn: 10 }, { at: [470, 672], turn: 40 }, { at: [800, 628], turn: -20 }, { at: [600, 628], turn: 15 }],
  rest: [{ at: [560, 690], face: [560, 740], pose: 'read', carry: 'book' }, { at: [880, 654], face: [930, 640], pose: 'drink', carry: 'cup' }, { at: [640, 618], face: [640, 580], pose: 'read', carry: 'book' }, { at: [790, 690], face: [760, 740], pose: 'drink', carry: 'cup' }],
  door: [672, 702], // where you go outside
  front: [[580, 700], [660, 706], [740, 704], [810, 698]], meet: [672, 690], screens: {},
  board: { on: [[604, 352], [742, 352], [742, 410], [604, 410]], k: 0.0106 }, wood: '#a06c3c',
};
