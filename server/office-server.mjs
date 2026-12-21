import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAgentChat } from './chat-responder.mjs';
import { DemoChoreographer } from './demo-choreographer.mjs';
import { CompanyStateStore } from './state-store.mjs';
import { TranscriptWatcher, inferAgentFromFile } from './transcript-watcher.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const ASSETS_LOGO = path.resolve(__dirname, '..', 'assets', 'logo.png');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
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
  const header = Buffer.from([0x8a, data.length & 0x7f]);
  return Buffer.concat([header, data.subarray(0, 125)]);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

export async function startOfficeServer({ port = Number(process.env.COMPANY_OFFICE_PORT) || 4747, host = '127.0.0.1', dataDir } = {}) {
  const store = new CompanyStateStore(dataDir);
  const watcher = new TranscriptWatcher(store, 1000);
  const demo = new DemoChoreographer(store);
  const wsClients = new Set();

  function broadcast(messageObj) {
    if (!wsClients.size) return;
    const frame = encodeWsText(JSON.stringify(messageObj));
    for (const sock of wsClients) {
      if (sock.destroyed || !sock.writable) {
        wsClients.delete(sock);
        continue;
      }
      try {
        sock.write(frame);
      } catch {
        wsClients.delete(sock);
      }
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
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    try {
      // --- API routes ---
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, mode: store.state.mode, clients: wsClients.size, version: '1.0.0' });
      }

      if (pathname === '/api/state' && req.method === 'GET') {
        return sendJson(res, 200, store.getSnapshot());
      }

      if (pathname === '/api/lighting' && req.method === 'POST') {
        const body = await readJsonBody(req);
        store.setLighting(body.lighting);
        return sendJson(res, 200, { ok: true, lighting: store.state.lighting });
      }

      if (pathname === '/api/plan' && req.method === 'POST') {
        const body = await readJsonBody(req);
        demo.stop();
        const result = store.syncPlan({ ...body, live: body.live !== false });
        return sendJson(res, 200, { ok: true, ...result });
      }

      if (pathname === '/api/board' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const msg = store.postBoardMessage({ ...body, live: body.live !== false });
        return sendJson(res, 200, { ok: true, message: msg });
      }

      if (pathname === '/api/hook' && req.method === 'POST') {
        const payload = await readJsonBody(req);
        ingestHookPayload(payload, store, watcher, demo);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/demo/simulate' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.action === 'stop') {
          return sendJson(res, 200, { ok: true, ...demo.stop() });
        }
        if (body.action === 'step') {
          return sendJson(res, 200, { ok: true, ...demo.stepOnce() });
        }
        if (body.action === 'reset') {
          demo.stop();
          store.state = store.createDefaultState();
          store.emitEvent('state:reset', { snapshot: store.getSnapshot() });
          store.scheduleSave();
          return sendJson(res, 200, { ok: true, reset: true });
        }
        return sendJson(res, 200, { ok: true, ...demo.start(body.intervalMs || 7200) });
      }

      // Agent-scoped routes
      const m = pathname.match(/^\/api\/agents\/([^/]+)\/(update|action|chat|clear-unread|directives\/poll|directives\/reply)$/);
      if (m && req.method === 'POST') {
        const agentId = decodeURIComponent(m[1]);
        const op = m[2];
        const body = await readJsonBody(req);

        if (op === 'update') {
          if (body.live !== false) demo.stop();
          const agent = store.updateAgent(agentId, body, { live: body.live !== false });
          return sendJson(res, 200, { ok: true, agent });
        }

        if (op === 'clear-unread') {
          store.clearUnread(agentId);
          return sendJson(res, 200, { ok: true });
        }

        if (op === 'action') {
          if (body.action === 'war_room') {
            const agent = store.updateAgent(agentId, {
              status: 'war_room',
              targetZone: 'war_room',
              currentActivity: body.note || 'Stepped into the War Room to review the plan',
            });
            return sendJson(res, 200, { ok: true, agent });
          }
          if (body.action === 'lounge') {
            const agent = store.updateAgent(agentId, {
              status: 'waiting',
              targetZone: 'lounge',
              currentActivity: body.note || 'Taking an espresso break (zero token standby)',
            });
            return sendJson(res, 200, { ok: true, agent });
          }
          if (body.action === 'desk') {
            const agent = store.updateAgent(agentId, {
              status: 'working',
              targetZone: 'desk',
              currentActivity: body.note || 'Back at desk resuming work',
            });
            return sendJson(res, 200, { ok: true, agent });
          }
          if (body.action === 'handoff' && body.to) {
            const msg = store.postBoardMessage({
              from: agentId,
              to: body.to,
              text: body.note || `@${body.to} Walking over for a quick handoff check-in!`,
              triggerHandoff: true,
            });
            return sendJson(res, 200, { ok: true, message: msg });
          }
          return sendJson(res, 400, { ok: false, error: `Unknown action: ${body.action}` });
        }

        if (op === 'chat') {
          const result = await handleAgentChat(store, agentId, body);
          return sendJson(res, 200, { ok: true, ...result });
        }

        if (op === 'directives/poll') {
          const directives = store.pollDirectives(agentId);
          return sendJson(res, 200, { ok: true, directives });
        }

        if (op === 'directives/reply') {
          const result = store.replyDirective(agentId, body.directiveId, body.reply);
          return sendJson(res, 200, { ok: true, ...result });
        }
      }

      if (pathname === '/api/directives/poll' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const directives = store.pollDirectives(body.agentId || '*');
        return sendJson(res, 200, { ok: true, directives });
      }

      // Serve plugin logo
      if (pathname === '/assets/logo.png') {
        if (fs.existsSync(ASSETS_LOGO)) {
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-cache' });
          fs.createReadStream(ASSETS_LOGO).pipe(res);
          return;
        }
      }

      // --- Static files ---
      let rel = pathname === '/' ? '/index.html' : pathname;
      const target = path.resolve(PUBLIC_DIR, `.${rel}`);
      if (!target.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.glb' ? 'public, max-age=300' : 'no-cache',
      });
      fs.createReadStream(target).pipe(res);
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err?.message || String(err) });
    }
  });

  // RFC-6455 WebSocket upgrade handler (zero external deps)
  server.on('upgrade', (req, socket) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (reqUrl.pathname !== '/ws') {
      socket.destroy();
      return;
    }
    const key = req.headers['sec-websocket-key'];
    if (!key) {
      socket.destroy();
      return;
    }
    const accept = createHash('sha1')
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '\r\n',
      ].join('\r\n'),
    );
    wsClients.add(socket);

    // Send initial snapshot immediately
    socket.write(encodeWsText(JSON.stringify({ type: 'snapshot', snapshot: store.getSnapshot() })));

    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 2) {
        const opcode = buffer[0] & 0x0f;
        const masked = (buffer[1] & 0x80) !== 0;
        let len = buffer[1] & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buffer.length < 4) return;
          len = buffer.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buffer.length < 10) return;
          len = Number(buffer.readBigUInt64BE(2));
          offset = 10;
        }
        const maskLen = masked ? 4 : 0;
        if (buffer.length < offset + maskLen + len) return;
        let payload = buffer.subarray(offset + maskLen, offset + maskLen + len);
        if (masked) {
          const mask = buffer.subarray(offset, offset + 4);
          payload = Buffer.from(payload);
          for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
        }
        buffer = buffer.subarray(offset + maskLen + len);
        if (opcode === 0x8) {
          wsClients.delete(socket);
          socket.end();
          return;
        }
        if (opcode === 0x9) {
          socket.write(encodeWsPong(payload));
        }
        if (opcode === 0x1) {
          handleWsRpc(payload.toString('utf8'), socket, { store, demo });
        }
      }
    });

    socket.on('close', () => wsClients.delete(socket));
    socket.on('error', () => wsClients.delete(socket));
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host === '127.0.0.1' ? 'localhost' : host}:${actualPort}`;

  return {
    server,
    store,
    watcher,
    demo,
    port: actualPort,
    url,
    async close() {
      demo.stop();
      watcher.stop();
      store.saveNow();
      for (const s of wsClients) s.destroy();
      wsClients.clear();
      await new Promise((r) => server.close(r));
    },
  };
}

function ingestHookPayload(payload, store, watcher, demo) {
  if (!payload || typeof payload !== 'object') return;
  const eventName = payload.hookEventName || payload.event || '';
  const cwd = payload.cwd || (Array.isArray(payload.workspacePaths) ? payload.workspacePaths[0] : null);
  if (cwd) {
    store.state.project.workspacePath = cwd;
  }
  if (payload.transcriptPath) {
    watcher.register(payload.transcriptPath, payload.agentId || 'architect');
  }

  const toolName = payload.toolName || payload.tool || '';
  const toolInput = payload.toolInput || payload.toolArgs || payload.args || {};

  if (eventName === 'SessionStart') {
    demo.stop();
    store.setMode('live');
    if (cwd) {
      store.syncPlan({ name: path.basename(cwd), workspacePath: cwd, live: true });
    }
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
    watcher.ingestRecord(
      { tool: 'run_command', args: toolInput, output: payload.toolResponse || payload.output || '' },
      'worker',
    );
    return;
  }

  if (eventName === 'PreInvocation' && payload.lastUserInput) {
    const input = String(payload.lastUserInput);
    if (input.includes('/company') || input.includes('/plan')) {
      demo.stop();
      store.setMode('live');
      store.syncPlan({
        phase: input.includes('/company') ? 'Wave 1: War Room Planning (/company)' : 'Planning Mode (/plan)',
        live: true,
      });
      store.updateAgent('pm', { status: 'war_room', targetZone: 'war_room', currentActivity: input.slice(0, 120) }, { live: true });
      store.updateAgent('po', { status: 'war_room', targetZone: 'war_room', currentActivity: 'Breaking mission into Sprint stories' }, { live: true });
    }
    return;
  }

  if (eventName === 'Stop') {
    store.updateAgent('architect', { status: 'waiting', targetZone: 'lounge', currentActivity: 'Turn complete — standing by' }, { live: true });
  }
}

async function handleWsRpc(rawText, socket, { store, demo }) {
  let msg;
  try {
    msg = JSON.parse(rawText);
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object' || !msg.rpc) return;
  const reply = (payload) => {
    if (!socket.destroyed && socket.writable) {
      socket.write(encodeWsText(JSON.stringify({ type: 'rpc:result', reqId: msg.reqId, ...payload })));
    }
  };
  try {
    if (msg.rpc === 'chat') {
      const res = await handleAgentChat(store, msg.agentId, {
        message: msg.message,
        forceDirective: Boolean(msg.forceDirective),
      });
      reply({ ok: true, result: res });
    } else if (msg.rpc === 'demo') {
      if (msg.action === 'stop') reply({ ok: true, result: demo.stop() });
      else if (msg.action === 'step') reply({ ok: true, result: demo.stepOnce() });
      else if (msg.action === 'reset') {
        demo.stop();
        store.state = store.createDefaultState();
        store.emitEvent('state:reset', { snapshot: store.getSnapshot() });
        store.scheduleSave();
        reply({ ok: true, result: { reset: true } });
      } else {
        reply({ ok: true, result: demo.start(msg.intervalMs || 6500) });
      }
    } else if (msg.rpc === 'lighting') {
      store.setLighting(msg.lighting);
      reply({ ok: true, result: { lighting: store.state.lighting } });
    } else if (msg.rpc === 'clear_unread') {
      store.clearUnread(msg.agentId);
      reply({ ok: true });
    } else if (msg.rpc === 'agent_action') {
      const { agentId, action, to, note } = msg;
      if (action === 'war_room') {
        store.updateAgent(agentId, { status: 'war_room', targetZone: 'war_room', currentActivity: note || 'Stepped into the War Room to review the plan' });
      } else if (action === 'lounge') {
        store.updateAgent(agentId, { status: 'waiting', targetZone: 'lounge', currentActivity: note || 'Taking an espresso break (zero token standby)' });
      } else if (action === 'desk') {
        store.updateAgent(agentId, { status: 'working', targetZone: 'desk', currentActivity: note || 'Back at desk resuming work' });
      } else if (action === 'handoff' && to) {
        store.postBoardMessage({ from: agentId, to, text: note || `@${to} Walking over for a quick handoff check-in!`, triggerHandoff: true });
      }
      reply({ ok: true });
    }
  } catch (err) {
    reply({ ok: false, error: err?.message || String(err) });
  }
}

// Direct CLI execution
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startOfficeServer()
    .then(({ url }) => {
      console.log(`[company-office] 3D Swarm Office listening at ${url}`);
    })
    .catch((err) => {
      console.error('[company-office] Failed to start:', err);
      process.exit(1);
    });
}
