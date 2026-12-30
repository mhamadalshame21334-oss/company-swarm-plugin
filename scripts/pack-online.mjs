#!/usr/bin/env node
// Copies the company page into a new folder, ready to be published as a private page on claude.ai. Only the page: no project, no notes, no keys.
//   node scripts/pack-online.mjs <new empty folder>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'); const out = process.argv[2] && path.resolve(process.argv[2]);
if (!out || (fs.existsSync(out) && fs.readdirSync(out).length)) { console.error('Give the name of a new, empty folder.'); process.exit(1); }
fs.cpSync(path.join(PUBLIC, 'village'), out, { recursive: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
for (const f of fs.readdirSync(path.join(PUBLIC, 'vendor')).filter((x) => /^three\.\w+\.js$/.test(x))) fs.copyFileSync(path.join(PUBLIC, 'vendor', f), path.join(out, 'vendor', f));
fs.mkdirSync(path.join(out, 'js'), { recursive: true }); fs.copyFileSync(path.join(PUBLIC, 'js/audio-engine.js'), path.join(out, 'js/audio-engine.js'));
const app = path.join(out, 'app.js'); fs.writeFileSync(app, fs.readFileSync(app, 'utf8').replace("'../js/", "'./js/"));
const page = path.join(out, 'index.html'); fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('../vendor/', './vendor/'));
const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : [path.relative(out, path.join(d, e.name)).split(path.sep).join('/')]));
console.log(JSON.stringify(all(out).map((f) => ({ as: f, path: path.join(out, f) }))));
