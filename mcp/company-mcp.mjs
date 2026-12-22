#!/usr/bin/env node
// Cross-platform Stdio JSON-RPC 2.0 MCP Server (12 tools) for the Company 3D Swarm Campus plugin.

import { spawn } from 'node:child_process';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { MCP_TOOLS } from '../server/mcp-tools.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_SCRIPT = path.resolve(__dirname, '..', 'server', 'office-server.mjs');
const PORT = Number(process.env.COMPANY_OFFICE_PORT) || 4747;
const BASE_URL = process.env.COMPANY_OFFICE_URL || `http://127.0.0.1:${PORT}`;
const PUBLIC_URL = `http://localhost:${PORT}`;

async function isServerHealthy() {
  try { return (await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(700) })).ok; } catch { return false; }
}
async function ensureServerRunning() {
  if (await isServerHealthy()) return true;
  if (process.env.COMPANY_MCP_NO_AUTOSPAWN === '1') return false;
  const child = spawn(process.execPath, [SERVER_SCRIPT], { detached: true, stdio: 'ignore', env: { ...process.env, COMPANY_OFFICE_PORT: String(PORT) } });
  child.unref();
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 150));
    if (await isServerHealthy()) return true;
  }
  return false;
}
async function apiPost(pathname, body = {}) {
  const res = await fetch(`${BASE_URL}${pathname}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
  return res.json();
}
async function apiGet(pathname) {
  return (await fetch(`${BASE_URL}${pathname}`, { signal: AbortSignal.timeout(4000) })).json();
}
function send(msg) { process.stdout.write(`${JSON.stringify(msg)}\n`); }
function toolOk(payload) { return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] }; }
function toolErr(message) { return { isError: true, content: [{ type: 'text', text: String(message) }] }; }

async function handleToolCall(name, args = {}) {
  if (!(await ensureServerRunning())) return toolErr(`Could not start Company 3D Office server at ${BASE_URL}`);
  switch (name) {
    case 'company_open_office':
      if (args.startDemoIfIdle) await apiPost('/api/demo/simulate', { action: 'start' });
      return toolOk({ url: PUBLIC_URL, ...(await apiGet('/api/state')).stats });
    case 'company_sync_plan':
      return toolOk({ url: PUBLIC_URL, ...(await apiPost('/api/plan', { ...args, live: true })) });
    case 'company_update_agent': {
      const { id, ...patch } = args;
      return toolOk(await apiPost(`/api/agents/${encodeURIComponent(id)}/update`, { ...patch, live: true }));
    }
    case 'company_poll_direct_messages':
      return toolOk(await apiPost('/api/directives/poll', { agentId: args.agent_id || '*' }));
    case 'company_reply_direct_message':
      return toolOk(await apiPost(`/api/agents/${encodeURIComponent(args.agent_id)}/directives/reply`, { directiveId: args.directive_id, reply: args.reply }));
    case 'company_get_office_snapshot': {
      const s = await apiGet('/api/state');
      return toolOk({ url: PUBLIC_URL, mode: s.mode, stats: s.stats, companies: Object.values(s.companies), agents: Object.values(s.agents).map((a) => ({ id: a.id, name: a.name, companyId: a.companyId, status: a.status, tokens: a.usage?.totalTokens || 0 })) });
    }
    case 'company_hire_agent':
      return toolOk(await apiPost('/api/agents/hire', args));
    case 'company_fire_agent':
      return toolOk(await apiPost(`/api/agents/${encodeURIComponent(args.agent_id)}/fire`, { reason: args.reason }));
    case 'company_create_building':
      return toolOk(await apiPost('/api/companies', args));
    case 'company_get_usage_report':
      return toolOk(await apiGet('/api/usage'));
    case 'company_recommend_staffing':
      return toolOk(await apiPost('/api/staffing/recommend', args));
    case 'company_apply_staffing':
      return toolOk(await apiPost('/api/staffing/apply', args));
    default:
      return toolErr(`Unknown tool: ${name}`);
  }
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (method === 'initialize') return send({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'company-office', version: '2.0.0' } } });
  if (method === 'notifications/initialized') return;
  if (method === 'ping') return send({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return send({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
  if (method === 'tools/call') {
    try { return send({ jsonrpc: '2.0', id, result: await handleToolCall(params?.name, params?.arguments || {}) }); }
    catch (err) { return send({ jsonrpc: '2.0', id, result: toolErr(err?.message || err) }); }
  }
  if (id !== undefined) send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => { const t = line.trim(); if (!t) return; try { handleMessage(JSON.parse(t)); } catch {} });
