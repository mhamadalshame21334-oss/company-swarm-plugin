// The greenhouse in the trees. Numbers are positions in the picture; the room itself is worked out from them.
export const EYE = { f: 1500, horizon: -80, height: 4.9 }; export const BACK = true;
export function plan({ pick, thing, on, V, wallOf, down, slab, box, tie, post, shelf, flat, far, chain, put, stood, hung }) {
  const wood = '#8f6238'; const dark = '#6d4726'; const top = '#a97642'; const glass = '#a9c9a8';
  const L = [170, 551]; const C = [505, 400]; const R = [1166, 592];
  const wl = wallOf(L, C); const wr = wallOf(C, R); far('back', -19.5, {}, -14, 18, 34, '#1f3a2c');
  const s = pick('shell', glass, 0, { plain: false }); const b = pick('front', dark); const D = pick('solid', wood); const T = pick('solid', top); const p = pick('shell', dark);
  s.face(wl.at(...L), wl.at(...C), wl.at(505, 200), wl.at(410, 92), wl.at(312, 150), wl.at(235, 168), wl.at(192, 205), wl.at(170, 280));
  s.face(wr.at(...C), wr.at(...R), wr.at(1166, 318), wr.at(505, 200));
  // the glass roof between the wall and the ridge
  const roof = flat(wr.at(505, 200), wr.at(1166, 318), wl.at(410, 92)); s.face(roof(505, 200), roof(1166, 318), roof(1050, 188), roof(410, 92));
  // floor on its wooden deck
  const edge = [[165, 558], [754, 806], [1182, 592]].map(([x, y]) => on(x, y)); const F = pick('shell', wood); F.level(on(...L), edge[0], edge[1], edge[2], on(...R), on(...C));
  const under = pick('front', dark); for (let i = 0; i < 2; i++) under.face(down(edge[i], -0.34), down(edge[i + 1], -0.34), edge[i + 1], edge[i]);
  // the raised floor on the left and its steps
  pick('solid', wood).block([[176, 500], [328, 547], [612, 456], [612, 398], [505, 361]].map(([x, y]) => on(x, y, 0.4)), 0, 0.4); D.block([[452, 522], [474, 546], [580, 510], [560, 488]].map(([x, y]) => on(x, y, 0.1)), 0, 0.2);
  // frame: posts, beams, arches and the ridge
  for (const [a, c, y0, y1] of [[166, 184, 270, 551], [284, 300, 160, 495], [412, 425, 100, 440]]) post(p, wl, a, c, y0, y1, 0.1);
  for (const [a, c, y0, y1] of [[499, 512, 205, 400], [584, 596, 215, 425], [688, 700, 230, 455], [905, 919, 262, 515], [1030, 1044, 290, 555], [1154, 1168, 312, 592]]) post(p, wr, a, c, y0, y1, 0.1);
  tie(b, wl, [172, 280], [505, 201], 0.13); tie(b, wr, [505, 201], [1166, 318], 0.13);
  const air = (w, ...l) => l.map((q) => w.at(...q)); chain(b, air(wl, [174, 285], [178, 240], [196, 200], [236, 168], [312, 150]), 0.12, 0.12); chain(b, air(wl, [312, 146], [410, 90]), 0.12, 0.13); b.beam(roof(406, 90), roof(1048, 187), 0.14, 0.14);
  const end = [[1048, 187], [1108, 208], [1142, 246], [1160, 290], [1166, 318]].map((q) => roof(...q)); const bow = (l) => l.map((q, i) => { const t = i / (l.length - 1); return V(q.x, q.y + Math.sin(t * Math.PI) * 0.18, q.z); }); chain(b, end, 0.12, 0.12);
  for (const [x0, y0, x1, y1] of [[640, 140, 690, 238], [715, 152, 790, 252], [800, 163, 905, 275], [905, 175, 1034, 298]]) chain(p, bow([0, 0.25, 0.5, 0.75, 1].map((t) => roof(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))), 0.06, 0.06);

  // tables
  slab(T, 0.66, [[478, 377], [592, 423], [628, 404], [520, 358]]); D.block([[486, 404], [590, 448], [622, 430], [520, 384]].map(([x, y]) => on(x, y, 0.4)), 0.4, 0.6);
  slab(T, 0.45, [[584, 481], [715, 534], [776, 502], [648, 456]]); box(D, 0.4, [[590, 548], [715, 598], [770, 566], [652, 520]]);
  slab(T, 0.42, [[454, 591], [590, 650], [646, 619], [510, 568]]); box(D, 0.37, [[460, 656], [588, 714], [640, 682], [516, 632]]);
  slab(T, 0.49, [[700, 440], [866, 483], [940, 500], [955, 468], [705, 405]]); box(D, 0.44, [[704, 500], [868, 545], [940, 556], [950, 526], [712, 460]]);
  slab(T, 0.58, [[925, 559], [1002, 589], [1160, 521], [1076, 493]]); box(D, 0.53, [[932, 645], [1002, 678], [1158, 598], [1080, 568]]);
  // shelves on the wall
  shelf(b, wr, 680, 334, 786, 364); shelf(b, wr, 778, 314, 910, 346, 0.2); shelf(b, wr, 1028, 377, 1142, 402); shelf(b, wr, 1028, 424, 1142, 460);

  // everything that grows
  const g = { round: 7, cross: 0.85 }; const small = { round: 6, cross: 0.8 }; const jar = { round: 8, cross: 0.9 };
  thing('hangA', 0.0083, g); thing('orchid', 0.0086, g); thing('drop', 0.0086, { round: 14 }); hung('fernA', wr, 550, g, 0.94); hung('fernB', wr, 640, g, 0.92); thing('lamp', 0.0083, { round: 12 });
  put('pA', 508, 0.4, g); put('pB', 524, 0.4, g); put('pC', 537, 0.4, small); put('pD', 527, 0.4, small); put('pE', 518, 0.4, small); put('flask', 508, 0.4, jar); put('orch2', 478, 0.4, g); put('yel', 458, 0.4, g); put('orange', 450, 0.4, g); put('cloche', 464, 0.4, jar); put('birdA', 463, 0.4, { round: 7 });
  put('t1', 386, 0.66, g); put('t2', 394, 0.66, g); put('t3', 400, 0.66, g); put('t4', 409, 0.66, g); put('lily', 444, 0.4, g);
  put('s1', 486, 0.45, small); put('s2', 484, 0.45, small); put('sprout', 500, 0.45, small); stood('can', 592, { round: 14 });
  hung('jarsT', wr, 845, { round: 8 }, 0.975); hung('pots1', wr, 735, { round: 8 }, 0.98); hung('lampW', wr, 684, { round: 7 }, 0.98); hung('lampW2', wr, 906, { round: 8 }, 0.975);
  put('fl1', 430, 0.49, small); put('fl2', 438, 0.49, small); put('beak1', 458, 0.49, jar); put('beak2', 460, 0.49, jar); put('beak3', 482, 0.49, jar); put('book', 460, 0.49, { round: 3 });
  hung('herbs', wr, 975, { round: 7 }, 0.975); hung('sh1', wr, 1085, { round: 8 }, 0.98); hung('sh2', wr, 1090, { round: 7 }, 0.98);
  put('herbpot', 494, 0.58, small); put('mort2', 516, 0.58, jar); put('reeds', 508, 0.58, small); put('books', 520, 0.58, { round: 9 }); put('mortar', 556, 0.58, { round: 14 });
  stood('red', 618, g); stood('mid', 632, g); stood('big', 648, g); put('u1', 596, 0.42, small); put('u2', 606, 0.42, small); put('u3', 590, 0.42, small); put('v1', 620, 0.42, small); put('v2', 610, 0.42, jar); put('v3', 628, 0.42, jar); put('cloche2', 622, 0.42, jar);
  stood('cat', 744, { round: 22 }); stood('plantF', 754, { round: 9, cross: 0.95 }); stood('birdB', 736, { round: 9 }); stood('sack', 662, { round: 16 });
  hung('squirrel', wr, 1072, { round: 9 }, 0.985); hung('birdC', wr, 1012, { round: 7 }, 0.985);
}

// Life in the room, in picture points on the floor. face: the point somebody looks at.
export const LIFE = {
  sparkle: [['pollen', 80, [680, 420], 0.0074, [7, 3, 6]]],
  middle: [0, 1, -10.9], turn: 46, air: '#7f9f78',
  floor: [[335, 604], [754, 792], [1150, 590], [930, 540], [700, 470], [560, 505], [440, 545]],
  seats: [
    { at: [748, 512], face: [690, 540], laptop: [[708, 508], 0.45], like: 1 }, { at: [922, 606], face: [985, 580], laptop: [[968, 562], 0.58], like: 2 }, { at: [612, 590], face: [560, 650], laptop: [[560, 600], 0.42], like: 0 },
  ],
  desks: [{ at: [860, 650], turn: -60 }, { at: [790, 716], turn: 60 }, { at: [860, 578], turn: -60 }, { at: [700, 660], turn: 60 }, { at: [960, 700], turn: -60 }],
  rest: [{ at: [660, 640], face: [700, 740], pose: 'drink', carry: 'cup' }, { at: [820, 560], face: [800, 660], pose: 'read', carry: 'book' }, { at: [540, 560], face: [560, 660], pose: 'drink', carry: 'cup' }, { at: [900, 700], face: [900, 800], pose: 'read', carry: 'book' }],
  door: [912, 676], // where you go outside
  front: [[660, 716], [740, 740], [830, 722], [910, 690]], meet: [790, 640], screens: {},
  board: { on: [[797, 334], [899, 358], [899, 434], [797, 408]], wall: [[505, 400], [1166, 592]] }, wood: '#a97642',
};
