// The village web page and its small local API. Only this computer can reach it, and only with the secret key.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HookDesk } from './hooks.mjs';
import { VillageStore } from './store.mjs';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');
const TYPES = { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', wasm: 'application/wasm', pdf: 'application/pdf', glb: 'model/gltf-binary', txt: 'text/plain', md: 'text/plain' };

function body(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 8e6) { reject(new Error('Too big')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch (e) { reject(e); } }); req.on('error', reject);
  });
}
const local = (req) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');

/** Sends a file from `root`, and nothing outside it or hidden in it. */
function sendFile(root, url, res, headers = {}) {
  const no = (code) => { res.writeHead(code, { 'Content-Type': 'text/plain' }); res.end(code === 404 ? 'Not found' : 'Not allowed'); };
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { return no(400); }
  if (rel.split(/[\\/]/).some((x) => x.startsWith('.')) || rel.includes('\0')) return no(403);
  let file; try { file = fs.realpathSync(path.join(root, rel)); if (fs.statSync(file).isDirectory()) { if (!rel.endsWith('/')) { res.writeHead(302, { Location: `${encodeURI(rel)}/` }); return res.end(); } file = fs.realpathSync(path.join(file, 'index.html')); } } catch { return no(404); }
  if (!file.startsWith(fs.realpathSync(root) + path.sep)) return no(403);
  const type = TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': /^text|json/.test(type) ? `${type}; charset=utf-8` : type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-site', ...headers });
  return fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

async function listen(server, first) {
  for (let port = first; port < first + 20; port += 1) {
    const ok = await new Promise((r) => { server.once('error', () => r(false)); server.listen(port, '127.0.0.1', () => r(true)); }); server.removeAllListeners('error');
    if (ok) return server.address().port; if (!first) break;
  }
  throw new Error('No free port for the village');
}

export async function openVillage({ root, shared, port = Number(process.env.COMPANY_PORT) || 4747 } = {}) {
  const store = new VillageStore(root, shared); const desk = new HookDesk(store); const key = randomBytes(18).toString('base64url'); const lines = new Set();
  let resultUrl = '';
  const snapshot = () => ({ ...store.snapshot(), resultUrl });
  let soon = null;
  store.on('event', (event) => {
    const quiet = /^(usage|agent:update|inbox|connection)/.test(event.type);
    if (!quiet) for (const l of lines) l.write(`data: ${JSON.stringify({ type: 'event', event: { type: event.type, payload: event.payload }, snapshot: snapshot() })}\n\n`);
    else soon ||= setTimeout(() => { soon = null; for (const l of lines) l.write(`data: ${JSON.stringify({ type: 'snapshot', snapshot: snapshot() })}\n\n`); }, 200);
  });

  const DO = {
    lighting: (m) => { if (['day', 'golden', 'night'].includes(m.lighting)) { store.state.lighting = m.lighting; store.changed('lighting:change', { lighting: m.lighting }); } },
    apply_staffing: (m) => { store.start(m.payload, m.extra); desk.newProject(); },
    ask_plan: (m) => store.askPlan(m), drop_plan: () => store.dropPlan(), undo: (m) => store.undo(m.id), redo: () => store.redo(),
    chat: (m) => store.tell(m.agentId, String(m.message || '')),
    quick: (m) => { store.chat(m.agentId, 'user', m.message); store.chat(m.agentId, 'agent', m.answer); },
    hire_agent: (m) => store.hire(m.payload), fire_agent: (m) => store.letGo(m.agentId), bulk_fire_agents: (m) => (m.agentIds || []).forEach((x) => store.letGo(x)),
    move_agent: (m) => store.move(m.agentId, m.companyId), create_company: (m) => store.openHouse(m.payload), delete_company: (m) => store.closeHouse(m.companyId),
    agent_action: (m) => {
      const a = store.person(m.agentId);
      if (m.action === 'lounge') store.pause(a.id, true); if (m.action === 'desk') store.pause(a.id, false);
      if (m.action === 'war_room') { store.touch(a.id, { status: 'war_room' }); store.write(null, `The user asks for a short team meeting about the work of ${a.name} (id ${a.id}). Look at the plan with that work in mind, update the steps with village_plan if something should change, and tell the user the outcome with village_say.`); }
      if (m.action === 'handoff') { const b = store.person(m.to); store.changed('agent:handoff', { from: a.id, to: b.id, text: '' }); store.write(null, `The user wants ${a.name} (id ${a.id}) and ${b.name} (id ${b.id}) to work this out together. Give each of them what the other one knows.`); }
    },
    answer: (m) => store.answer(m.id, m.answer), rules: (m) => store.setRules(m), memory: (m) => store.setMemory(m.notes || []), teams: (m) => store.setTeams(m.teams || []),
    step: (m) => { const s = store.state.plan.stories.find((x) => x.id === m.id); if (s && m.title) { s.title = String(m.title).slice(0, 160); store.changed('plan:update'); } },
    clear_unread: () => {},
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'); const json = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    if (!local(req)) return json(403, { error: 'Only this computer can open the village' });
    if (url.pathname.startsWith('/api/')) {
      if ((req.headers['x-village-key'] || url.searchParams.get('key')) !== key) return json(401, { error: 'Open the village from Claude Code with /company' });
      try {
        if (req.method === 'GET' && url.pathname === '/api/live') {
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(`data: ${JSON.stringify({ type: 'snapshot', snapshot: snapshot() })}\n\n`);
          lines.add(res); const beat = setInterval(() => res.write(': \n\n'), 20000); req.on('close', () => { clearInterval(beat); lines.delete(res); }); return undefined;
        }
        if (req.method !== 'POST') return json(405, {});
        const m = await body(req);
        if (url.pathname === '/api/do') { if (!Object.hasOwn(DO, m.rpc)) return json(400, { error: `Unknown: ${m.rpc}` }); await DO[m.rpc](m); return json(200, { ok: true }); }
        if (url.pathname === '/api/hook') { const stop = new AbortController(); res.on('close', () => { if (!res.writableEnded) stop.abort(); }); const out = await desk.handle(m, stop.signal); return res.destroyed ? undefined : json(200, out); }
        if (url.pathname === '/api/plan-usage') {
          const l = m.rate_limits; if (l) { store.planUse({ five: l.five_hour?.used_percentage ?? null, fiveReset: l.five_hour?.resets_at ?? 0, week: l.seven_day?.used_percentage ?? null, weekReset: l.seven_day?.resets_at ?? 0, ts: Date.now() }); } return json(200, { ok: true });
        }
        return json(404, {});
      } catch (e) { return json(400, { error: e.message }); }
    }
    if (url.pathname === '/' || url.pathname === '/index.html') { res.writeHead(302, { Location: '/village/' }); return res.end(); }
    return sendFile(PUBLIC, url, res);
  });
  // The team's own pages get another address, so their code can never use the village's key
  const show = http.createServer((req, res) => { if (!local(req) || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(403); return res.end(); } return sendFile(root, new URL(req.url, 'http://localhost'), res, { 'Content-Security-Policy': 'frame-ancestors http://localhost:* http://127.0.0.1:*' }); });

  const at = await listen(server, port); resultUrl = `http://localhost:${await listen(show, 0)}/`;
  fs.mkdirSync(store.dir, { recursive: true }); store.save();
  const door = path.join(store.dir, 'village.json'); fs.writeFileSync(door, JSON.stringify({ port: at, key, pid: process.pid }), { mode: 0o600 });
  return {
    store, desk, key, port: at, url: `http://localhost:${at}/village/#key=${key}`,
    close() { store.close(); try { if (JSON.parse(fs.readFileSync(door)).pid === process.pid) fs.unlinkSync(door); } catch { /* already gone */ } for (const l of lines) l.end(); for (const x of [server, show]) { x.close(); x.closeAllConnections?.(); } },
  };
}
