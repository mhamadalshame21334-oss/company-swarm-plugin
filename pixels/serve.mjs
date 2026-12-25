#!/usr/bin/env node
// Shows the pixel people of every Claude Code on this computer, to this computer only.   node serve.mjs [--no-browser]
import { execFile, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, save } from './hooks/watch.mjs';

const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'page'); const DOOR = path.join(HOME, 'door.json'); const DAY = 86400000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
export function notes() {
  const dir = path.join(HOME, 'live'); const all = []; let names = []; try { names = fs.readdirSync(dir); } catch { return all; }
  for (const n of names.filter((x) => x.endsWith('.json'))) { const file = path.join(dir, n); try { const me = JSON.parse(fs.readFileSync(file, 'utf8')); if (Date.now() - me.seen > 7 * DAY) { fs.rmSync(file); continue; } if (me.gone && Date.now() - me.gone > 600000) continue; const { runs, called, sent, sentAs, ...rest } = me; all.push(rest); } catch { /* being written now */ } }
  return all;
}
const look = (door) => new Promise((ok) => { const q = http.get({ host: '127.0.0.1', port: door.port, path: `/state?key=${door.key}`, timeout: 1500 }, (r) => { r.resume(); ok(r.statusCode === 200); }); q.on('error', () => ok(false)); q.on('timeout', () => { q.destroy(); ok(false); }); });

if (process.argv[2] === '--run') {
  const key = crypto.randomBytes(18).toString('hex'); let last = Date.now();
  const server = http.createServer((q, r) => {
    const url = new URL(q.url, 'http://127.0.0.1'); const end = (code, type, body) => { r.writeHead(code, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); r.end(body); };
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(q.headers.host || '')) return end(403, 'text/plain', 'no');
    if (url.pathname === '/state') { if (url.searchParams.get('key') !== key) return end(403, 'text/plain', 'no'); last = Date.now(); return end(200, 'application/json', JSON.stringify({ notes: notes() })); }
    const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1); if (!/^[a-z]+\.(html|js|css)$/.test(name) || !fs.existsSync(path.join(PAGE, name))) return end(404, 'text/plain', 'not here');
    return end(200, TYPES[path.extname(name)], fs.readFileSync(path.join(PAGE, name)));
  });
  server.listen(0, '127.0.0.1', () => save(DOOR, { port: server.address().port, key, pid: process.pid }));
  setInterval(() => { if (Date.now() - last > 2 * 3600000) process.exit(0); }, 60000); // nobody has looked for two hours
} else if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const read = () => { try { return JSON.parse(fs.readFileSync(DOOR, 'utf8')); } catch { return null; } }; let door = read();
  if (!door || !(await look(door))) { fs.rmSync(DOOR, { force: true }); spawn(process.execPath, [fileURLToPath(import.meta.url), '--run'], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); door = null; for (let i = 0; i < 60 && !door; i += 1) { await new Promise((ok) => setTimeout(ok, 100)); door = read(); } }
  if (!door) { console.error('The page did not start.'); process.exit(1); }
  const link = `http://127.0.0.1:${door.port}/#${door.key}`; console.log(link);
  if (!process.argv.includes('--no-browser')) { const [cmd, ...args] = process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler', link] : process.platform === 'darwin' ? ['open', link] : ['xdg-open', link]; execFile(cmd, args, () => {}); }
}
