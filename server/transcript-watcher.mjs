import fs from 'node:fs';
import { normalizeRoleId } from './roles.mjs';

function extractToolText(args = {}) {
  if (typeof args.Description === 'string' && args.Description) return args.Description;
  if (typeof args.toolSummary === 'string' && args.toolSummary) return args.toolSummary;
  if (typeof args.toolAction === 'string' && args.toolAction) return args.toolAction;
  if (typeof args.CommandLine === 'string' && args.CommandLine) return args.CommandLine.slice(0, 110);
  if (typeof args.TargetFile === 'string' && args.TargetFile) return `Editing ${shortPath(args.TargetFile)}`;
  if (typeof args.AbsolutePath === 'string' && args.AbsolutePath) return `Reading ${shortPath(args.AbsolutePath)}`;
  return '';
}

function shortPath(p = '') {
  const parts = String(p).replace(/\\/g, '/').split('/');
  return parts.length > 2 ? parts.slice(-2).join('/') : parts.join('/');
}

function extractDiffLines(args = {}) {
  const lines = [];
  if (args.TargetContent) {
    for (const l of String(args.TargetContent).split('\n').slice(0, 4)) {
      lines.push(`- ${l.slice(0, 100)}`);
    }
  }
  if (args.ReplacementContent) {
    for (const l of String(args.ReplacementContent).split('\n').slice(0, 6)) {
      lines.push(`+ ${l.slice(0, 100)}`);
    }
  } else if (args.CodeContent) {
    for (const l of String(args.CodeContent).split('\n').slice(0, 8)) {
      lines.push(`+ ${l.slice(0, 100)}`);
    }
  }
  return lines.length ? lines : null;
}

export class TranscriptWatcher {
  constructor(store, intervalMs = 1000) {
    this.store = store;
    this.intervalMs = intervalMs;
    this.files = new Map(); // transcriptPath -> { offset, agentId }
    this.timer = null;
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.pollAll(), this.intervalMs);
    this.timer.unref?.();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  register(transcriptPath, agentId = 'architect') {
    if (!transcriptPath || typeof transcriptPath !== 'string') return;
    if (!this.files.has(transcriptPath)) {
      this.files.set(transcriptPath, { offset: 0, agentId: normalizeRoleId(agentId) });
    }
  }

  pollAll() {
    for (const [filePath, meta] of this.files.entries()) {
      this.pollFile(filePath, meta);
    }
  }

  pollFile(filePath, meta) {
    try {
      if (!fs.existsSync(filePath)) return;
      const stat = fs.statSync(filePath);
      if (stat.size <= meta.offset) return;
      const readLen = Math.min(stat.size - meta.offset, 128 * 1024);
      const fd = fs.openSync(filePath, 'r');
      const buf = Buffer.alloc(readLen);
      fs.readSync(fd, buf, 0, readLen, meta.offset);
      fs.closeSync(fd);
      meta.offset += readLen;
      const text = buf.toString('utf8');
      const lines = text.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const rec = JSON.parse(trimmed);
          this.ingestRecord(rec, meta.agentId);
        } catch {
          // Partial line at end of chunk or non-JSON noise
        }
      }
    } catch {
      // Ignore transient read errors
    }
  }

  ingestRecord(rec, defaultAgentId) {
    if (!rec || typeof rec !== 'object') return;
    const tool = rec.tool || rec.toolName || rec.name;
    const args = rec.args || rec.input || rec.parameters || {};
    const text = rec.text || rec.content || '';

    // Detect native /swarm tool activity
    if (tool === 'swarm') {
      const action = args.action;
      if (action === 'title' && args.title) {
        this.store.syncPlan({ name: args.title, live: true });
      } else if (action === 'add' && args.name) {
        const tasks = Array.isArray(args.tasks) && args.tasks.length ? args.tasks : null;
        if (tasks) {
          tasks.forEach((t, i) => {
            this.store.updateAgent(
              `${args.name}-${i + 1}`,
              {
                status: 'working',
                targetZone: 'desk',
                currentActivity: `Assigned: ${String(t).slice(0, 90)}`,
                llmModel: args.model || 'Gemini 4 Hydrogen',
                incrementStep: 1,
              },
              { live: true },
            );
          });
        } else {
          this.store.updateAgent(
            args.name,
            {
              status: 'working',
              targetZone: 'desk',
              currentActivity: args.brief ? String(args.brief).slice(0, 110) : 'Joined the active swarm',
              llmModel: args.model || undefined,
              incrementStep: 1,
            },
            { live: true },
          );
        }
      } else if (action === 'kill' && args.name) {
        if (!this.store.removeOverflowAgent(args.name)) {
          this.store.updateAgent(args.name, { status: 'waiting', targetZone: 'lounge', currentActivity: 'Task landed — relaxing in Lounge' }, { live: true });
        }
      } else if (action === 'model' && args.name && args.model) {
        this.store.updateAgent(args.name, { llmModel: args.model }, { live: true });
      }
      return;
    }

    if (tool === 'replace_file_content' || tool === 'write_to_file') {
      const diffLines = extractDiffLines(args);
      const file = shortPath(args.TargetFile || 'workspace-file');
      const targetId = inferAgentFromFile(file, defaultAgentId);
      this.store.updateAgent(
        targetId,
        {
          status: 'working',
          targetZone: 'desk',
          activeFile: file,
          screenType: tool === 'replace_file_content' ? 'diff' : 'code',
          screenTitle: file,
          screenLines: diffLines || undefined,
          currentActivity: extractToolText(args) || `Editing ${file}`,
          incrementStep: 1,
        },
        { live: true },
      );
      return;
    }

    if (tool === 'run_command') {
      const cmd = String(args.CommandLine || '').slice(0, 120);
      const isQa = /\b(test|pytest|vitest|jest|verify|lint|check|build)\b/i.test(cmd);
      const targetId = isQa ? 'qa-verifier' : defaultAgentId;
      const lines = [`$ ${cmd}`];
      if (typeof rec.output === 'string' && rec.output.trim()) {
        for (const l of rec.output.trim().split('\n').slice(-6)) {
          lines.push(l.slice(0, 110));
        }
      }
      this.store.updateAgent(
        targetId,
        {
          status: 'working',
          targetZone: 'desk',
          screenType: isQa ? 'qa' : 'terminal',
          screenTitle: 'bash — live command',
          screenLines: lines,
          currentActivity: extractToolText(args) || `Running ${cmd.slice(0, 48)}`,
          incrementStep: 1,
        },
        { live: true },
      );
      return;
    }

    // Detect @mentions for physical 3D desk-to-desk handoffs
    if (typeof text === 'string' && text.includes('@')) {
      const matches = text.match(/@([a-z][a-z0-9_-]{1,23})/gi);
      if (matches && matches.length) {
        const to = normalizeRoleId(matches[0]);
        if (this.store.state.agents[to]) {
          this.store.postBoardMessage({
            from: defaultAgentId,
            to,
            text: text.slice(0, 220),
            triggerHandoff: true,
            live: true,
          });
        }
      }
    }
  }
}

export function inferAgentFromFile(filePath = '', fallback = 'architect') {
  const f = String(filePath).toLowerCase();
  if (/(prd|roadmap|backlog|story|spec)/.test(f)) return 'po';
  if (/(design|style|\.css|token|palette|ui|public\/index)/.test(f)) return 'designer';
  if (/(public\/js|three|scene|character|frontend|react|tsx|jsx)/.test(f)) return 'frontend-dev';
  if (/(server\/|mcp\/|api|db|schema|auth|backend)/.test(f)) return 'backend-dev';
  if (/(test|spec\.|verify|qa|audit)/.test(f)) return 'qa-verifier';
  if (/(install\.|script|blender|pipeline|readme|docker)/.test(f)) return 'worker';
  return fallback;
}
