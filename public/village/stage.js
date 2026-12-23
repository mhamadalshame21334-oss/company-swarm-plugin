// One stage with two sets: the village outdoors, where you walk around, and the rooms inside the buildings.
import { createOutside } from './outside.js';
import { createRoomView } from './view3d.js';

export function createStage(canvas) {
  const inside = createRoomView(canvas); const outside = createOutside(inside.renderer, canvas); let now = inside; const steer = { x: 0, y: 0, run: false };
  const pass = (name) => (...a) => now[name]?.(...a); const both = (name) => (...a) => { inside[name](...a); outside[name](...a); };
  let before = 0; let slow = 0; let sharp = Math.min(devicePixelRatio || 1, 2); // on a slow computer the picture gets a little softer, so walking stays smooth
  const pace = (t) => { const d = t - before; before = t; if (d > 0 && d < 400) slow = slow * 0.97 + d * 0.03; if (slow > 30 && sharp > 0.7) { sharp = Math.max(0.7, sharp * 0.8); slow = 16; stage.resize(); } };
  const stage = { steer(x, y, run) { Object.assign(steer, { x, y, run }); Object.assign(now.steer, steer); },
    /** Go into a room. Your own person comes in with you. */
    async open(...a) { await inside.open(...a); now = inside; Object.assign(outside.steer, { x: 0, y: 0 }); Object.assign(inside.steer, steer); },
    /** Go outdoors. from: the building you come out of. */
    async out(village, from) { await outside.open(village); if (now !== outside) { now = outside; Object.assign(inside.steer, { x: 0, y: 0 }); Object.assign(outside.steer, steer); outside.focus(null); if (from) outside.comeOut(from); } },
    outdoors: () => now === outside, onEnter: (f) => outside.enter(f), onLeave: (f) => inside.leave(f), signs: () => now.signs?.() || [], walkTo: (id) => now.walkTo?.(id), working: (l) => outside.working(l), light: inside.light, renderer: inside.renderer, resize() { inside.resize(); outside.resize(); inside.renderer.setPixelRatio(sharp); }, act: (...a) => inside.act(...a), debug: () => now.debug() };
  stage.frame = (t, instant) => { if (!instant) pace(t); now.frame(t, instant); };
  for (const k of ['ids', 'artOf', 'head', 'pick', 'near', 'walk', 'ring', 'focus', 'hop', 'visit', 'cheer', 'look', 'drag', 'turn', 'zoom', 'rest']) stage[k] = pass(k);
  return stage;
}
