// Shared 12-tool MCP core used by Remote Cloud HTTP/SSE (/mcp, /sse) and referenced by stdio bridge.
import { recommendStaffing } from '../public/js/staffing-advisor.js';

export const MCP_TOOLS = [
  { name: 'company_open_office', description: 'Ensure the Company 3D Swarm Campus server is running and return the live URL plus campus stats.', inputSchema: { type: 'object', properties: { startDemoIfIdle: { type: 'boolean' } } } },
  { name: 'company_sync_plan', description: 'Sync active project mission, phase, and Kanban stories onto the War Room whiteboard.', inputSchema: { type: 'object', properties: { name: { type: 'string' }, mission: { type: 'string' }, phase: { type: 'string' }, stories: { type: 'array', items: { type: 'object' } } } } },
  { name: 'company_update_agent', description: 'Update an agent movement zone, status, spoken summary, active file, and live monitor lines.', inputSchema: { type: 'object', properties: { id: { type: 'string' }, status: { type: 'string' }, targetZone: { type: 'string' }, currentActivity: { type: 'string' }, spokenStatus: { type: 'string' }, activeFile: { type: 'string' }, screenType: { type: 'string' }, screenLines: { type: 'array', items: { type: 'string' } }, llmModel: { type: 'string' }, incrementStep: { type: 'number' } }, required: ['id'] } },
  { name: 'company_poll_direct_messages', description: 'Poll queued 1-on-1 private desk directives sent by the user to an agent (or "*" for all).', inputSchema: { type: 'object', properties: { agent_id: { type: 'string' } } } },
  { name: 'company_reply_direct_message', description: 'Reply directly inside an agent 1-on-1 private desk chat thread after executing a queued directive.', inputSchema: { type: 'object', properties: { agent_id: { type: 'string' }, directive_id: { type: 'string' }, reply: { type: 'string' } }, required: ['agent_id', 'reply'] } },
  { name: 'company_get_office_snapshot', description: 'Return compact snapshot of all buildings, agents, stories, and pending inbox counts.', inputSchema: { type: 'object', properties: {} } },
  { name: 'company_hire_agent', description: 'Deploy (hire) a new agent onto a free desk inside Software Dev HQ or any department/partner building.', inputSchema: { type: 'object', properties: { name: { type: 'string' }, title: { type: 'string' }, rolePreset: { type: 'string' }, companyId: { type: 'string' }, llmModel: { type: 'string' }, brief: { type: 'string' } }, required: ['name'] } },
  { name: 'company_fire_agent', description: 'Fire (dismiss) an agent from the 3D campus while archiving their final token & cost usage into the ledger.', inputSchema: { type: 'object', properties: { agent_id: { type: 'string' }, reason: { type: 'string' } }, required: ['agent_id'] } },
  { name: 'company_create_building', description: 'Construct a new company or department building on an open plot (ui_ux_agency, game_dev_studio, video_dev_studio, security_firm, marketing_studio, ai_research_lab, devops_ops, custom).', inputSchema: { type: 'object', properties: { name: { type: 'string' }, purpose: { type: 'string' }, template: { type: 'string' }, accentColor: { type: 'string' }, spawnStarterTeam: { type: 'boolean' } }, required: ['name'] } },
  { name: 'company_get_usage_report', description: 'Fetch full per-agent and per-company token usage, tool calls, active vs zero-token idle time, and estimated USD cost.', inputSchema: { type: 'object', properties: {} } },
  {
    name: 'company_recommend_staffing',
    description: 'Run the Smart Grill-Me Staffing Advisor for a project brief and return recommended departments (Software HQ, UI/UX, Game Dev, Video Dev, optional Security), shared PM/PO & specialists, cost estimate, and tailored Kanban stories.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string' },
        projectType: { type: 'string', enum: ['software', 'game', 'video', 'design', 'full_launch'] },
        deliverables: { type: 'array', items: { type: 'string' } },
        scope: { type: 'string', enum: ['mvp', 'production', 'flagship'] },
        budget: { type: 'string', enum: ['lean', 'balanced', 'full'] },
        leadership: { type: 'string', enum: ['shared_hq', 'dept_leads', 'minimal'] },
      },
    },
  },
  {
    name: 'company_apply_staffing',
    description: 'Apply an approved staffing plan live to the 3D campus: opens/closes department buildings, hires/fires agents with usage archival, updates model tiers, and syncs War Room Kanban stories.',
    inputSchema: {
      type: 'object',
      properties: {
        projectName: { type: 'string' },
        mission: { type: 'string' },
        closeDisabledDepartments: { type: 'boolean' },
        departments: { type: 'array', items: { type: 'object' } },
        agents: { type: 'array', items: { type: 'object' } },
        stories: { type: 'array', items: { type: 'object' } },
      },
      required: ['departments', 'agents'],
    },
  },
];

function toolOk(payload) {
  return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] };
}

function toolErr(message) {
  return { isError: true, content: [{ type: 'text', text: String(message) }] };
}

export async function callMcpTool(name, args = {}, { store, demo, publicUrl }) {
  switch (name) {
    case 'company_open_office':
      if (args.startDemoIfIdle && demo) demo.start();
      return toolOk({ url: publicUrl, ...store.getSnapshot().stats });
    case 'company_sync_plan':
      if (demo) demo.stop();
      return toolOk({ url: publicUrl, ...store.syncPlan({ ...args, live: true }) });
    case 'company_update_agent': {
      if (demo) demo.stop();
      const { id, ...patch } = args;
      if (!id) return toolErr('Agent id is required');
      return toolOk({ agent: store.updateAgent(id, patch, { live: true }) });
    }
    case 'company_poll_direct_messages':
      return toolOk({ directives: store.pollDirectives(args.agent_id || '*') });
    case 'company_reply_direct_message':
      return toolOk(store.replyDirective(args.agent_id, args.directive_id, args.reply));
    case 'company_get_office_snapshot': {
      const s = store.getSnapshot();
      return toolOk({
        url: publicUrl,
        mode: s.mode,
        stats: s.stats,
        companies: Object.values(s.companies).map((c) => ({ id: c.id, name: c.name, plotIndex: c.plotIndex, template: c.template })),
        agents: Object.values(s.agents).map((a) => ({ id: a.id, name: a.name, title: a.title, companyId: a.companyId, status: a.status, tokens: a.usage?.totalTokens || 0 })),
      });
    }
    case 'company_hire_agent':
      return toolOk({ agent: store.hireAgent(args) });
    case 'company_fire_agent':
      return toolOk(store.fireAgent(args.agent_id, { reason: args.reason }));
    case 'company_create_building':
      return toolOk(store.createCompany(args));
    case 'company_get_usage_report':
      return toolOk(store.getUsageReport());
    case 'company_recommend_staffing':
      return toolOk(recommendStaffing(args));
    case 'company_apply_staffing':
      if (demo) demo.stop();
      {
        const res = store.applyStaffingPlan(args);
        const { snapshot, ...summary } = res;
        return toolOk({ ...summary, url: publicUrl, stats: snapshot.stats });
      }
    default:
      return toolErr(`Unknown tool: ${name}`);
  }
}

export async function handleMcpJsonRpc(msg, ctx) {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const { id, method, params } = msg;
  // Notifications require no response
  if (method === 'notifications/initialized' || method === 'notifications/cancelled' || id === undefined) {
    return null;
  }
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'company-office', version: '2.0.0' },
      },
    };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  }
  if (method === 'tools/call') {
    try {
      const result = await callMcpTool(params?.name, params?.arguments || {}, ctx);
      return { jsonrpc: '2.0', id, result };
    } catch (err) {
      return { jsonrpc: '2.0', id, result: toolErr(err?.message || err) };
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}
