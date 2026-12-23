// Live screens: what each person is really doing, drawn on the monitors in the room.
import * as THREE from 'three';

const TONE = { start: '#e9b44c', write: '#7fc77a', read: '#7eb7c9', run: '#e9b44c', search: '#7eb7c9', web: '#9db4ea', tool: '#c9a7dd', lead: '#e9b44c', finished: '#7fc77a', wait: '#8d9a8f', ask: '#e98a6c' };
const line = (g, text, x, y, wide) => { let t = String(text ?? '').replace(/\t/g, '  '); while (t && g.measureText(t).width > wide) t = t.slice(0, -Math.max(1, Math.ceil(t.length * 0.06))); g.fillText(t, x, y); };

/** A small canvas that shows one person's work. big: the board on the wall, with name and face. */
export function makeScreen({ w = 192, h = 144, big = false } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const g = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas); map.anisotropy = 8; let data = null; let shown = 0; let key = ''; let drawn = '';
  function draw(tick) {
    const tone = TONE[data?.k] || TONE.wait; const pad = big ? 18 : 9; const top = big ? 74 : 26; const size = big ? 21 : 15; const lead = big ? 27 : 19;
    g.fillStyle = '#1f2a26'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.direction = 'ltr'; g.textAlign = 'left';
    if (!data) { map.needsUpdate = true; return; }
    g.fillStyle = big ? '#754d37' : tone; g.fillRect(0, 0, w, top); g.fillStyle = big ? '#f6f0df' : '#1f2a26';
    if (big) {
      const face = data.face?.image; if (face) { const s = 66 / face.height; g.save(); g.beginPath(); g.rect(8, 4, 66, 70); g.clip(); g.drawImage(face, 0, 0, face.width / 2, face.height, 41 - (face.width * s) / 4, 5, (face.width * s) / 2, 66); g.restore(); }
      g.font = "500 25px 'Readex Pro', sans-serif"; g.direction = data.dir || 'ltr'; const rtl = data.dir === 'rtl'; const x = rtl ? w - 16 : 86; g.textAlign = rtl ? 'right' : 'left'; line(g, data.name, x, 25, w - 200);
      g.font = "400 18px 'Readex Pro', sans-serif"; g.fillStyle = '#f1d9a8'; line(g, data.doing, x, 53, w - 104); g.direction = 'ltr'; g.textAlign = 'left';
      if (!rtl && data.status === 'working') { g.fillStyle = Math.floor(tick) % 2 ? '#e0523c' : '#a8402f'; g.beginPath(); g.arc(w - 70, 25, 7, 0, 7); g.fill(); g.fillStyle = '#f6f0df'; g.font = '600 18px sans-serif'; g.fillText('LIVE', w - 56, 26); }
      g.fillStyle = tone; g.fillRect(0, top, w, 5);
    } else { g.font = '600 13px ui-monospace, Menlo, Consolas, monospace'; line(g, data.title || '', pad, top / 2 + 1, w - pad * 2); }
    g.font = `${size}px ui-monospace, Menlo, Consolas, monospace`; const room = Math.floor((h - top - pad) / lead); let left = shown; const rows = [];
    for (const t of data.lines) { if (left <= 0) break; rows.push(t.slice(0, left)); left -= t.length + 4; }
    const view = rows.slice(-room); view.forEach((t, i) => { const y = top + pad + lead * (i + 0.5); g.fillStyle = /^\s*(\+|\[PASS|✓|✔)/.test(t) ? '#8fd48a' : /^\s*(-\s|✗|Error|error)/.test(t) ? '#e98a6c' : '#d6ead0'; line(g, t, pad, y, w - pad * 2); });
    if (Math.floor(tick * 2) % 2 === 0) { const i = Math.max(0, view.length - 1); g.fillStyle = tone; g.fillRect(pad + Math.min(w - pad * 3, g.measureText(view[i] || '').width + 3), top + pad + lead * i + 3, size * 0.5, lead - 6); }
    map.needsUpdate = true;
  }
  return {
    map, canvas, get id() { return data?.id; },
    show(d) { const k = d ? JSON.stringify([d.id, d.title, d.lines, big && d.doing, big && d.name]) : ''; if (k === key) return; if (!data || d?.id !== data.id || d.title !== data.title) shown = big ? 24 : 0; key = k; data = d && { ...d, lines: (d.lines || []).map(String) }; drawn = ''; },
    tick(dt, clock) { if (!data) { if (drawn !== 'off') { drawn = 'off'; draw(0); } return; } const all = data.lines.reduce((n, t) => n + t.length + 4, 0); shown = Math.min(all, shown + dt * 38); const now = `${Math.floor(shown / 2)}|${Math.floor(clock * 2)}`; if (now !== drawn) { drawn = now; draw(clock); } },
    drop() { map.dispose(); },
  };
}

/** A glowing picture on four corners: top left, top right, bottom right, bottom left. */
export function glass(map, [a, b, c, d]) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].flatMap((p) => p.toArray()), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 3, 1, 1, 3, 2]);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main() { vec3 c = texture2D(map, u).rgb; float e = min(min(u.x, 1.0 - u.x), min(u.y, 1.0 - u.y)); gl_FragColor = vec4(c * 1.08 * mix(0.55, 1.0, smoothstep(0.0, 0.05, e)), 1.0); }' }));
}
