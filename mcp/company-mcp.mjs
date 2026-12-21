#!/usr/bin/env node
// Cross-platform Stdio JSON-RPC 2.0 MCP Server for the Company 3D Swarm Office plugin.

import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_SCRIPT = path.resolve(__dirname, '..', 'server', 'office-server.mjs');
const PORT = Number(process.env.COMPANY_OFFICE_PORT) || 4747;
const BASE_URL = process.env.COMPANY_OFFICE_URL || `http://127.0.0.1:${PORT}`;
const PUBLIC_URL = `http://localhost:${PORT}`;

const TOOLS = [
  {
    name: 'company_open_office',
    description:
      'Ensure the local Company 3D Swarm Office HTTP/WebSocket server is running and return the live URL plus current agent roster stats.',
    inputSchema: {
      type: 'object',
      properties: {
        startDemoIfIdle: {
          type: 'boolean',
          description: 'If true, runs the multi-wave company animation preview until live events arrive.',
        },
      },
    },
  },
  {
    name: 'company_sync_plan',
    description:
      'Sync the active project mission, phase, and Kanban stories onto the 3D Glass War Room whiteboard.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        mission: { type: 'string' },
        phase: { type: 'string' },
        workspacePath: { type: 'string' },
        stories: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              status: { type: 'string', enum: ['backlog', 'in_progress', 'qa', 'done'] },
              owner: { type: 'string' },
              acceptance: { type: 'array', items: { type: 'string' } },
            },
            required: ['title'],
          },
        },
      },
    },
  },
  {
    name: 'company_update_agent',
    description:
      'Update a company agent character in the 3D office: movement zone, live status, first-person spoken update, active file, and live 3D monitor contents.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Role ID (pm, po, architect, designer, frontend-dev, backend-dev, worker, qa-verifier, dev-3...)' },
        status: { type: 'string', enum: ['working', 'thinking', 'walking', 'war_room', 'handoff', 'waiting', 'error'] },
        targetZone: { type: 'string', enum: ['desk', 'war_room', 'lounge', 'handoff'] },
        handoffTarget: { type: 'string' },
        currentActivity: { type: 'string' },
        spokenStatus: { type: 'string' },
        activeFile: { type: 'string' },
        screenType: { type: 'string', enum: ['code', 'diff', 'terminal', 'prd', 'design', 'qa'] },
        screenTitle: { type: 'string' },
        screenLines: { type: 'array', items: { type: 'string' } },
        llmModel: { type: 'string' },
        incrementStep: { type: 'number' },
      },
      required: ['id'],
    },
  },
  {
    name: 'company_poll_direct_messages',
    description:
      'Poll queued 1-on-1 private desk directives sent by the user to a specific agent (or "*" for all agents) in the 3D office.',
    inputSchema: {
      type: 'object',
      properties: {
        agent_id: { type: 'string', description: 'Agent ID or "*" for all agents.' },
      },
    },
  },
  {
    name: 'company_reply_direct_message',
    description:
      'Send a real agent reply back to the user inside their private 1-on-1 desk chat thread after executing a queued directive.',
    inputSchema: {
      type: 'object',
      properties: {
        agent_id: { type: 'string' },
        directive_id: { type: 'string' },
        reply: { type: 'string' },
      },
      required: ['agent_id', 'reply'],
    },
  },
  {
    name: 'company_get_office_snapshot',
    description: 'Return a compact snapshot of the active project, Kanban counts, agents, and pending 1-on-1 inbox items.',
    inputSchema: { type: 'object', properties: {} },
  },
];

async function isServerHealthy() {
  try {
    const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(700) });
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServerRunning() {
  if (await isServerHealthy()) return true;
  if (process.env.COMPANY_MCP_NO_AUTOSPAWN === '1') return false;
  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    detached: true,
    stdio: 'ignore',
    env: { ...process.env, COMPANY_OFFICE_PORT: String(PORT) },
  });
  child.unref();
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 150));
    if (await isServerHealthy()) return true;
  }
  return false;
}

async function apiPost(pathname, body = {}) {
  const res = await fetch(`${BASE_URL}${pathname}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  return res.json();
}

async function apiGet(pathname) {
  const res = await fetch(`${BASE_URL}${pathname}`, { signal: AbortSignal.timeout(4000) });
  return res.json();
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function toolOk(payload) {
  return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] };
}

function toolErr(message) {
  return { isError: true, content: [{ type: 'text', text: String(message) }] };
}

async function handleToolCall(name, args = {}) {
  const ready = await ensureServerRunning();
  if (!ready) {
    return toolErr(`Could not start Company 3D Office server at ${BASE_URL}`);
  }

  switch (name) {
    case 'company_open_office': {
      if (args.startDemoIfIdle) {
        await apiPost('/api/demo/simulate', { action: 'start' });
      }
      const state = await apiGet('/api/state');
      return toolOk({ url: PUBLIC_URL, mode: state.mode, stats: state.stats, project: state.project });
    }
    case 'company_sync_plan': {
      const res = await apiPost('/api/plan', { ...args, live: true });
      return toolOk({ url: PUBLIC_URL, ...res });
    }
    case 'company_update_agent': {
      const { id, ...patch } = args;
      const res = await apiPost(`/api/agents/${encodeURIComponent(id)}/update`, { ...patch, live: true });
      return toolOk(res);
    }
    case 'company_poll_direct_messages': {
      const agentId = args.agent_id || '*';
      const res = await apiPost('/api/directives/poll', { agentId });
      return toolOk(res);
    }
    case 'company_reply_direct_message': {
      const res = await apiPost(`/api/agents/${encodeURIComponent(args.agent_id)}/directives/reply`, {
        directiveId: args.directive_id,
        reply: args.reply,
      });
      return toolOk(res);
    }
    case 'company_get_office_snapshot': {
      const state = await apiGet('/api/state');
      return toolOk({
        url: PUBLIC_URL,
        mode: state.mode,
        project: state.project,
        stats: state.stats,
        agents: Object.values(state.agents).map((a) => ({
          id: a.id,
          name: a.name,
          title: a.title,
          status: a.status,
          targetZone: a.targetZone,
          currentActivity: a.currentActivity,
          activeFile: a.activeFile,
        })),
      });
    }
    default:
      return toolErr(`Unknown tool: ${name}`);
  }
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'company-office', version: '1.0.0' },
      },
    });
    return;
  }

  if (method === 'notifications/initialized') return;

  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    try {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      send({ jsonrpc: '2.0', id, result });
    } catch (err) {
      send({ jsonrpc: '2.0', id, result: toolErr(err?.message || err) });
    }
    return;
  }

  if (id !== undefined) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const parsed = JSON.parse(trimmed);
    handleMessage(parsed);
  } catch {
    // Ignore malformed stdin lines cleanly
  }
});
