// The seaside bakery. Numbers are positions in the picture; the room itself is worked out from them.
export const EYE = { f: 1800, horizon: -60, height: 4.2 };
export function plan({ pick, thing, on, spot, kAt, V, wallOf, group }) {
  const wood = '#a5703f'; const dark = '#7d5231'; const top = '#bd854c'; const plaster = '#e6cfa6'; const brickC = '#a85a40'; const stoneC = '#8f8b84';
  const wl = wallOf([40, 580], [609, 411]); const wr = wallOf([609, 411], [1088, 497]); const wf = wallOf([714, 742], [1088, 571]);
  const s = pick('shell', plaster, 0); const f = pick('front', dark); const D = pick('solid', wood); const T = pick('solid', top);
  // left wall with its gable, right wall, and the short piece by the door
  s.face(...[[40, 580], [609, 411], [609, 130], [473, -60], [262, -60], [12, 246], [40, 246]].map((p) => wl.at(...p)));
  s.face(wr.at(609, 411), wr.at(1088, 497), wr.at(1088, 120), wr.at(609, 60));
  s.face(on(1088, 497), on(1088, 571), wf.at(1088, 200), wr.at(1088, 200));
  // floor with its stone edge
  const edge = [[36, 614], [504, 838], [714, 742], [1088, 571]].map(([x, y]) => on(x, y));
  pick('shell', wood).level(on(36, 578), edge[0], edge[1], edge[3], on(1088, 496), on(609, 409));
  const down = (p, h) => V(p.x, h, p.z); const under = pick('shell', stoneC, 0.3);
  for (let i = 0; i < 3; i++) under.face(down(edge[i], -0.42), down(edge[i + 1], i === 0 ? -0.42 : -0.42), edge[i + 1], edge[i]);
  under.face(down(on(36, 578), -0.42), down(edge[0], -0.42), edge[0], on(36, 578));
  // outside: terrace, low sea wall, sea and sky
  const ground = pick('shell', '#a9a184', 0, { plain: true }); const g = (h, ...l) => ground.level(...l.map(([x, y]) => on(x, y, h)));
  g(-0.04, [1086, 440], [1500, 530], [1500, 900], [1086, 900]); g(-0.04, [1086, 573], [1086, 900], [714, 900], [714, 746]);
  g(-0.43, [714, 746], [714, 1050], [-300, 1050], [-300, 700], [36, 600], [504, 800]);
  pick('shell', '#a9a184', 0, { plain: true, fold: [1120, 1344] }).face(V(-30, -0.47, -2), V(30, -0.47, -2), V(30, -0.47, -20), V(-30, -0.47, -20));
  const sea = pick('shell', stoneC, 0.2); const sw = [[1080, 440], [1500, 530]].map(([x, y]) => on(x, y)); sea.block([sw[0], sw[1], V(sw[1].x + 0.05, 0, sw[1].z - 0.32), V(sw[0].x + 0.05, 0, sw[0].z - 0.32)], -0.05, 0.4);
  const Z = -20; const cut = 4.2 - ((215 + 60) * 20) / 1800; const far = (a, b, h0, h1) => pick('front', '#8cc4e8', 0, { plain: true, fold: [a, b] }).face(V(-30, h0, Z), V(30, h0, Z), V(30, h1, Z), V(-30, h1, Z));
  far(1092, 1344, -3, cut); far(1136, 1344, cut, 12);
  // the roof: boards seen from inside, red tiles outside
  const board = pick('shell', dark); const A = wl.at(609, 130); const B = wl.at(473, -60); const e = wr.at(1132, 207);
  const flat = plane(A, B, e); board.face(flat(609, 130), flat(1130, 207), flat(955, -60), flat(473, -60));
  const tiles = pick('front', '#b5503c', 0.3); const r1 = wl.at(262, -60); const r2 = wl.at(8, 250); const n = V(wl.n.x, 0, wl.n.z); tiles.face(r1, r2, r2.clone().addScaledVector(n, -1.1), r1.clone().addScaledVector(n, -1.1));
  function plane(a, b, c) { const m = b.clone().sub(a).cross(c.clone().sub(a)); const o = V(0, EYE.height, 0); return (x, y) => { const ray = spot(x, y, 1).sub(o); return o.clone().addScaledVector(ray, a.clone().sub(o).dot(m) / ray.dot(m)); }; }
  // beams
  const tie = (w, a, b, tall, deep = 0.13) => { const p = w.at(...a); const q = w.at(...b); const m = w.n.clone().multiplyScalar(deep / 2 - 0.01); f.beam(p.add(m), q.add(m), deep, tall); };
  tie(wl, [250, 172], [606, 141], 0.17); tie(wl, [52, 186], [168, 172], 0.16); tie(wl, [165, 44], [520, 24], 0.18); tie(wr, [612, 143], [872, 186], 0.17);
  const post = (w, x0, x1, y0, y1, deep = 0.13) => { const a = w.at(x0, y1); const b = w.at(x1, y1); const t = w.at(x0, y0).y; f.block([a, b, b.clone().addScaledVector(w.n, deep), a.clone().addScaledVector(w.n, deep)], a.y, t); };
  post(wl, 33, 52, 220, 600); post(wl, 597, 612, 135, 370, 0.08); post(wl, 470, 492, 60, 138, 0.1);
  // the piece of wall over the way out, with its big post
  const over = (w, x0, x1, y0a, y0b, y1a, y1b, deep, F) => { const q = [w.at(x0, y1a), w.at(x1, y1b), w.at(x1, y0b), w.at(x0, y0a)]; const back = q.map((p) => p.clone().addScaledVector(w.n, -deep)); F.face(...q); F.face(back[1], back[0], back[3], back[2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.face(q[j], q[i], back[i], back[j]); } };
  over(wf, 880, 1088, 254, 218, 334, 282, 0.16, pick('solid', plaster, 0)); over(wf, 876, 1066, 230, 196, 256, 222, 0.2, pick('solid', dark)); over(wf, 900, 1018, 336, 300, 350, 314, 0.17, f);
  over(wf, 876, 911, -60, -60, 256, 240, 0.24, f); over(wf, 878, 896, 256, 250, 412, 408, 0.12, f); over(wf, 884, 911, 568, 566, 682, 668, 0.17, f); over(wf, 1064, 1088, 215, 212, 590, 571, 0.14, pick('shell', stoneC, 0.2));
  // the open door
  { const a = on(1008, 613); const b = on(1107, 638); const t = V(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(0.05); f.block([a, b, b.clone().add(t), a.clone().add(t)], 0.01, 1.82); }

  // oven: an arch of bricks, a stone shelf, and the chimney
  const O = pick('front', brickC, 0.5); const of = wallOf([190, 536], [306, 516]); const arch = [[186, 456], [188, 392], [204, 358], [226, 343], [250, 339], [276, 350], [294, 380], [302, 436]].map((p) => of.at(...p));
  const back = arch.map((p) => p.clone().addScaledVector(of.n, -0.62)); O.face(arch[0], ...arch.slice(1).reverse()); for (let i = 0; i < arch.length - 1; i++) O.face(arch[i + 1], arch[i], back[i], back[i + 1]);
  const deep = (w, a, b, d) => [a, b, b.clone().addScaledVector(w.n, -d), a.clone().addScaledVector(w.n, -d)];
  O.block(deep(of, on(190, 536), on(306, 516), 0.62), 0, 0.5); pick('front', stoneC, 0.3).block(deep(of, on(182, 545), on(312, 521), 0.72), 0.49, 0.58);
  { const a = wl.at(168, 330); const b = wl.at(249, 330); O.block([a, b, b.clone().addScaledVector(wl.n, 0.3), a.clone().addScaledVector(wl.n, 0.3)], 1.0, 4.9); }
  // bread case: a cupboard with open shelves
  const bf = wallOf([308, 512], [434, 488]); const cb = deep(bf, on(308, 512), on(434, 488), 0.4); D.block(cb, 0, 1.83);
  // counters
  const slab = (h, pts, t = 0.05) => T.block(pts.map(([x, y]) => on(x, y, h)), h - t, h); const box = (h, pts, F = D) => F.block(pts.map(([x, y]) => on(x, y)), 0, h);
  const grey = pick('solid', '#8d9296', 0.2);
  slab(0.5, [[436, 412], [606, 381], [604, 352], [420, 386]]); box(0.45, [[440, 472], [606, 440], [604, 412], [425, 452]], grey);
  slab(0.5, [[606, 381], [752, 406], [768, 374], [607, 349]]); box(0.45, [[606, 440], [752, 466], [768, 432], [607, 410]]);
  slab(0.56, [[45, 516], [100, 506], [300, 560], [262, 610]]); slab(0.56, [[196, 584], [270, 612], [458, 556], [396, 526]]);
  box(0.51, [[52, 612], [90, 600], [270, 668], [196, 676]]); box(0.51, [[198, 676], [272, 708], [340, 684], [300, 650]]); box(0.51, [[340, 672], [450, 648], [440, 618], [330, 640]]);
  // cake counter and the coffee bar
  slab(0.54, [[556, 498], [572, 515], [692, 480], [664, 451], [560, 470]]); box(0.49, [[578, 598], [688, 564], [664, 536], [560, 566]]);
  slab(0.53, [[706, 422], [918, 484], [998, 458], [786, 400]]); box(0.48, [[714, 505], [918, 560], [994, 534], [790, 480]]);
  // shelves by the coffee machine
  const shelf = (w, x0, y0, x1, y1, d = 0.16) => { const a = w.at(x0, y0); const b = w.at(x1, y1); f.block([a, b, b.clone().addScaledVector(w.n, d), a.clone().addScaledVector(w.n, d)], Math.min(a.y, b.y) - 0.03, Math.max(a.y, b.y)); };
  shelf(wr, 800, 250, 876, 262); shelf(wr, 794, 297, 876, 312);

  const plants = { round: 6, cross: 0.8 }; const put = (id, y, h, o) => thing(id, kAt(y, h), o);
  const onWall = (id, w, x, o = {}, q = 0.985) => thing(id, w.k(x) * q, o);
  onWall('pan1', wl, 88, { round: 4 }); onWall('pan2', wl, 128, { round: 4 }); put('breadT', 260, 1.83, { round: 14 });
  put('baguettes', 520, 0.56, { round: 16 }); put('rolls', 535, 0.56, { round: 14 }); put('croiss', 560, 0.56, { round: 12 }); put('pin', 578, 0.56, { round: 5 });
  onWall('herb1', wl, 560, plants, 0.97); onWall('herb2', wl, 592, plants, 0.97); onWall('garlic', wr, 640, { round: 7, cross: 0.9 }, 0.97);
  put('jarF', 368, 0.5, { round: 8 }); put('spoons', 366, 0.5, { round: 8 }); put('loaf', 384, 0.5, { round: 9 }); put('mixer', 366, 0.5, { round: 9 }); put('tray', 398, 0.5, { round: 4 });
  put('espresso', 424, 0.53, { round: 22 }); put('jug', 427, 0.53, { round: 6 }); put('cupA', 443, 0.53, { round: 5 });
  thing('stool1', kAt(536), { round: 7, cross: 0.8 }); thing('stool2', kAt(558), { round: 7, cross: 0.8 });
  onWall('plantA', wr, 820, plants, 0.985); onWall('plantB', wr, 850, { round: 5 }, 0.985); onWall('jars', wr, 840, { round: 7 }, 0.985); onWall('mugs', wr, 840, { round: 5 }, 0.985);
  thing('ivy', wf.k(1000) * 0.985, { round: 6, cross: 0.5 });
  put('cake', 488, 0.54, { round: 14 }); put('dome', 468, 0.845, { round: 12 }); put('milk', 484, 0.845, { round: 6 }); put('bun', 478, 0.845, { round: 5 });
  // the glass counter keeps its cakes behind real glass
  const cq = [[456, 640], [578, 602], [527, 578], [405, 616]].map(([x, y]) => on(x, y)); D.block(cq, 0, 0.24);
  { const half = (a, b) => a.clone().lerp(b, 0.55); const lo = cq.map((p) => down(p, 0.24)); const hi = [half(cq[0], cq[3]), half(cq[1], cq[2]), cq[2], cq[1 + 2]].map((p) => down(p, 0.845)); D.face(...hi); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; D.face(lo[i], lo[j], hi[j], hi[i]); } }
  thing('sack1', kAt(714), { round: 16 }); thing('sack2', kAt(692), { round: 16 }); thing('basket', kAt(744), { round: 24 }); thing('board', kAt(690), { round: 7 }); thing('cat', kAt(648), { round: 12 });
  thing('pot', kAt(610), plants); thing('bush', kAt(752), { round: 24, cross: 0.6 }); thing('sign', kAt(660), { round: 7 });
  for (const [id, y] of [['table1', 506], ['chair1', 522], ['table2', 552], ['chair2', 546]]) thing(id, kAt(y), { round: 6, cross: 0.5 });
}

// Life in the room, in picture points on the floor. face: the point somebody looks at.
export const LIFE = {
  lift: 24, // keeps the board under the roof in view
  sparkle: [['spark', 14, [246, 425], 0.0071, [0.5, 0.2, 0.05]], ['steam', 10, [784, 338], 0.0072, [0.2, 0.05, 0.1]], ['dust', 34, [600, 520], 0.0072, [6, 2, 3]]],
  middle: [0, 1, -12.2], turn: 42, air: '#a9d3ea',
  floor: [[60, 612], [504, 826], [716, 734], [1080, 566], [1080, 500], [609, 416], [60, 580]],
  seats: [
    { at: [352, 592], face: [310, 640], laptop: [[362, 560], 0.56], like: 0 }, { at: [612, 520], face: [628, 560], laptop: [[660, 472], 0.54], like: 1 }, { at: [925, 494], face: [905, 540], laptop: [[925, 458], 0.53], like: 2 },
    { at: [757, 532], face: [790, 475], sit: 0.42, laptop: [[772, 430], 0.53] }, { at: [830, 556], face: [866, 500], sit: 0.42, laptop: [[862, 456], 0.53] },
  ],
  desks: [{ at: [600, 668], turn: 60 }, { at: [846, 602], turn: -60 }, { at: [716, 640], turn: -60 }, { at: [490, 720], turn: 60 }, { at: [940, 600], turn: -120 }],
  rest: [{ at: [956, 612], face: [900, 700], pose: 'drink', carry: 'cup' }, { at: [690, 560], face: [760, 640], pose: 'read', carry: 'book' }, { at: [500, 560], face: [470, 640], pose: 'drink', carry: 'cup' }, { at: [640, 700], face: [700, 760], pose: 'read', carry: 'book' }],
  door: [960, 604], // where you go outside
  front: [[560, 730], [640, 700], [720, 668], [800, 640]], meet: [690, 636], screens: {},
  board: { on: [[276, 64], [464, 47], [464, 127], [276, 149]], k: null, wall: [[40, 580], [609, 411]] }, wood: '#bd854c',
};
