// All pictures are drawn here, pixel by pixel, on a small canvas that the page shows larger. No picture files.
const SKIN = [['#f7cfa8', '#dfa57c', '#f0a08c'], ['#e9b184', '#c98658', '#e08a70'], ['#c68a5c', '#a0673e', '#b8694c'], ['#8f5a3a', '#6d4029', '#8a4634'], ['#fbdcc0', '#e6b494', '#f5aa9a']];
const HAIR = [['#3a2a2c', '#251a1e', '#5c4442'], ['#7a4526', '#552d18', '#a4683a'], ['#d99a3c', '#ad7026', '#f3c56c'], ['#b8472e', '#86301f', '#de7048'], ['#2b3350', '#1b2138', '#465480'], ['#9aa0ac', '#737986', '#c6cbd3']];
const SHIRT = [['#e4574c', '#b43c3a', '#f5857a'], ['#3f8fd2', '#2a69a6', '#74b7ec'], ['#f2b134', '#c98820', '#ffd36e'], ['#5bb068', '#3e8650', '#8ed392'], ['#9a66c9', '#73469e', '#bf92e4'], ['#ee7fa5', '#c45a80', '#ffaac6'], ['#2fa9a0', '#1f7f7b', '#66cfc4'], ['#f08a3c', '#c4662a', '#ffb06e']];
const STYLES = ['short', 'bob', 'curly', 'bun', 'cap', 'scarf', 'spiky', 'beard', 'long', 'glasses'];
const INK = '#33202e';

export function hash(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
export function looks(id, boss) {
  const h = hash(id); const pick = (list, n) => list[Math.floor(h / n) % list.length];
  return { skin: pick(SKIN, 1), hair: pick(HAIR, 7), shirt: boss ? ['#3b4468', '#282f4c', '#5c6894'] : pick(SHIRT, 53), style: pick(STYLES, 431), boss };
}

// A small sheet of pixels. outline() puts a dark line around whatever was drawn, so every figure is easy to read on any floor.
function sheet(w, h) {
  const px = new Array(w * h).fill(null);
  const put = (x, y, a, b, c) => { for (let j = y; j < y + b; j += 1) for (let i = x; i < x + a; i += 1) if (i >= 0 && j >= 0 && i < w && j < h) px[j * w + i] = c; };
  const map = (x, y, rows, key) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (key[c]) put(x + i, y + j, 1, 1, key[c]); }));
  const outline = (c = INK) => { const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && px[j * w + i]; const add = []; for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) add.push(j * w + i); for (const n of add) px[n] = c; };
  const show = (ctx, x, y, flip) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const c = px[j * w + i]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + (flip ? w - 1 - i : i), y + j, 1, 1); } } };
  return { put, map, outline, show };
}

const FACE = ['...ssssssss...', '..ssssssssss..', '.ssssssssssss.', '.ssssssssssss.', '.ssssssssssss.', 'dssssssssssssd', 'dssssssssssssd', '.ssssssssssss.', '.dssssssssssd.', '..dssssssssd..', '....dddddd....'];
function head(s, x, y, l, mood) {
  const [skin, dark, blush] = l.skin; const [hair, deep, light] = l.hair; const [shirt, shade, shine] = l.shirt; const p = (a, b, w, h, c) => s.put(x + a, y + b, w, h, c);
  if (l.style === 'long') { p(0, 3, 16, 14, deep); p(0, 3, 2, 13, hair); }
  if (l.style === 'bob') p(0, 4, 16, 9, deep);
  s.map(x + 1, y + 3, FACE, { s: skin, d: dark });
  const top = (rows) => s.map(x, y, rows, { h: hair, H: deep, i: light, c: shirt, C: shade, k: shine, w: '#fff3dc' });
  const short = ['................', '....hhhhhhhh....', '..hhiiiihhhhhh..', '.hhiihhhhhhhhhh.', '.hhhhhhhhhhhhhH.', '.hhhhHhhhhhhhhH.', '.hh.....hhh..HH.', '.h............H.'];
  if (l.style === 'curly') top(['...hh.hhhh.hh...', '..hiihhiihhhhh..', '.hiihhhhhhhhhhh.', 'hhhhhhhhiihhhhhH', 'hhihhhhhhhhhhhHH', 'hhhhHhhhHhhhhhHH', '.hh..h.hh..h.HH.', 'hh............HH', 'hh............HH']);
  else if (l.style === 'spiky') top(['..h..hh...h.....', '..hh.hhh.hh.hh..', '.hhhhihhhhhhhh..', '.hhiihhhhhhhhhh.', 'hhhhhhhhhhhhhhH.', '.hhhhhhHhhhhhhHH', '.hh.hh..hh.hhHH.', '.h............H.']);
  else if (l.style === 'cap') { top(['................', '....cccccccc....', '..cckkkcccccCC..', '.cckkcccccccccC.', '.ccccccwwcccccC.', '.ccccccwwcccccC.', '.CCCCCCCCCCCCCC.', 'CCCCCCCCCCCCCCCC', '.H............H.', '.H............H.']); } else if (l.style === 'scarf') { top(['................', '....cccccccc....', '..cckkkkcccccc..', '.cckkcccccccccC.', '.cccccccccccccC.', '.cccccccccccccC.', '.cc..........CC.', '.c............C.', '.c............C.', '.c............C.', '.c............C.', '.cc..........CC.', '.ccc........CCC.', '..ccccccccCCCC..', '..cccccccCCCCC..', '...cccccCCCCC...']); } else if (l.style === 'bun') top(['.....hiihh......', '.....hhhhH......', ...short.slice(2)]);
  else if (l.style === 'bob' || l.style === 'long') top(['................', '....hhhhhhhh....', '..hhiiiihhhhhh..', '.hhiihhhhhhhhhh.', 'hhhhhhhhhhhhhhhH', 'hhhhhhhhhhHhhhhH', 'hhhhhhhhh...hhHH', 'hhhh..........HH', 'hh............HH', 'hh............HH', 'hh............HH', 'hh............HH']);
  else top(short);
  if (l.style === 'beard') { p(2, 10, 12, 1, hair); p(2, 11, 12, 2, hair); p(4, 13, 8, 1, deep); }
  // eyes, cheeks and mouth
  const eye = '#2b1c2a';
  if (mood === 'sleep') { p(4, 9, 3, 1, eye); p(9, 9, 3, 1, eye); } else if (mood === 'blink') { p(4, 9, 2, 1, eye); p(10, 9, 2, 1, eye); } else if (mood === 'happy') { p(4, 8, 2, 1, eye); p(3, 9, 1, 1, eye); p(6, 9, 1, 1, eye); p(10, 8, 2, 1, eye); p(9, 9, 1, 1, eye); p(12, 9, 1, 1, eye); } else {
    const d = mood === 'down' ? 1 : 0; for (const a of [4, 10]) { p(a, 8 + d, 2, 3 - d, eye); p(a, 8 + d, 1, 1, '#fff'); }
    if (mood === 'sad') { p(4, 7, 2, 1, deep); p(10, 7, 2, 1, deep); }
  }
  p(3, 11, 2, 1, blush); p(11, 11, 2, 1, blush);
  if (mood === 'ask') { p(7, 11, 2, 2, '#8c2f38'); } else if (mood === 'sad') p(7, 12, 2, 1, '#7a3a3a'); else if (mood !== 'sleep') { p(7, 12, 2, 1, '#a4493f'); if (mood === 'happy') { p(6, 11, 1, 1, '#a4493f'); p(9, 11, 1, 1, '#a4493f'); } }
  if (l.style === 'glasses' && mood !== 'sleep') { for (const a of [3, 9]) { p(a, 7, 4, 1, '#fff3dc'); p(a, 11, 4, 1, '#fff3dc'); p(a, 8, 1, 3, '#fff3dc'); p(a + 3, 8, 1, 3, '#fff3dc'); } p(7, 8, 2, 1, '#fff3dc'); }
}
function chest(s, x, y, l, h = 11) {
  const [shirt, shade, shine] = l.shirt; const p = (a, b, w, c, d) => s.put(x + a, y + b, w, c, d);
  p(4, -2, 6, 3, l.skin[1]); p(2, 1, 10, h - 1, shirt); p(1, 2, 12, h - 2, shirt); p(10, 2, 3, h - 2, shade); p(2, 2, 2, 3, shine);
  if (l.boss) { p(5, 1, 4, 5, '#fff3dc'); p(6, 2, 2, 5, '#e4574c'); } else p(5, 1, 4, 1, l.skin[0]);
}
const arm = (s, x, y, l, dark) => { s.put(x, y, 3, 5, l.shirt[dark ? 1 : 0]); };
const hand = (s, x, y, l) => { s.put(x, y, 3, 2, l.skin[0]); s.put(x, y + 1, 3, 1, l.skin[1]); };

const ICONS = {
  write: ['.......oo.', '......oyyo', '.....oyyyo', '....oyyyo.', '...oyyyo..', '..oyyyo...', '.owyyo....', '.owwo.....', '.ooo......', '..........'],
  run: ['oooooooooo', 'obbbbbbbbo', 'obgbbbbbbo', 'obbgbbbbbo', 'obbbgbbbbo', 'obbgbbbbbo', 'obgbwwwbbo', 'obbbbbbbbo', 'oooooooooo', '..........'],
  search: ['..oooo....', '.occcco...', 'occwccco..', 'ocwcccco..', 'occcccco..', 'occcccco..', '.occccoo..', '..oooorro.', '......orro', '.......oo.'],
  web: ['...oooo...', '.oocgcco..', '.ogggccco.', 'occggcccco', 'occcggggco', 'ocgcggggco', 'ocggcggcco', '.occcgcco.', '..oocccoo.', '....ooo...'],
  talk: ['.oooooooo.', 'owwwwwwwwo', 'owoowoowwo', 'owwwwwwwwo', 'owooooowwo', 'owwwwwwwwo', '.oowwoooo.', '..owwo....', '..owo.....', '...o......'],
  think: ['..........', '..........', '..........', '.oo.oo.oo.', '.oo.oo.oo.', '..........', '..........', '..........', '..........', '..........'],
  done: ['..........', '........oo', '.......ogo', '......oggo', 'oo...oggo.', 'ogo.oggo..', 'oggoggo...', '.ogggo....', '..ogo.....', '...o......'],
  ask: ['...rrrr...', '...rrrr...', '...rrrr...', '...rrrr...', '...rrrr...', '....rr....', '..........', '...rrrr...', '...rrrr...', '..........'],
  stop: ['.oo....oo.', 'orro..orro', '.orroorro.', '..orrrro..', '...orro...', '..orrrro..', '.orroorro.', 'orro..orro', '.oo....oo.', '..........'],
  sleep: ['bbbbb.....', '...bb.....', '..bb......', '.bb..bbbb.', 'bbbbb..bb.', '......bb..', '.....bbbb.', '..........', '..........', '..........'],
};
const ICON_KEY = { o: INK, y: '#f2b134', w: '#ffffff', b: '#34476e', g: '#5bc47a', c: '#8fd0ee', r: '#e4473f' };
export function icon(ctx, name, x, y) { const s = sheet(10, 10); s.map(0, 0, ICONS[name] || ICONS.think, ICON_KEY); s.show(ctx, x, y); }
function bubble(ctx, name, t) {
  const up = Math.floor(t / 600) % 2; const s = sheet(20, 20); s.put(2, 1, 14, 14, '#fffaf0'); s.put(1, 2, 16, 12, '#fffaf0'); s.put(3, 15, 4, 1, '#fffaf0'); s.put(3, 16, 2, 1, '#fffaf0'); s.outline(); s.show(ctx, 50, 1 + up); icon(ctx, name, 54, 4 + up);
}

function desk(ctx, night) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  r(7, 57, 60, 3, '#0003'); r(6, 38, 60, 21, INK); r(7, 39, 58, 6, '#e0a566'); r(7, 39, 58, 1, '#f3c58c'); r(7, 44, 58, 1, '#b97a42'); r(8, 46, 56, 12, '#b06f3c'); r(9, 47, 26, 10, '#c07d47'); r(37, 47, 26, 10, '#c07d47'); r(9, 56, 26, 1, '#935829'); r(37, 56, 26, 1, '#935829'); r(20, 51, 4, 1, '#f3c58c'); r(48, 51, 4, 1, '#f3c58c');
  if (night) r(7, 39, 58, 1, '#ffd98f');
}
function thing(ctx, kind, x, y) {
  const s = sheet(14, 16);
  if (kind === 0) { s.put(4, 9, 6, 5, '#d4694a'); s.put(3, 8, 8, 2, '#ea8763'); s.put(5, 2, 3, 6, '#4f9e58'); s.put(2, 4, 3, 3, '#6cc070'); s.put(8, 3, 4, 3, '#6cc070'); s.put(6, 1, 2, 2, '#8ed98a'); } else if (kind === 1) { s.put(2, 11, 10, 3, '#3f8fd2'); s.put(3, 8, 9, 3, '#e4574c'); s.put(2, 5, 9, 3, '#f2b134'); s.put(3, 12, 8, 1, '#fff3dc'); s.put(4, 9, 7, 1, '#fff3dc'); } else if (kind === 2) { s.put(6, 7, 2, 6, '#5c6894'); s.put(3, 13, 8, 1, '#3b4468'); s.put(3, 2, 8, 3, '#5bb068'); s.put(2, 5, 10, 2, '#3e8650'); s.put(4, 7, 6, 1, '#ffe9a8'); } else { s.put(3, 7, 7, 7, '#fff3dc'); s.put(10, 8, 2, 4, '#e3d2b4'); s.put(3, 7, 7, 1, '#7b4a2e'); s.put(5, 10, 3, 2, '#e4574c'); }
  s.outline(); s.show(ctx, x, y);
}
function laptop(ctx, x, y, t, busy) {
  const s = sheet(20, 13); s.put(1, 1, 18, 10, '#8e9bb8'); s.put(1, 1, 18, 1, '#c3cce0'); s.put(17, 2, 2, 9, '#6c7896'); s.put(8, 5, 4, 3, busy && Math.floor(t / 300) % 2 ? '#fff3b8' : '#e9edf6'); s.outline(); s.show(ctx, x, y);
}

// One person at their place: 74 by 62 small pixels.
export const SIZE = [74, 62];
export function person(ctx, who, t) {
  const { look, state, act, seed } = who; ctx.clearRect(0, 0, ...SIZE); t += seed % 5000;
  const step = Math.floor(t / 180) % 2; const breath = Math.floor(t / 900) % 2; const blink = t % 3700 < 140; const thingKind = seed % 4;
  const fig = sheet(40, 48); const X = 12; let y = 4 + breath; const working = state === 'working';
  const mood = state === 'stopped' ? 'sad' : state === 'waiting' ? 'ask' : state === 'done' ? 'happy' : state === 'quiet' ? 'sleep' : blink ? 'blink' : working && ['write', 'read', 'run'].includes(act) ? 'down' : 'open';
  if (state === 'done') { // free, standing next to the finished work
    ctx.fillStyle = '#0003'; ctx.fillRect(25, 53, 23, 3); y = 8 - (t % 2600 < 260 ? 2 : 0);
    fig.put(X + 4, y + 28, 4, 8, '#3a4666'); fig.put(X + 9, y + 28, 4, 8, '#2d3752'); fig.put(X + 3, y + 35, 5, 3, '#5a3a2e'); fig.put(X + 9, y + 35, 5, 3, '#4a2e25');
    chest(fig, X + 1, y + 15, look, 14); arm(fig, X - 1, y + 17, look); hand(fig, X - 1, y + 22, look); arm(fig, X + 14, y + 17, look, true); hand(fig, X + 14, y + 22, look); head(fig, X, y, look, mood); fig.outline(); fig.show(ctx, 16, 8);
    thing(ctx, thingKind, 4, 45); bubble(ctx, 'done', 0); return;
  }
  const bend = state === 'quiet' ? 7 : 0; y += bend;
  chest(fig, X + 1, y + 15, look, 13); if (!(state === 'waiting')) { arm(fig, X - 1, y + 18, look); arm(fig, X + 14, y + 18, look, true); fig.put(X - 1, y + 23, 3, 3, look.shirt[1]); fig.put(X + 14, y + 23, 3, 3, look.shirt[1]); }
  head(fig, X, y, look, mood);
  if (state === 'waiting') { const wave = Math.floor(t / 260) % 2; arm(fig, X - 1, y + 20, look); fig.put(X + 17, y + 6, 3, 14, look.shirt[0]); fig.put(X + 19, y + 6, 1, 14, look.shirt[1]); fig.put(X + 13, y + 18, 5, 3, look.shirt[1]); fig.put(X + 17 + wave, y + 1, 3, 5, look.skin[0]); fig.put(X + 16 + wave, y + 2, 1, 2, look.skin[1]); }
  if (working && act === 'think') { hand(fig, X + 10, y + 15, look); fig.put(X + 11, y + 17, 3, 5, look.shirt[1]); }
  fig.outline(); fig.show(ctx, 16, 2); desk(ctx, who.night); thing(ctx, thingKind, 9, 27);
  const front = sheet(40, 48);
  if (working && act === 'read') { const flip = t % 2400 < 300; front.put(9, 28, 11, 9, '#fffaf0'); front.put(21, 28, 11, 9, '#f1e6cf'); front.put(20, 27, 1, 11, '#c9a978'); for (const j of [30, 32, 34]) { front.put(11, j, 7, 1, '#b7a78f'); front.put(23, j, 7, 1, '#b7a78f'); } if (flip) front.put(19, 25, 3, 11, '#fff'); hand(front, 7, 35, look); hand(front, 31, 35, look); front.outline(); front.show(ctx, 16, 4); } else if (state === 'resting') { front.put(16, 30, 7, 7, '#fff3dc'); front.put(21, 31, 2, 6, '#e3d2b4'); front.put(23, 32, 2, 3, '#e3d2b4'); hand(front, 13, 33, look); hand(front, 23, 34, look); front.outline(); front.show(ctx, 16, 3); ctx.fillStyle = '#ffffffb0'; const s = Math.floor(t / 400) % 3; ctx.fillRect(34 + (s % 2), 29 - s, 1, 2); ctx.fillRect(37 - (s % 2), 28 - s, 1, 2); } else if (state !== 'quiet') {
    laptop(ctx, 26, 30, t, working); const typing = working && ['write', 'run'].includes(act); hand(front, 7, 34 + (typing && step ? -1 : 0), look); if (!(working && act === 'think') && state !== 'waiting') hand(front, 30, 34 + (typing && !step ? -1 : 0), look); front.outline(); front.show(ctx, 16, 5);
  }
  const over = state === 'waiting' ? 'ask' : state === 'stopped' ? 'stop' : state === 'quiet' ? 'sleep' : working && act !== 'read' ? (act === 'helper' ? 'talk' : act) : null; if (over) bubble(ctx, over, t);
}

// A helper that somebody called in: a small person who walks on the spot. 18 by 26 small pixels.
export const SMALL = [18, 26];
export function helper(ctx, look, t) {
  ctx.clearRect(0, 0, ...SMALL); const s = sheet(18, 26); const step = Math.floor(t / 220) % 2; const [skin, dark, blush] = look.skin; const [hair, deep, light] = look.hair; const [shirt, shade] = look.shirt; const y = step;
  s.put(4, 2 + y, 10, 10, skin); s.put(3, 4 + y, 12, 6, skin); s.put(4, 11 + y, 10, 1, dark); s.put(4, 1 + y, 10, 3, hair); s.put(3, 2 + y, 12, 3, hair); s.put(2, 4 + y, 2, 4, hair); s.put(14, 4 + y, 2, 4, deep); s.put(5, 2 + y, 4, 1, light);
  s.put(6, 7 + y, 1, 2, INK); s.put(11, 7 + y, 1, 2, INK); s.put(4, 9 + y, 2, 1, blush); s.put(12, 9 + y, 2, 1, blush); s.put(8, 10 + y, 2, 1, '#a4493f');
  s.put(5, 12 + y, 8, 7, shirt); s.put(11, 12 + y, 2, 7, shade); s.put(3, 13 + y, 2, 4, shirt); s.put(13, 13 + y, 2, 4, shade); s.put(3, 17 + y, 2, 1, skin); s.put(13, 17 + y, 2, 1, skin);
  s.put(6, 19 + y, 2, 4 - y + (step ? 0 : 1), '#3a4666'); s.put(10, 19 + y, 2, 4 - y + (step ? 1 : 0), '#2d3752'); s.outline(); s.show(ctx, 0, 0);
}

// The wall: windows with the real time of day, shelves, a clock with the real time, plants and lamps.
export function wall(ctx, w, h, now, night) {
  const r = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), a, b); }; const base = night ? '#2a3f5c' : '#3f8a94'; const line = night ? '#24374f' : '#397f89';
  r(0, 0, w, h, base); for (let x = 0; x < w; x += 12) r(x, 0, 6, h - 22, line); r(0, h - 22, w, 1, INK); r(0, h - 21, w, 15, night ? '#6d4532' : '#b87745'); r(0, h - 21, w, 2, night ? '#8a5a40' : '#dca06a'); for (let x = 8; x < w; x += 22) { r(x, h - 17, 16, 9, night ? '#5c3929' : '#a3653a'); r(x, h - 9, 16, 1, night ? '#7d5039' : '#cf915c'); } r(0, h - 6, w, 5, night ? '#4a2d22' : '#8a5230'); r(0, h - 1, w, 1, INK);
  const pane = (x) => {
    r(x - 2, 6, 44, 34, INK); r(x - 1, 7, 42, 32, '#f3dcb4'); r(x + 1, 9, 38, 28, night ? '#141c3c' : '#8fd6f0');
    if (night) { for (const [a, b] of [[5, 4], [13, 9], [24, 5], [31, 12], [19, 15], [8, 17], [34, 4]]) r(x + a, 9 + b, 1, 1, '#fff3b8'); r(x + 26, 12, 6, 6, '#fff3c8'); r(x + 25, 13, 8, 4, '#fff3c8'); r(x + 24, 12, 5, 4, '#141c3c'); } else { r(x + 5, 13, 11, 3, '#fff'); r(x + 8, 11, 6, 2, '#fff'); r(x + 24, 17, 10, 2, '#fff'); r(x + 27, 15, 5, 2, '#fff'); }
    r(x + 1, 31, 38, 6, night ? '#20374a' : '#6cc070'); r(x + 5, 28, 9, 3, night ? '#20374a' : '#6cc070'); r(x + 23, 29, 13, 2, night ? '#20374a' : '#58ab60'); r(x + 19, 9, 2, 28, '#f3dcb4'); r(x + 1, 22, 38, 2, '#f3dcb4'); r(x - 4, 39, 48, 3, INK); r(x - 3, 39, 46, 2, '#f3dcb4');
    for (const c of [x - 5, x + 37]) { r(c, 4, 9, 33, INK); r(c + 1, 5, 7, 31, '#e4574c'); r(c + 3, 5, 1, 31, '#b43c3a'); r(c + 6, 5, 1, 31, '#b43c3a'); } r(x - 8, 3, 56, 3, INK); r(x - 7, 4, 54, 1, '#f3c58c');
  };
  const shelf = (x) => { r(x, 25, 40, 4, INK); r(x + 1, 26, 38, 2, '#d1935a'); let a = x + 3; for (const [c, b, d] of [['#e4574c', 12, 4], ['#f2b134', 10, 3], ['#3f8fd2', 13, 4], ['#5bb068', 9, 3], ['#9a66c9', 12, 4]]) { r(a - 1, 24 - b, d + 2, b + 1, INK); r(a, 25 - b, d, b, c); r(a, 27 - b, d, 1, '#fff3dc'); a += d + 1; } r(x + 28, 17, 8, 8, INK); r(x + 29, 18, 6, 7, '#ea8763'); r(x + 29, 10, 2, 7, '#4f9e58'); r(x + 32, 8, 2, 9, '#6cc070'); r(x + 34, 12, 3, 3, '#4f9e58'); r(x + 26, 13, 3, 3, '#6cc070'); };
  const clock = (x) => { r(x + 2, 8, 16, 20, INK); r(x, 10, 20, 16, INK); r(x + 3, 9, 14, 18, '#fffaf0'); r(x + 1, 11, 18, 14, '#fffaf0'); for (const [a, b] of [[10, 10], [10, 25], [2, 18], [17, 18]]) r(x + a - 1, b, 1, 1, INK); const hands = [[(now.getHours() % 12) / 12 + now.getMinutes() / 720, 4, INK], [now.getMinutes() / 60, 7, '#e4473f']]; for (const [turn, len, c] of hands) for (let i = 0; i <= len; i += 1) r(x + 9 + Math.sin(turn * 6.283) * i, 18 - Math.cos(turn * 6.283) * i, 1, 1, c); };
  const lamp = (x) => { r(x + 5, 0, 1, 6, INK); r(x + 1, 6, 9, 5, INK); r(x + 2, 7, 7, 3, '#f2b134'); r(x + 3, 11, 5, 2, '#fff3b8'); if (night) { ctx.fillStyle = '#ffdc7c22'; for (let i = 0; i < 34; i += 2) ctx.fillRect(x + 3 - i / 2, 13 + i, 5 + i, 2); } };
  const row = [[pane, 66], [clock, 36], [shelf, 58], [lamp, 26]]; let x = 14; for (let i = 0; x < w; i += 1) { const [draw, size] = row[i % 4]; draw(x); x += size; }
}
// One square of wooden floor that repeats.
export function floor(ctx, night) {
  const [a, b, c, d] = night ? ['#53392f', '#4c332a', '#402a23', '#5c4136'] : ['#dba56c', '#d39a60', '#b97f49', '#e5b47e']; const r = (x, y, w, h, k) => { ctx.fillStyle = k; ctx.fillRect(x, y, w, h); };
  for (let i = 0; i < 4; i += 1) { r(0, i * 8, 64, 8, i % 2 ? a : b); r(0, i * 8 + 7, 64, 1, c); r(0, i * 8, 64, 1, d); r((i * 23 + 9) % 64, i * 8, 1, 8, c); r((i * 37 + 20) % 58, i * 8 + 3, 6, 1, c); }
}
