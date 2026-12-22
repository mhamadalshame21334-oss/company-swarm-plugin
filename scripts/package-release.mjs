#!/usr/bin/env node
// Builds downloadable v2.0.0 release .zip bundles using Python's stdlib zipfile module:
//   1) dist/company-swarm-plugin-v2.0.0.zip (full runnable plugin + 3D campus + MCP + adapters)
//   2) dist/company-skill-pack-v2.0.0.zip (+ copy to public/downloads/ for GitHub Pages direct download)

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC_DL = path.join(ROOT, 'public', 'downloads');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || '2.0.0';

fs.mkdirSync(DIST, { recursive: true });
fs.mkdirSync(PUBLIC_DL, { recursive: true });

const fullZip = path.join(DIST, `company-swarm-plugin-v${VERSION}.zip`);
const skillZip = path.join(DIST, `company-skill-pack-v${VERSION}.zip`);
const publicSkillZip = path.join(PUBLIC_DL, `company-skill-pack-v${VERSION}.zip`);

const pyScript = `
import os, sys, zipfile

root, full_zip, skill_zip = sys.argv[1], sys.argv[2], sys.argv[3]
exclude_dirs = {'.git', 'node_modules', 'dist', '__pycache__'}

with zipfile.ZipFile(full_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        rel_dir = os.path.relpath(dirpath, root)
        parts = set() if rel_dir == '.' else set(rel_dir.split(os.sep))
        dirnames[:] = [d for d in sorted(dirnames) if d not in exclude_dirs and not (rel_dir == 'public' and d == 'downloads')]
        if parts & exclude_dirs:
            continue
        for fname in sorted(filenames):
            if fname.endswith('.log') or fname == '.DS_Store':
                continue
            full = os.path.join(dirpath, fname)
            arc = os.path.join('company-swarm-plugin', os.path.relpath(full, root))
            zf.write(full, arc)

skill_items = [
    'skills',
    'rules',
    '.claude-plugin',
    '.cursor',
    '.windsurf',
    'platforms',
    'CLAUDE.md',
    'AGENTS.md',
    '.mcp.json',
    'mcp_config.json',
    'plugin.json',
    'README.md',
    'public/js/staffing-advisor.js',
]
with zipfile.ZipFile(skill_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for item in skill_items:
        p = os.path.join(root, item)
        if not os.path.exists(p):
            continue
        if os.path.isfile(p):
            zf.write(p, os.path.join('company-skill-pack', item))
        else:
            for dirpath, _, filenames in os.walk(p):
                for fname in sorted(filenames):
                    full = os.path.join(dirpath, fname)
                    arc = os.path.join('company-skill-pack', os.path.relpath(full, root))
                    zf.write(full, arc)
print('PACKAGED_OK')
`;

execFileSync('python3', ['-c', pyScript, ROOT, fullZip, skillZip], { stdio: 'inherit' });
fs.copyFileSync(skillZip, publicSkillZip);

const fmtMb = (p) => `${(fs.statSync(p).size / (1024 * 1024)).toFixed(2)} MiB`;
console.log(`[package] Full plugin: ${fullZip} (${fmtMb(fullZip)})`);
console.log(`[package] Skill pack : ${skillZip} (${(fs.statSync(skillZip).size / 1024).toFixed(1)} KiB)`);
console.log(`[package] Pages copy : ${publicSkillZip}`);
