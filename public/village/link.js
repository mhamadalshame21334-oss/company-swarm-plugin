// The line between this page and the company. With a key it talks to your own Claude Code on this computer, without one it plays the demo.
import { createDemo } from './demo.js';

const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

export async function connect(lang, onMessage) {
  const given = /key=([\w-]+)/.exec(location.hash)?.[1]; let key = given || null;
  try { if (given) { sessionStorage.setItem('village_key', given); history.replaceState(null, '', location.pathname); } else if (local) key = sessionStorage.getItem('village_key'); } catch { /* private window */ }
  if (!local || !key) return { ...createDemo(lang, onMessage), live: false };

  let lost = false; let first; const ready = new Promise((ok) => { first = ok; });
  const open = () => {
    const line = new EventSource(`/api/live?key=${encodeURIComponent(key)}`);
    line.onmessage = (e) => { const m = JSON.parse(e.data); if (lost) { lost = false; } first(m.snapshot); onMessage(m); };
    line.onerror = () => { first(null); if (!lost) { lost = true; onMessage({ type: 'lost' }); } if (line.readyState === 2) setTimeout(open, 4000); };
  };
  open(); const snapshot = await ready;
  if (!snapshot) { try { sessionStorage.removeItem('village_key'); } catch { /* private window */ } return { ...createDemo(lang, onMessage), live: false, closed: true }; }
  return {
    live: true, snapshot,
    async send(rpc, payload = {}) {
      const r = await fetch('/api/do', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-village-key': key }, body: JSON.stringify({ rpc, ...payload }) }).catch(() => null);
      if (!r?.ok) onMessage({ type: 'failed', error: r ? (await r.json().catch(() => ({}))).error : '' }); return !!r?.ok;
    },
  };
}
