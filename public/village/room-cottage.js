// The village square with the studio cottage. Numbers are positions in the picture; the place itself is worked out from them.
export const EYE = { f: 1200, horizon: 160, height: 6.6 }; export const BACK = true;
export function plan({ pick, thing, on, spot, V, down, far, chain, put, stood, kAt }) {
  const wood = '#8f6238'; const dark = '#6d4726'; const plaster = '#ecd9b0'; const stone = '#a09a8c'; const tile = '#c8623c'; const grass = '#8fa04c'; const brick = '#b5694a';
  far('back', -40, {}, -14, 34, 60, '#6f8f4a');
  const g = pick('shell', grass, 0.2, { plain: true }); g.face(V(-50, 0, 2), V(50, 0, 2), V(50, 0, -40), V(-50, 0, -40));
  // the garden the cottage stands on, held by a stone wall, and the steps up to it
  const U = 0.6; const T = pick('shell', stone, 0.3); const raised = (l, h = U) => T.block(l.map(([x, y]) => on(x, y, h)), 0, h);
  raised([[428, 524], [470, 548], [560, 574], [660, 592], [752, 566], [800, 440], [440, 440]]); raised([[752, 556], [815, 602], [912, 620], [1050, 636], [1500, 700], [1500, 440], [752, 440]]);
  const steps = pick('solid', stone, 0.3); raised([[752, 556], [815, 602], [860, 556], [860, 500]]); for (const [h, l] of [[0.45, [[748, 570], [836, 592], [840, 560], [760, 548]]], [0.3, [[722, 590], [826, 616], [836, 588], [748, 570]]], [0.15, [[694, 616], [816, 646], [826, 612], [722, 590]]]]) steps.block(l.map(([x, y]) => on(x, y, h)), 0, h);

  // the cottage: two gables and the middle part with the door
  const f = pick('front', plaster, 0); const s = pick('solid', plaster, 0); const R = pick('front', tile, 0.5); const b = pick('front', dark); const M = pick('front', tile, 0.5, { plain: true });
  const kL = 0.0153; const kC = 0.0161; const kR = 0.0149; const kB = 0.0208; const at = (k, ...l) => l.map(([x, y]) => spot(x, y, k)); const foot = (p) => V(p.x, 0.3, p.z);
  const wing = (k, x0, x1, yb, y0, tip, side) => { // a gable front with its two long walls
    const [a, c, r, t, l] = at(k, [x0, yb], [x1, yb], [x1, y0], tip, [x0, y0]); s.face(a, c, r, t, l); s.face(foot(a), foot(c), c, a); const deep = V(0, 0, -4.4); const far1 = (p) => p.clone().add(deep);
    if (side < 0) f.face(foot(a).add(deep), foot(a), l, far1(l)); else f.face(foot(c), foot(c).add(deep), far1(r), r);
    const w = side < 0 ? [c, r] : [a, l]; const z = -1200 * kC; const m = w.map((p) => V(p.x, p.y, z)); if (side < 0) f.face(foot(w[0]), foot(m[0]), m[1], w[1]); else f.face(foot(m[0]), foot(w[0]), w[1], m[1]);
  };
  wing(kL, 590, 758, 545, 300, [648, 128], -1); wing(kR, 1008, 1182, 575, 300, [1113, 126], 1);
  { const [a, c, r, l] = at(kC, [748, 560], [1016, 560], [1016, 296], [748, 296]); s.face(foot(a), foot(c), r, l); }
  // roof
  const over = 0.985; const A = spot(647, 116, kL * over); const E1 = spot(765, 308, kL * over); const M1 = spot(765, 310, kC * 0.965); const M2 = spot(1018, 312, kC * 0.965); const E2 = spot(1016, 308, kR * over); const C = spot(1114, 112, kR * over); const B = spot(815, 154, 0.0188); const O1 = spot(538, 312, kL * over); const O2 = spot(1218, 314, kR * over);
  M.face(E1, B, A); M.face(E1, M1, B); M.face(M1, M2, B); M.face(M2, E2, B); M.face(E2, C, B);
  const deep = V(0, 0, -4.8); const bk = (p) => p.clone().add(deep); R.face(bk(O1), O1, A, bk(A)); R.face(O2, bk(O2), bk(C), C); R.face(bk(A), A, B); R.face(C, bk(C), B); R.face(bk(C), bk(A), B);
  for (const [p, q] of [[O1, A], [A, E1], [E2, C], [C, O2]]) b.beam(p, q, 0.16, 0.2); b.beam(M1, M2, 0.14, 0.12);
  // under the edge of the gables
  for (const [k, ...l] of [[kL, [538, 316], [592, 322], [648, 128], [647, 116]], [kL, [647, 116], [648, 128], [756, 306], [766, 308]], [kR, [1014, 308], [1010, 312], [1113, 126], [1114, 112]], [kR, [1114, 112], [1113, 126], [1180, 318], [1218, 318]]]) M.face(...at(k * 0.997, ...l));
  // chimney, little roof over the door, the lean-to
  { const [a, c] = at(0.0163, [994, 200], [1050, 200]); const t = spot(1000, 84, 0.0163).y; const q = [a, c, V(c.x, 0, c.z - 0.8), V(a.x, 0, a.z - 0.8)]; const Q = pick('front', brick, 0.5); Q.block(q, 4.4, t); Q.block(q.map((p, i) => V(p.x + (i % 3 ? 0.08 : -0.08), 0, p.z + (i < 2 ? 0.08 : -0.08))), t, t + 0.28); Q.block([V(a.x + 0.25, 0, a.z - 0.15), V(c.x - 0.25, 0, a.z - 0.15), V(c.x - 0.25, 0, a.z - 0.55), V(a.x + 0.25, 0, a.z - 0.55)], t + 0.28, t + 0.55); }
  { const [l, r] = at(kC * 0.995, [822, 358], [936, 358]); const [m, n] = at(kC * 0.94, [798, 391], [926, 393]); R.face(m, n, r, l); b.beam(m, n, 0.1, 0.1); f.face(V(l.x, m.y, l.z), m, l); f.face(n, V(r.x, n.y, r.z), r); }
  { const k = kR * 1.04; const [a, c, d, e] = at(k, [1182, 520], [1232, 532], [1232, 400], [1182, 352]); s.face(foot(a), foot(c), d, e); R.face(...at(k * 0.96, [1180, 350], [1244, 398]).reverse(), ...at(k * 1.14, [1180, 350], [1240, 392])); }

  // fence along the road, post by post
  const P = [[194, 562, 652], [222, 612, 686], [264, 634, 718], [329, 660, 752], [409, 686, 784], [510, 720, 826]].map(([x, y0, y1]) => { const p = on(x, y1); const k = kAt(y1); const w = 0.13; b.block([V(p.x - w, 0, p.z + w), V(p.x + w, 0, p.z + w), V(p.x + w, 0, p.z - w), V(p.x - w, 0, p.z - w)], 0, 6.6 - (y0 - 160) * k); return p; });
  for (const h of [0.42, 0.8]) chain(b, P.map((p) => down(p, h)), 0.07, 0.13);

  // trees, neighbours and everything around
  const tree = { round: 26, cross: 0.85 }; const small = { round: 8, cross: 0.85 };
  thing('treeA', 0.0162, tree); thing('treeB', 0.0212, tree); thing('treeC', 0.0325, { round: 20 }); thing('treeD', 0.0328, { round: 20 }); thing('houseA', kAt(552), { round: 34 }); thing('houseB', kAt(512) * 1.02, { round: 30 }); thing('cypress', 0.03, small);
  stood('mail', 704, { round: 12, cross: 0.5 }); stood('sign', 730, { round: 5 }); stood('gate', 744, { round: 6 }); put('bike', 598, U, { round: 3 }); put('cat', 602, U, { round: 14 }); put('plantP', 602, U, small); put('pot2', 558, U, small);
  thing('lamA', kL * 0.985, small); thing('lamB', kL * 0.985, small); put('bushA', 540, U, tree); put('bushB', 552, U, tree); put('red', 572, U, tree); stood('bushR', 760, { round: 40 }); stood('bushL', 760, { round: 34 });
}

// Life on the square, in picture points on the ground. face: the point somebody looks at.
export const LIFE = {
  sparkle: [['smoke', 16, [1022, 64], 0.0163, [0.14, 0.1, 0.14]], ['pollen', 60, [600, 560], 0.0135, [16, 3, 9]]],
  middle: [0, 2.4, -15.5], turn: 34, air: '#8cc7ea',
  floor: [[330, 552], [440, 604], [560, 648], [690, 656], [830, 684], [930, 756], [800, 860], [560, 830], [420, 735], [330, 690], [262, 640], [250, 590]],
  seats: [],
  desks: [{ at: [560, 720], turn: 40 }, { at: [700, 730], turn: -30 }, { at: [430, 660], turn: 40 }, { at: [820, 745], turn: -40 }, { at: [330, 610], turn: 40 }],
  rest: [{ at: [420, 640], face: [520, 700], pose: 'drink', carry: 'cup' }, { at: [640, 690], face: [560, 760], pose: 'read', carry: 'book' }, { at: [330, 640], face: [420, 620], pose: 'drink', carry: 'cup' }, { at: [760, 700], face: [700, 780], pose: 'read', carry: 'book' }, { at: [300, 590], face: [380, 600] }],
  door: [330, 606], // where you go outside
  front: [[470, 730], [560, 752], [650, 756], [740, 744]], meet: [600, 706], screens: {}, wood: '#a97642',
};
