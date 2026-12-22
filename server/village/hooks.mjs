// Turns what Claude Code reports (its hooks) into life in the village, and the person's choices back into decisions.
import path from 'node:path';
import { TranscriptMeter, subagentTranscript } from './usage.mjs';
import { fileOf, inside, riskOf } from './risk.mjs';

const WAIT = 9 * 60 * 1000; // a little less than the time Claude Code gives a hook
const OURS = /^mcp__.*village.*__village_/;
const WRITERS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const cut = (s, n) => String(s ?? '').slice(0, n);
const rows = (s, n) => cut(s, 4000).split('\n').slice(0, n).map((l) => cut(l, 140));

const deny = (why) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: why } });
const allow = (why) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'allow', permissionDecisionReason: why } });
const handAsk = (why) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: why } });
const context = (event, text) => ({ hookSpecificOutput: { hookEventName: event, additionalContext: text } });

export class HookDesk {
  constructor(store) { this.store = store; this.session = null; this.meters = new Map(); this.runs = new Map(); this.queue = []; this.asking = new Map(); }

  /** Which person is this? Claude Code itself is the lead, each subagent starts its job with "Worker: <id>". */
  who(p) {
    const { store } = this;
    if (!p.agent_id) return store.lead()?.id || null;
    let run = this.runs.get(p.agent_id);
    if (!run) { run = { id: null, meter: new TranscriptMeter(subagentTranscript(p.transcript_path || '', p.agent_id)) }; this.runs.set(p.agent_id, run); }
    if (!run.id) {
      run.meter.read(); const said = /^\s*Worker:\s*([\w-]+)/m.exec(run.meter.first || '')?.[1];
      if (said && store.state.agents[said]) { run.id = said; this.queue = this.queue.filter((x) => x !== said); store.touch(said, { run: p.agent_id, status: 'working' }); }
    }
    return run.id;
  }

  /** Writes the real token counts to the people who used them. */
  count(p) {
    const { store } = this; const jobs = [];
    if (this.mainMeter && store.lead()) jobs.push(['main', store.lead().id, this.mainMeter]);
    for (const [key, run] of this.runs) jobs.push([key, run.id || store.lead()?.id, run.meter]);
    for (const [key, who, meter] of jobs) {
      const a = store.state.agents[who]; if (!a) continue;
      const t = meter.read(); const last = this.meters.get(key) || {}; let moved = false;
      for (const k of ['inputTokens', 'outputTokens', 'cacheReadTokens', 'totalTokens']) { const more = t[k] - (last[k] || 0); if (more) { a.usage[k] += more; moved = true; } }
      this.meters.set(key, t); if (key !== 'main' && meter.model) a.llmModel = /opus|fable/.test(meter.model) ? 'opus' : /sonnet/.test(meter.model) ? 'sonnet' : 'haiku';
      if (moved) store.changed('usage:update', { agentId: who, usage: a.usage });
    }
    return p;
  }

  newProject() { this.meters.clear(); this.runs.clear(); this.queue = []; if (this.transcript) this.mainMeter = new TranscriptMeter(this.transcript, { fromEnd: true }); }

  async handle(p, signal) {
    const { store } = this; const event = p.hook_event_name;
    if (/village_(open|wait)$/.test(p.tool_name || '') && OURS.test(p.tool_name) && !p.agent_id) { // the window that opened the village runs the team
      if (this.session !== p.session_id) { this.session = p.session_id; this.transcript = p.transcript_path; this.meters.clear(); this.runs.clear(); this.mainMeter = new TranscriptMeter(p.transcript_path, { fromEnd: true }); }
      store.state.connected = true; store.state.resting = false; store.changed('connection');
    }
    if (!this.session || p.session_id !== this.session) return {}; // another Claude Code window, not our team
    const run = this[event]; return (run && (await run.call(this, p, signal))) || {};
  }

  async PreToolUse(p, signal) {
    const { store } = this; const tool = p.tool_name; const input = p.tool_input || {}; const s = store.state;
    if (OURS.test(tool)) return {};
    const who = this.who(p); const a = s.agents[who]; const name = a?.name || 'Claude';
    if (p.agent_id && store.gone?.has(p.agent_id)) return deny(`The user let ${store.gone.get(p.agent_id)} go. Stop working now and end your turn with one line that says what is unfinished.`);
    if (s.phase !== 'running') return {};
    if (tool === 'Agent' || tool === 'Task') {
      const said = /^\s*Worker:\s*([\w-]+)/m.exec(input.prompt || '')?.[1]; const w = s.agents[said];
      if (said && !w) return deny(`Nobody called "${said}" is in the team. People: ${Object.keys(s.agents).join(', ')}.`);
      if (w) { this.queue.push(said); store.touch(said, { status: 'working', act: { k: 'start' }, currentActivity: cut(input.description, 120) }); store.news(said, 'sent', { text: cut(input.description, 160) }); }
    }
    if (a?.paused) {
      const back = await store.until(() => !s.agents[who]?.paused, WAIT, signal);
      if (!back) return deny('The user asked you to take a break and has not called you back yet. End your turn with one line about where you stopped.');
    }
    const full = this.full(); if (full && !(await this.limit(who, full, signal))) return deny('The user\'s spending limit is reached and they chose to stop here. Do not start more work. Save what you have, then end your turn with a short note about what is done and what is left.');
    const risk = riskOf(tool, input, store.root);
    if (risk && s.ask[risk]) {
      const answer = await store.ask({ kind: 'permission', risk, worker: who, text: cut(input.description || `${name}: ${risk}`, 300), detail: cut(input.command || fileOf(input), 1500), options: [{ id: 'yes' }, { id: 'no' }] }, WAIT, signal);
      this.show(p, a);
      if (answer === 'yes') return allow('The user said yes in the village.');
      if (answer === null) return handAsk('The user did not answer in the village.');
      return deny(`The user said no in the village${answer && answer !== 'no' ? `: "${answer}"` : ''}. Do not try the same thing another way. Continue without it, or ask with village_ask.`);
    }
    this.show(p, a); return {};
  }

  show(p, a) {
    if (!a) return; const { store } = this; const t = p.tool_name; const i = p.tool_input || {}; const file = fileOf(i) && path.relative(store.root, path.resolve(store.root, fileOf(i)));
    const k = WRITERS.has(t) ? 'write' : t === 'Read' ? 'read' : /^(Bash|PowerShell)$/.test(t) ? 'run' : /^(Grep|Glob)$/.test(t) ? 'search' : /^Web/.test(t) ? 'web' : /^(Agent|Task)$/.test(t) ? 'lead' : 'tool';
    const patch = { act: { k, f: k === 'run' ? cut(i.description, 80) : k === 'tool' ? t : k === 'lead' ? cut(i.description, 80) : file || cut(i.pattern || i.query || i.url, 80) }, status: a.paused ? 'waiting' : 'working', usage: { ...a.usage, toolCalls: a.usage.toolCalls + 1 } };
    if (WRITERS.has(t)) Object.assign(patch, { activeFile: file, screenTitle: file, screenLines: t === 'Write' ? rows(i.content, 14) : [...rows(i.old_string ?? '', 6).filter(Boolean).map((l) => `- ${l}`), ...rows(i.new_string ?? i.new_source ?? '', 10).map((l) => `+ ${l}`)] });
    if (k === 'run') Object.assign(patch, { screenTitle: 'Terminal', screenLines: rows(`$ ${i.command}`, 4) });
    if (k === 'read') Object.assign(patch, { activeFile: file });
    store.touch(a.id, patch);
  }

  PostToolUse(p) {
    const { store } = this; if (OURS.test(p.tool_name) && !store.running()) return {};
    const who = this.who(p); const a = store.state.agents[who]; this.count(p);
    if (a && WRITERS.has(p.tool_name)) {
      const full = path.resolve(store.root, fileOf(p.tool_input)); const file = path.relative(store.root, full);
      if (inside(store.root, full) && !file.startsWith('.company')) { const f = store.state.files[file]; if (!f) store.news(who, 'file', { text: file }); store.state.files[file] = { by: who, ts: new Date().toISOString(), n: (f?.n || 0) + 1 }; }
    }
    if (a && /^(Bash|PowerShell)$/.test(p.tool_name)) { const r = p.tool_response || {}; const out = typeof r === 'string' ? r : [r.stdout, r.stderr].filter(Boolean).join('\n'); store.touch(who, { screenLines: [...rows(`$ ${p.tool_input?.command}`, 3), ...cut(out.trim().slice(-1500), 1500).split('\n').slice(-10).map((l) => cut(l, 140))] }); }
    if ((p.tool_name === 'Agent' || p.tool_name === 'Task') && p.tool_response?.agentId) { const said = /^\s*Worker:\s*([\w-]+)/m.exec(p.tool_input?.prompt || '')?.[1]; const run = this.runs.get(p.tool_response.agentId); if (run && !run.id && store.state.agents[said]) run.id = said; }
    const note = this.mail(p.agent_id ? who : null, p); return note ? context('PostToolUse', note) : {};
  }

  /** Messages the person wrote. A worker gets their own, Claude Code gets the rest. */
  mail(who, p) {
    const { store } = this; const at = (id) => store.state.agents[id];
    if (p.agent_id) { if (!who) return ''; const l = store.take((m) => m.to === who); return l.length ? `Message from the user to you, ${at(who).name}:\n${l.map((m) => `- ${m.text}`).join('\n')}\nFollow it, and answer in one or two simple sentences with village_say (worker "${who}", to "user").` : ''; }
    const lead = store.lead()?.id; const l = store.take((m) => !m.to || m.to === lead || !at(m.to)?.run);
    return l.length ? words(l, store) : '';
  }

  async PermissionRequest(p, signal) {
    const { store } = this; const s = store.state;
    if (s.phase !== 'running' || OURS.test(p.tool_name) || /^(AskUserQuestion|ExitPlanMode)$/.test(p.tool_name)) return {};
    const i = p.tool_input || {};
    const answer = await store.ask({ kind: 'permission', risk: 'claude', tool: p.tool_name, worker: this.who(p), text: cut(i.description || '', 300), detail: cut(i.command || fileOf(i) || i.url || JSON.stringify(i), 1500), options: [{ id: 'yes' }, { id: 'no' }] }, WAIT, signal);
    if (answer === null) return {}; // the question stays in Claude Code
    const decision = answer === 'yes' ? { behavior: 'allow' } : { behavior: 'deny', message: `The user said no in the village${answer !== 'no' ? `: "${answer}"` : ''}.` };
    return { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } };
  }

  full() {
    const { limit, planUsage } = this.store.state;
    if (limit.tokens && this.store.total() >= limit.tokens) return 'tokens';
    if (limit.five && planUsage && planUsage.fiveReset * 1000 > Date.now() && planUsage.five >= limit.five) return 'five';
    return null;
  }

  /** One card for the whole team, however many people reach the limit together. */
  async limit(who, kind, signal) {
    const { store } = this; const step = kind === 'tokens' ? Math.max(50000, Math.round(store.state.limit.tokens / 2)) : 10;
    if (!this.limitCard) {
      this.limitCard = store.ask({ kind: 'limit', what: kind, worker: store.lead()?.id, text: '', more: step, options: [{ id: 'more' }, { id: 'stop' }] }, WAIT).then((answer) => {
        this.limitCard = null; const l = store.state.limit;
        if (answer === 'more') store.setRules({ limit: kind === 'tokens' ? { ...l, tokens: store.total() + step } : { ...l, five: Math.min(100, Math.round(store.state.planUsage.five) + step) } });
        return answer === 'more';
      });
    }
    return Promise.race([this.limitCard, new Promise((r) => { signal?.addEventListener('abort', () => r(false)); })]);
  }

  SubagentStart(p) { this.who(p); return {}; }

  SubagentStop(p) {
    const { store } = this; const who = this.who(p); this.count(p); const a = store.state.agents[who]; if (!a || !p.agent_id) return {};
    const note = this.mail(who, p); if (note) return { decision: 'block', reason: note };
    const last = cut((p.last_assistant_message || '').trim().split('\n').find(Boolean), 200);
    store.touch(who, { run: null, status: 'waiting', act: { k: 'finished' }, currentActivity: last }); if (last) store.news(who, 'finished-job', { text: last });
    return {};
  }

  UserPromptSubmit() { this.store.state.resting = false; this.store.state.trouble = null; this.store.changed('connection'); return {}; }

  Stop(p) {
    const { store } = this; this.count(p);
    if (store.state.phase === 'ready') return { decision: 'block', reason: 'The user pressed Start in the village. Call village_wait to get the project.' };
    const note = this.mail(null, p); if (note) return { decision: 'block', reason: note };
    store.state.resting = true; store.changed('connection'); return {};
  }

  StopFailure(p) { const { store } = this; store.state.resting = true; store.state.trouble = { k: /limit/.test(p.error || p.error_type || p.reason || '') ? 'plan' : 'error', text: cut(p.error_message || p.last_assistant_message || p.error, 300), ts: new Date().toISOString() }; store.changed('connection'); return {}; }

  SessionEnd() { this.session = null; Object.assign(this.store.state, { connected: false, resting: true }); for (const a of this.store.people()) { a.run = null; if (a.status === 'working') a.status = 'idle'; } this.store.changed('connection'); return {}; }
}

export function words(list, store) {
  return `The user wrote in the village:\n${list.map((m) => { const a = m.to && store.state.agents[m.to]; return a && a !== store.lead() ? `- To ${a.name} (worker id ${a.id}, not working right now): ${m.text}` : `- ${m.text}`; }).join('\n')}\nAct on it. Answer each message meant for a person with village_say in that person's name (to "user"). When it needs work, give it to that worker.`;
}
