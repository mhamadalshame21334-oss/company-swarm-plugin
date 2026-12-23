#!/usr/bin/env node
// Status line for Claude Code: shows how much of your plan is used, and shows the same numbers in the village.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parts = []; for await (const c of process.stdin) parts.push(c);
const raw = Buffer.concat(parts); let info = {}; try { info = JSON.parse(raw); } catch { /* empty */ }
const five = info.rate_limits?.five_hour?.used_percentage; const week = info.rate_limits?.seven_day?.used_percentage;
const show = [info.model?.display_name, five != null && `5 hours ${Math.round(five)}%`, week != null && `week ${Math.round(week)}%`].filter(Boolean).join('  ·  ');
process.stdout.write(show);
if (info.rate_limits) {
  const child = spawn(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'village-hook.mjs'), '/api/plan-usage'], { detached: true, stdio: ['pipe', 'ignore', 'ignore'], env: { ...process.env, CLAUDE_PROJECT_DIR: info.workspace?.project_dir || info.cwd } });
  child.stdin.end(raw); child.unref();
}
