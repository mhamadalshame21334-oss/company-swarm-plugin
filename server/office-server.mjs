import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recommendStaffing } from '../public/js/staffing-advisor.js';
import { handleAgentChat } from './chat-responder.mjs';
import { DemoChoreographer } from './demo-choreographer.mjs';
import { MCP_TOOLS, handleMcpJsonRpc } from './mcp-tools.mjs';
import { CompanyStateStore } from './state-store.mjs';
import { TranscriptWatcher, inferAgentFromFile } from './transcript-watcher.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const ASSETS_LOGO = path.resolve(__dirname, '..', 'assets', 'logo.png');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
};

function encodeWsText(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodeWsPong(data = Buffer.alloc(0)) {
  return Buffer.concat([Buffer.from([0x8a, data.length & 0x7f]), data.subarray(0, 125)]);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) { reject(new Error('Payload too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id',
    'Access-Control-Expose-Headers': 'Mcp-Session-Id',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function isMcpAuthorized(req, reqUrl, mcpToken) {
  if (!mcpToken) return true;
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ') && authHeader.slice(7).trim() === mcpToken) return true;
  if (reqUrl.searchParams.get('token') === mcpToken) return true;
  return false;
}

export async function startOfficeServer({
  port = Number(process.env.PORT || process.env.COMPANY_OFFICE_PORT) || 4747,
  host = process.env.PORT ? '0.0.0.0' : (process.env.COMPANY_OFFICE_HOST || '127.0.0.1'),
  dataDir,
  mcpToken = process.env.COMPANY_MCP_TOKEN || '',
} = {}) {
  const store = new CompanyStateStore(dataDir);
  const watcher = new TranscriptWatcher(store, 1000);
  const demo = new DemoChoreographer(store);
  const wsClients = new Set();
  const sseSessions = new Map();

  function broadcast(obj) {
    if (!wsClients.size) return;
    const frame = encodeWsText(JSON.stringify(obj));
    for (const sock of wsClients) {
      if (sock.destroyed || !sock.writable) { wsClients.delete(sock); continue; }
      try { sock.write(frame); } catch { wsClients.delete(sock); }
    }
  }

  store.on('event', (ev) => {
    broadcast({ type: 'event', event: ev, stats: store.getSnapshot().stats });
  });

  watcher.start();

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id',
        'Access-Control-Expose-Headers': 'Mcp-Session-Id',
      });
      res.end();
      return;
    }

    try {
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          mode: store.state.mode,
          clients: wsClients.size,
          version: '2.0.0',
          mcpEndpoint: '/mcp',
          sseEndpoint: '/sse',
          mcpTools: MCP_TOOLS.length,
          authRequired: Boolean(mcpToken),
        });
      }

      // Remote Cloud MCP — Streamable HTTP (/mcp)
      if (pathname === '/mcp') {
        if (!isMcpAuthorized(req, reqUrl, mcpToken)) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized: Bearer token required (COMPANY_MCP_TOKEN)' });
        }
        const publicUrl = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host || `localhost:${port}`}`;
        if (req.method === 'GET') {
          return sendJson(res, 200, {
            ok: true,
            name: 'company-office',
            version: '2.0.0',
            transport: 'streamable-http',
            sseEndpoint: '/sse',
            tools: MCP_TOOLS.length,
            authRequired: Boolean(mcpToken),
          });
        }
        if (req.method === 'DELETE') {
          res.writeHead(204, { 'Access-Control-Allow-Origin': '*' });
          res.end();
          return;
        }
        if (req.method === 'POST') {
          const body = await readJsonBody(req);
          const sessionId = String(req.headers['mcp-session-id'] || randomUUID());
          const ctx = { store, demo, publicUrl };
          if (Array.isArray(body)) {
            const results = [];
            for (const item of body) {
              const out = await handleMcpJsonRpc(item, ctx);
              if (out) results.push(out);
            }
            if (!results.length) { res.writeHead(202, { 'Access-Control-Allow-Origin': '*', 'Mcp-Session-Id': sessionId }); res.end(); return; }
            return sendJson(res, 200, results, { 'Mcp-Session-Id': sessionId });
          }
          const out = await handleMcpJsonRpc(body, ctx);
          if (!out) { res.writeHead(202, { 'Access-Control-Allow-Origin': '*', 'Mcp-Session-Id': sessionId }); res.end(); return; }
          return sendJson(res, 200, out, { 'Mcp-Session-Id': sessionId });
        }
      }

      // Remote Cloud MCP — Legacy SSE transport (/sse + /messages)
      if (pathname === '/sse' && req.method === 'GET') {
        if (!isMcpAuthorized(req, reqUrl, mcpToken)) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized: Bearer token required (COMPANY_MCP_TOKEN)' });
        }
        const sessionId = randomUUID();
        const tokenParam = mcpToken && reqUrl.searchParams.get('token') ? `&token=${encodeURIComponent(reqUrl.searchParams.get('token'))}` : '';
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'Access-Control-Allow-Origin': '*',
        });
        res.write(`event: endpoint\ndata: /messages?sessionId=${sessionId}${tokenParam}\n\n`);
        const keepAlive = setInterval(() => {
          if (!res.writableEnded) res.write(': ping\n\n');
        }, 20000);
        keepAlive.unref?.();
        sseSessions.set(sessionId, { res, keepAlive });
        req.on('close', () => {
          clearInterval(keepAlive);
          sseSessions.delete(sessionId);
        });
        return;
      }
      if (pathname === '/messages' && req.method === 'POST') {
        if (!isMcpAuthorized(req, reqUrl, mcpToken)) {
          return sendJson(res, 401, { ok: false, error: 'Unauthorized: Bearer token required' });
        }
        const sessionId = reqUrl.searchParams.get('sessionId') || '';
        const session = sseSessions.get(sessionId);
        const body = await readJsonBody(req);
        const publicUrl = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host || `localhost:${port}`}`;
        const out = await handleMcpJsonRpc(body, { store, demo, publicUrl });
        if (session && !session.res.writableEnded && out) {
          session.res.write(`event: message\ndata: ${JSON.stringify(out)}\n\n`);
        }
        return sendJson(res, 202, out || { ok: true });
      }

      if (pathname === '/api/state' && req.method === 'GET') {
        return sendJson(res, 200, store.getSnapshot());
      }
      if (pathname === '/api/usage' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, ...store.getUsageReport() });
      }
      if (pathname === '/api/lighting' && req.method === 'POST') {
        const body = await readJsonBody(req);
        store.setLighting(body.lighting);
        return sendJson(res, 200, { ok: true, lighting: store.state.lighting });
      }
      if (pathname === '/api/plan' && req.method === 'POST') {
        const body = await readJsonBody(req);
        demo.stop();
        return sendJson(res, 200, { ok: true, ...store.syncPlan({ ...body, live: body.live !== false }) });
      }
      if (pathname === '/api/board' && req.method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { ok: true, message: store.postBoardMessage({ ...body, live: body.live !== false }) });
      }
      if (pathname === '/api/hook' && req.method === 'POST') {
        ingestHookPayload(await readJsonBody(req), store, watcher, demo);
        return sendJson(res, 200, { ok: true });
      }

      // Smart Grill-Me Staffing Advisor APIs
      if (pathname === '/api/staffing/recommend' && req.method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { ok: true, recommendation: recommendStaffing(body) });
      }
      if (pathname === '/api/staffing/apply' && req.method === 'POST') {
        const body = await readJsonBody(req);
        demo.stop();
        return sendJson(res, 200, { ok: true, ...store.applyStaffingPlan(body) });
      }

      // Multi-building companies API
      if (pathname === '/api/companies' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = store.createCompany(body);
        return sendJson(res, 200, { ok: true, ...result });
      }
      const delMatch = pathname.match(/^\/api\/companies\/([^/]+)$/);
      if (delMatch && req.method === 'DELETE') {
        const result = store.deleteCompany(decodeURIComponent(delMatch[1]));
        return sendJson(res, 200, { ok: true, ...result });
      }

      // Hire & bulk-fire agent APIs
      if (pathname === '/api/agents/hire' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const agent = store.hireAgent(body);
        return sendJson(res, 200, { ok: true, agent });
      }
      if (pathname === '/api/agents/bulk-fire' && req.method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { ok: true, ...store.bulkFireAgents(body.agentIds, body.reason) });
      }

      if (pathname === '/api/demo/simulate' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.action === 'stop') return sendJson(res, 200, { ok: true, ...demo.stop() });
        if (body.action === 'step') return sendJson(res, 200, { ok: true, ...demo.stepOnce() });
        if (body.action === 'reset') {
          demo.stop();
          store.state = store.createDefaultState();
          store.emitEvent('state:reset', { snapshot: store.getSnapshot() });
          store.scheduleSave();
          return sendJson(res, 200, { ok: true, reset: true });
        }
        return sendJson(res, 200, { ok: true, ...demo.start(body.intervalMs || 6500) });
      }

      // Agent-scoped routes
      const m = pathname.match(/^\/api\/agents\/([^/]+)\/(update|action|chat|clear-unread|fire|move|directives\/poll|directives\/reply)$/);
      if (m && req.method === 'POST') {
        const agentId = decodeURIComponent(m[1]);
        const op = m[2];
        const body = await readJsonBody(req);

        if (op === 'fire') {
          return sendJson(res, 200, { ok: true, ...store.fireAgent(agentId, body) });
        }
        if (op === 'move') {
          return sendJson(res, 200, { ok: true, agent: store.moveAgent(agentId, body.companyId) });
        }
        if (op === 'update') {
          if (body.live !== false) demo.stop();
          return sendJson(res, 200, { ok: true, agent: store.updateAgent(agentId, body, { live: body.live !== false }) });
        }
        if (op === 'clear-unread') {
          store.clearUnread(agentId);
          return sendJson(res, 200, { ok: true });
        }
        if (op === 'action') {
          return sendJson(res, 200, executeAgentAction(store, agentId, body));
        }
        if (op === 'chat') {
          return sendJson(res, 200, { ok: true, ...(await handleAgentChat(store, agentId, body)) });
        }
        if (op === 'directives/poll') {
          return sendJson(res, 200, { ok: true, directives: store.pollDirectives(agentId) });
        }
        if (op === 'directives/reply') {
          return sendJson(res, 200, { ok: true, ...store.replyDirective(agentId, body.directiveId, body.reply) });
        }
      }

      if (pathname === '/api/directives/poll' && req.method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, { ok: true, directives: store.pollDirectives(body.agentId || '*') });
      }

      // Safe downloadable .zip bundles (/downloads/<file>)
      if (pathname.startsWith('/downloads/') && (req.method === 'GET' || req.method === 'HEAD')) {
        const fileName = path.basename(pathname.slice('/downloads/'.length));
        if (!fileName.endsWith('.zip') || fileName.includes('..')) {
          res.writeHead(400); res.end('Invalid download filename'); return;
        }
        const candidates = [path.join(PUBLIC_DIR, 'downloads', fileName), path.join(DIST_DIR, fileName)];
        const hit = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
        if (!hit) { res.writeHead(404); res.end('Download not found'); return; }
        res.writeHead(200, {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'Content-Length': String(fs.statSync(hit).size),
          'Access-Control-Allow-Origin': '*',
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(hit).pipe(res);
        return;
      }

      if (pathname === '/assets/logo.png' && fs.existsSync(ASSETS_LOGO)) {
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' });
        fs.createReadStream(ASSETS_LOGO).pipe(res);
        return;
      }

      const rel = pathname === '/' ? '/campus.html' : pathname;
      const target = path.resolve(PUBLIC_DIR, `.${rel}`);
      if (!target.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) { res.writeHead(404); res.end('Not Found'); return; }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.glb' ? 'public, max-age=300' : 'no-cache',
      });
      fs.createReadStream(target).pipe(res);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err?.message || String(err) });
    }
  });

  server.on('upgrade', (req, socket) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (reqUrl.pathname !== '/ws') { socket.destroy(); return; }
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return; }
    const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    socket.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${accept}`, '\r\n'].join('\r\n'));
    wsClients.add(socket);
    socket.write(encodeWsText(JSON.stringify({ type: 'snapshot', snapshot: store.getSnapshot() })));

    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const opcode = buffer[0] & 0x0f;
        const masked = (buffer[1] & 0x80) !== 0;
        let len = buffer[1] & 0x7f;
        let offset = 2;
        if (len === 126) { if (buffer.length < 4) return; len = buffer.readUInt16BE(2); offset = 4; }
        else if (len === 127) { if (buffer.length < 10) return; len = Number(buffer.readBigUInt64BE(2)); offset = 10; }
        const maskLen = masked ? 4 : 0;
        if (buffer.length < offset + maskLen + len) return;
        let payload = buffer.subarray(offset + maskLen, offset + maskLen + len);
        if (masked) {
          const mask = buffer.subarray(offset, offset + 4);
          payload = Buffer.from(payload);
          for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
        }
        buffer = buffer.subarray(offset + maskLen + len);
        if (opcode === 0x8) { wsClients.delete(socket); socket.end(); return; }
        if (opcode === 0x9) socket.write(encodeWsPong(payload));
        if (opcode === 0x1) handleWsRpc(payload.toString('utf8'), socket, { store, demo });
      }
    });
    socket.on('close', () => wsClients.delete(socket));
    socket.on('error', () => wsClients.delete(socket));
  });

  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const displayHost = host === '0.0.0.0' || host === '127.0.0.1' ? 'localhost' : host;
  return {
    server, store, watcher, demo, port: actualPort, url: `http://${displayHost}:${actualPort}`,
    async close() {
      demo.stop();
      watcher.stop();
      store.saveNow();
      for (const s of wsClients) s.destroy();
      wsClients.clear();
      for (const sess of sseSessions.values()) {
        clearInterval(sess.keepAlive);
        try { sess.res.end(); } catch {}
      }
      sseSessions.clear();
      await new Promise((r) => server.close(r));
    },
  };
}

function executeAgentAction(store, agentId, body) {
  if (body.action === 'war_room') {
    return { ok: true, agent: store.updateAgent(agentId, { status: 'war_room', targetZone: 'war_room', currentActivity: body.note || 'Stepped into the War Room to review the plan' }) };
  }
  if (body.action === 'lounge') {
    return { ok: true, agent: store.updateAgent(agentId, { status: 'waiting', targetZone: 'lounge', currentActivity: body.note || 'Taking a tea break (0-token standby)' }) };
  }
  if (body.action === 'desk') {
    return { ok: true, agent: store.updateAgent(agentId, { status: 'working', targetZone: 'desk', currentActivity: body.note || 'Back at desk resuming work' }) };
  }
  if (body.action === 'handoff' && body.to) {
    return { ok: true, message: store.postBoardMessage({ from: agentId, to: body.to, text: body.note || `@${body.to} Walking over across the campus for a check-in!`, triggerHandoff: true }) };
  }
  return { ok: false, error: `Unknown action: ${body.action}` };
}

function ingestHookPayload(payload, store, watcher, demo) {
  if (!payload || typeof payload !== 'object') return;
  const eventName = payload.hookEventName || payload.event || '';
  const cwd = payload.cwd || (Array.isArray(payload.workspacePaths) ? payload.workspacePaths[0] : null);
  if (cwd) store.state.project.workspacePath = cwd;
  if (payload.transcriptPath) watcher.register(payload.transcriptPath, payload.agentId || 'architect');
  const toolName = payload.toolName || payload.tool || '';
  const toolInput = payload.toolInput || payload.toolArgs || payload.args || {};

  if (eventName === 'SessionStart') {
    demo.stop();
    store.setMode('live');
    if (cwd) store.syncPlan({ name: path.basename(cwd), workspacePath: cwd, live: true });
    return;
  }
  if (toolName === 'swarm') {
    demo.stop();
    watcher.ingestRecord({ tool: 'swarm', args: toolInput }, 'pm');
    return;
  }
  if (toolName === 'replace_file_content' || toolName === 'write_to_file') {
    demo.stop();
    watcher.ingestRecord({ tool: toolName, args: toolInput }, inferAgentFromFile(toolInput.TargetFile, 'frontend-dev'));
    return;
  }
  if (toolName === 'run_command') {
    demo.stop();
    watcher.ingestRecord({ tool: 'run_command', args: toolInput, output: payload.toolResponse || payload.output || '' }, 'worker');
    return;
  }
  if (eventName === 'PreInvocation' && payload.lastUserInput) {
    const input = String(payload.lastUserInput);
    if (input.includes('/company') || input.includes('/plan')) {
      demo.stop();
      store.setMode('live');
      store.syncPlan({ phase: input.includes('/company') ? 'Wave 1: War Room Planning (/company)' : 'Planning Mode (/plan)', live: true });
      store.updateAgent('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: input.slice(0, 120) }, { live: true });
    }
  }
}

async function handleWsRpc(rawText, socket, { store, demo }) {
  let msg;
  try { msg = JSON.parse(rawText); } catch { return; }
  if (!msg || typeof msg !== 'object' || !msg.rpc) return;
  const reply = (payload) => {
    if (!socket.destroyed && socket.writable) {
      socket.write(encodeWsText(JSON.stringify({ type: 'rpc:result', reqId: msg.reqId, ...payload })));
    }
  };
  try {
    switch (msg.rpc) {
      case 'chat':
        return reply({ ok: true, result: await handleAgentChat(store, msg.agentId, { message: msg.message, forceDirective: Boolean(msg.forceDirective) }) });
      case 'demo':
        if (msg.action === 'stop') return reply({ ok: true, result: demo.stop() });
        if (msg.action === 'step') return reply({ ok: true, result: demo.stepOnce() });
        if (msg.action === 'reset') {
          demo.stop();
          store.state = store.createDefaultState();
          store.emitEvent('state:reset', { snapshot: store.getSnapshot() });
          store.scheduleSave();
          return reply({ ok: true, result: { reset: true } });
        }
        return reply({ ok: true, result: demo.start(msg.intervalMs || 6500) });
      case 'lighting':
        store.setLighting(msg.lighting);
        return reply({ ok: true, result: { lighting: store.state.lighting } });
      case 'clear_unread':
        store.clearUnread(msg.agentId);
        return reply({ ok: true });
      case 'agent_action':
        return reply(executeAgentAction(store, msg.agentId, msg));
      case 'hire_agent':
        return reply({ ok: true, result: { agent: store.hireAgent(msg.payload || msg) } });
      case 'move_agent':
        return reply({ ok: true, result: { agent: store.moveAgent(msg.agentId, msg.companyId) } });
      case 'fire_agent':
        return reply({ ok: true, result: store.fireAgent(msg.agentId, { reason: msg.reason }) });
      case 'bulk_fire_agents':
        return reply({ ok: true, result: store.bulkFireAgents(msg.agentIds, msg.reason) });
      case 'create_company':
        return reply({ ok: true, result: store.createCompany(msg.payload || msg) });
      case 'delete_company':
        return reply({ ok: true, result: store.deleteCompany(msg.companyId) });
      case 'recommend_staffing':
        return reply({ ok: true, result: recommendStaffing(msg.payload || msg.answers || {}) });
      case 'apply_staffing':
        demo.stop();
        return reply({ ok: true, result: store.applyStaffingPlan(msg.payload || msg.plan || {}) });
      case 'get_usage':
        return reply({ ok: true, result: store.getUsageReport() });
      default:
        return reply({ ok: false, error: `Unknown RPC: ${msg.rpc}` });
    }
  } catch (err) {
    reply({ ok: false, error: err?.message || String(err) });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startOfficeServer()
    .then(({ url }) => console.log(`[company-office] Studio Ghibli Campus listening at ${url}`))
    .catch((err) => { console.error('[company-office] Failed to start:', err); process.exit(1); });
}
