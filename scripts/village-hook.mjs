#!/usr/bin/env node
// Claude Code runs this on its events. It passes them to the village of this project, if one is open, and does nothing otherwise.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const parts = []; for await (const c of process.stdin) parts.push(c);
const raw = Buffer.concat(parts); let root = process.env.CLAUDE_PROJECT_DIR;
try { root ||= JSON.parse(raw).cwd; } catch { /* nothing to pass on */ }
let door = null; try { door = JSON.parse(fs.readFileSync(path.join(root, '.company', 'village.json'), 'utf8')); } catch { /* no village here */ }
if (door) {
  // http.request on purpose: fetch gives up after five minutes, and a person may need longer to answer
  const req = http.request({ host: '127.0.0.1', port: door.port, path: process.argv[2] || '/api/hook', method: 'POST', headers: { 'content-type': 'application/json', 'content-length': raw.length, 'x-village-key': door.key } }, (res) => {
    const out = []; res.on('data', (c) => out.push(c)); res.on('end', () => { const t = Buffer.concat(out).toString(); if (res.statusCode === 200 && t !== '{}' && !process.argv[2]) process.stdout.write(t); });
  });
  req.on('error', () => {}); req.end(raw);
}
