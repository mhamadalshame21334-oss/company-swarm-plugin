// The main office. Numbers are positions in the picture; the room itself is worked out from them.
export function plan({ pick, thing, on, spot, kAt, V }) {
  const wood = '#a5703f'; const dark = '#7d5231'; const desk = '#b9824c'; const wall = '#e2c9a0'; const cloth = '#d9b98a';
  // floor lines where the walls stand: left end, corner behind the post, right end
  const lineL = (x) => 605 - (x - 80) * 0.2262; const lineR = (x) => 453 + (x - 733) * 0.269;
  const L = on(80, lineL(80)); const C = on(733, 453); const R = on(1264, lineR(1264));
  const kL = (x) => kAt(lineL(x)); const kR = (x) => kAt(lineR(x));
  const wallL = (x, y) => spot(x, y, kL(x)); const wallR = (x, y) => spot(x, y, kR(x));
  const top = 4.5; const up = (p, h) => V(p.x, h, p.z);
  const out = (a, b) => { const d = V(b.x - a.x, 0, b.z - a.z).normalize(); return V(-d.z, 0, d.x); }; // out of the wall, into the room
  const nL = out(L, C); const nR = out(C, R);

  const shell = pick('shell', wall, 0);
  shell.face(up(L, 0), up(C, 0), up(C, top), up(L, top));
  shell.face(up(C, 0), up(R, 0), up(R, top), up(C, top));
  // floor, with the step by the door and a thick wooden edge
  const edge = [[80, 607], [235, 679], [217, 687], [313, 730], [348, 722], [577, 827], [1264, 588], [733, 453]].map(([x, y]) => on(x, y));
  const F = pick('shell', wood); const under = pick('shell', '#6d4637');
  [[0, 1, 6, 7], [1, 2, 3, 4], [5, 6, 1, 4]].forEach((q) => { const c = q.map((i) => edge[i]); F.level(...c); });
  for (let i = 0; i < 6; i++) { const a = edge[i]; const b = edge[i + 1]; under.face(up(a, -0.2), up(b, -0.2), b, a); }
  // brick ends of the walls
  const brick = pick('shell', '#8c5140', 0.4);
  const bl = on(40, 594); const br = on(1305, 580);
  brick.face(up(bl, 0), up(L, 0), up(L, 4.6), up(bl, 4.6)); brick.face(up(R, 0), up(br, 0), up(br, 4.6), up(R, 4.6));
  // roof: two slopes that meet over the middle post
  const roof = pick('shell', dark);
  const post = on(733, 567);
  const ridge = up(post, 6.4); const uC = up(C, top);
  const slope = (a, b, c, px) => { // where the painter's line of sight meets that slope
    const n = V(b.x - a.x, b.y - a.y, b.z - a.z).cross(V(c.x - a.x, c.y - a.y, c.z - a.z)); const eye = V(0, 3, 0); const ray = spot(px[0], px[1], 1).sub(eye);
    return eye.clone().addScaledVector(ray, V(a.x, a.y - 3, a.z).dot(n) / ray.dot(n));
  };
  const uL = up(L, top); const uR = up(R, top);
  roof.face(uL, uC, ridge, slope(uL, uC, ridge, [128, 6])); roof.face(uC, uR, slope(uC, uR, ridge, [1218, 6]), ridge);

  // posts on the walls
  const b = pick('front', dark); const s = pick('shell', dark);
  const wallPost = (w, x, half, n, h = top) => { const a = w(x - half, 300); const c = w(x + half, 300); const t = 0.12; s.block([a, c, c.clone().addScaledVector(n, t), a.clone().addScaledVector(n, t)], 0, h); };
  wallPost(wallL, 97, 8, nL); wallPost(wallL, 322, 12, nL); wallPost(wallL, 520, 12, nL); wallPost(wallR, 948, 10, nR); wallPost(wallR, 1250, 8, nR);
  // the big post in the middle and the beams overhead
  b.block([on(717, 564), on(733, 570), on(749, 565), on(733, 560)], 0, 5.7);
  const air = (x, y, h) => spot(x, y, (h - 3) / (250 - y));
  const tie = (a, c, w, h) => b.beam(a, c, w, h);
  tie(air(88, 82, 4.48), air(300, 38, 4.48), 0.2, 0.22); tie(air(318, 102, 4.48), air(512, 70, 4.48), 0.2, 0.24); tie(air(1256, 88, 4.46), air(1108, 58, 4.46), 0.2, 0.2);
  const P1 = wallL(520, 118); const P2 = wallR(946, 113); const mid = spot(733, 90, 0.0096);
  tie(P1, mid, 0.18, 0.26); tie(mid, P2, 0.18, 0.26);
  // corner braces under the balcony
  tie(spot(524, 358, 0.0116), spot(563, 318, 0.0116), 0.08, 0.13);
  tie(spot(672, 320, 0.0112), spot(716, 376, 0.0098), 0.08, 0.14); tie(spot(793, 320, 0.0112), spot(751, 374, 0.0098), 0.08, 0.14);

  // balcony: floor, beam, rail and bars
  const m1 = wallL(521, 300); const m2 = wallR(946, 300); const kM = kL(521); const inner = up(C, 0);
  b.block([m1, m2, inner], 2.17, 2.44);
  const bar = (x0, y0, x1, y1, d = 0.05) => { const a = spot(x0, y1, kM * 0.995); const c = spot(x1, y0, kM * 0.995); b.block([a, V(c.x, 0, a.z), V(c.x, 0, a.z - d), V(a.x, 0, a.z - d)], a.y, c.y); };
  bar(522, 241, 716, 251, 0.08); bar(749, 239, 822, 249, 0.08); bar(862, 240, 946, 249, 0.08);
  for (const x of [541, 562, 585, 607, 630, 655, 681, 703, 763, 784, 804, 880, 896, 911, 930]) bar(x - 3, 250, x + 3, 298);
  bar(816, 232, 828, 300, 0.1); bar(851, 232, 863, 300, 0.1);
  // wall shelves
  const shelf = (x0, x1) => { const a = wallL(x0, 300); const c = wallL(x1, 300); const d = 0.2; const q = [a, c, c.clone().addScaledVector(nL, d), a.clone().addScaledVector(nL, d)]; s.block(q, 2.4, 2.58); };
  shelf(108, 309); shelf(336, 508);

  // desks by the window
  const D = pick('solid', desk);
  const slab = (h, pts, t = 0.05) => D.block(pts.map(([x, y]) => on(x, y, h)), h - t, h); const stand = (h, pts, h0 = 0) => D.block(pts.map(([x, y]) => on(x, y)), h0, h);
  slab(0.62, [[391, 485], [520, 517], [641, 498], [525, 465]]);
  stand(0.57, [[483, 577], [518, 588], [586, 570], [553, 560]]); stand(0.57, [[588, 570], [640, 555], [632, 549], [580, 564]]); stand(0.57, [[393, 549], [402, 551], [440, 536], [430, 534]]);
  // desk under the balcony
  slab(0.62, [[562, 452], [640, 464], [716, 447], [650, 431]]); stand(0.57, [[655, 507], [712, 500], [712, 484], [655, 490]]); stand(0.57, [[575, 512], [582, 513], [620, 497], [612, 496]]);
  // desks in front
  slab(0.46, [[455, 640], [632, 713], [708, 690], [560, 603]]); slab(0.46, [[640, 640], [735, 688], [803, 656], [712, 618]]);
  stand(0.41, [[593, 780], [632, 797], [700, 772], [661, 757]]); stand(0.41, [[461, 718], [486, 729], [522, 706], [498, 696]]);
  stand(0.41, [[782, 735], [792, 738], [798, 734], [788, 731]]); stand(0.41, [[729, 760], [741, 765], [750, 760], [738, 755]]);
  // sofa and low table
  const S = pick('solid', cloth, 0.25); const so = (h, pts, h0 = 0) => S.block(pts.map(([x, y]) => on(x, y)), h0, h);
  so(0.36, [[160, 598], [197, 607], [340, 565], [302, 553]], 0.05); so(0.74, [[157, 595], [168, 598], [312, 556], [300, 551]], 0.05);
  so(0.52, [[157, 597], [197, 609], [214, 604], [174, 591]], 0.05); so(0.5, [[327, 570], [343, 566], [301, 553], [287, 557]], 0.05);
  slab(0.22, [[247, 577], [283, 604], [377, 576], [334, 555]], 0.04);
  for (const [x, y] of [[250, 577], [283, 601], [373, 576], [334, 558]]) { const p = on(x, y, 0.22); const t = 0.035; S.block([V(p.x - t, 0, p.z - t), V(p.x + t, 0, p.z - t), V(p.x + t, 0, p.z + t), V(p.x - t, 0, p.z + t)], 0, 0.18); }
  // bookcases and drawers
  stand(1.38, [[698, 488], [785, 500], [803, 493], [722, 481]]); stand(0.49, [[886, 516], [928, 523], [941, 516], [900, 510]]); stand(1.33, [[1146, 577], [1222, 596], [1242, 586], [1168, 560]]);

  // everything with a soft shape
  const plants = { round: 7, cross: 0.9 };
  const stood = (id, y, o) => thing(id, kAt(y), o); const put = (id, y, h, o) => thing(id, kAt(y, h), o);
  stood('monstera', 604, plants); stood('rubber', 560, plants); stood('palm', 528, plants); stood('leafy', 558, plants); stood('aloe', 558, plants);
  thing('topplant', 0.0086, plants); thing('plantwin', kR(1086) * 0.97, plants);
  stood('chairA', 566, { round: 12 }); stood('chairB', 508, { round: 11 }); thing('chairC', 0.0058, { round: 16 }); stood('box560', 582, { round: 16 }); stood('cat', 606, { round: 16 });
  put('mugA', 508, 0.62, { round: 7 }); put('cactus', 506, 0.62, { round: 6 }); put('papersA', 494, 0.62, { round: 9 }); put('cups', 575, 0.22, { round: 7 }); thing('case1', 0.0087, { round: 5 });
  put('lampA', 482, 0.62, { round: 5 }); put('crtA', 485, 0.62, { round: 18 }); put('monA', 482, 0.62, { round: 7 }); put('monB', 446, 0.62, { round: 7 }); put('towerB', 438, 0.62, { round: 14 });
  put('lampC', 628, 0.46, { round: 6 }); put('crtC', 652, 0.46, { round: 24 }); put('papersC', 640, 0.46, { round: 12 }); put('booksC', 640, 0.46, { round: 12 }); put('papersD', 692, 0.46, { round: 12 }); put('mugC', 658, 0.46, { round: 9 }); put('minicat', 670, 0.46, { round: 7 });
  thing('shelf1', kL(140) * 0.975, plants); thing('shelf2', kL(270) * 0.975, plants); thing('shelf3', kL(365) * 0.975, plants); thing('shelf4', kL(485) * 0.97, plants);
  thing('mezzplant', kM * 1.04, plants); thing('mezzvine', kM * 0.975, plants); thing('hangR', kR(1200) * 0.92, plants); thing('hangL', 0.0112, plants); thing('lantern', 0.0092, { round: 9, cross: 1 });
  thing('stairs', kAt(508) * 0.99, { round: 9, cross: 0.8 });
}

// Where the painted people are (depth), and free places to stand for new people: x, feet, height in picture pixels
export const PEOPLE = [0.00835, 0.0089, 0.0073, 0.0079, 0.0095];
export const SPOTS = [[985, 640, 142], [840, 700, 158], [440, 632, 146], [600, 560, 122], [1080, 660, 146], [900, 560, 118], [350, 640, 146]];

// Life in the room, in picture points on the floor. face: the point somebody looks at.
export const LIFE = {
  floor: [[104, 604], [240, 667], [320, 716], [350, 712], [577, 806], [1236, 590], [733, 468]],
  seats: [ // like: the painted person who sat here
    { at: [448, 574], face: [472, 505], sit: 0.38, screen: 'crtA', like: 0 }, { at: [668, 527], face: [628, 455], sit: 0.38, screen: 'monB', like: 1 },
    { at: [722, 652], face: [640, 668], sit: 0.34, like: 2 }, { at: [519, 752], face: [572, 690], sit: 0.32, laptop: [[562, 664], 0.46] }, { at: [606, 516], face: [556, 484], sit: 0.36, like: 3 },
  ],
  desks: [{ at: [985, 636], turn: -120 }, { at: [860, 690], turn: -120 }, { at: [905, 575], turn: -125 }, { at: [1090, 645], turn: -120 }, { at: [745, 735], turn: -118 }, { at: [395, 690], turn: 115 }],
  rest: [{ at: [218, 609], face: [330, 640], sit: 0.36, step: [262, 622] }, { at: [287, 588], face: [390, 620], sit: 0.36, step: [330, 604] }, { at: [830, 540], face: [760, 640], pose: 'drink', carry: 'cup' }, { at: [775, 520], face: [740, 480], pose: 'read', carry: 'book' }, { at: [1130, 612], face: [1090, 700], pose: 'read', carry: 'book' }, { at: [420, 625], face: [500, 720], pose: 'drink', carry: 'cup' }],
  front: [[790, 712], [872, 700], [955, 676], [1040, 650]], meet: [905, 618],
  screens: { // corners in the picture: top left, top right, bottom right, bottom left
    crtA: { on: [[479.5, 442.5], [510.5, 451], [507, 479.5], [476, 470.5]], y: 485, h: 0.62, out: 0.13 }, monB: { on: [[606, 412.5], [637.5, 408], [637.5, 432.5], [604.5, 437]], y: 446, h: 0.62, out: 0.07 },
  },
  board: { on: [[548, 236], [698, 236], [698, 330], [548, 330]], k: 0.0111 }, wood: '#b9824c',
};
