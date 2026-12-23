import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { startOfficeServer } from '../server/office-server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function mkTempDir(prefix) { return fs.mkdtempSync(path.join(os.tmpdir(), prefix)); }

test('plugin manifests, cross-platform adapters and SKILL.md (12 MCP tools) are valid', () => {
  const pluginJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(pluginJson.name, 'company');
  assert.equal(pluginJson.version, '2.0.0');
  assert.ok(pluginJson.skills.includes('./platforms/universal') && pluginJson.rules.includes('./rules'));

  const claudePlugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin/plugin.json'), 'utf8'));
  assert.equal(claudePlugin.name, 'company');
  assert.equal(claudePlugin.version, '3.0.0');

  assert.ok(fs.existsSync(path.join(ROOT, '.mcp.json')));
  assert.ok(fs.existsSync(path.join(ROOT, 'CLAUDE.md')));
  assert.ok(fs.existsSync(path.join(ROOT, 'AGENTS.md')));
  assert.ok(fs.existsSync(path.join(ROOT, '.cursor/rules/company.mdc')));
  assert.ok(fs.existsSync(path.join(ROOT, '.windsurf/rules/company.md')));
  assert.ok(fs.existsSync(path.join(ROOT, 'platforms/remote-mcp-guide.md')));

  const skillMd = fs.readFileSync(path.join(ROOT, 'platforms', 'universal', 'company', 'SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\s*\nname:\s*company\b/);
  for (const tool of ['company_hire_agent', 'company_create_building', 'company_get_usage_report', 'company_recommend_staffing', 'company_apply_staffing']) {
    assert.ok(skillMd.includes(tool), `SKILL.md missing ${tool}`);
  }
  assert.ok(fs.readFileSync(path.join(ROOT, 'rules', 'AGENTS.md')).byteLength < 24000);

});

test('all 11 Studio Ghibli Blender GLB rigs, 7 clips, UV textures, portraits & logo pass validation', () => {
  const out = execFileSync('python3', [path.join(ROOT, 'scripts/ubuntu_character_pipeline/verify_glb_assets.py')], { encoding: 'utf8' });
  assert.match(out, /ALL 11 GLB rigs.*7 animation clips each.*PASSED!/);
});

test('hook-ingest.mjs strictly prints {} protojson stdout and updates live state', async () => {
  const dataDir = mkTempDir('company-hook-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const stdout = execFileSync(process.execPath, [path.join(ROOT, 'scripts/hook-ingest.mjs')], {
      input: JSON.stringify({
        hookEventName: 'PreToolUse',
        toolName: 'replace_file_content',
        cwd: '/tmp/my-app',
        toolInput: { TargetFile: '/tmp/my-app/public/js/scene.js', Description: 'Ghibli clouds', TargetContent: 'a', ReplacementContent: 'b' },
      }),
      encoding: 'utf8',
      env: { ...process.env, COMPANY_OFFICE_URL: srv.url, PLUGIN_DATA: dataDir },
    });
    assert.equal(stdout.trim(), '{}');
    const snap = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(snap.mode, 'live');
    assert.equal(snap.agents['frontend-dev'].screenType, 'diff');
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('6-plot / 4-default-dept campus (15 agents), Hire, Move, Fire, Bulk-Fire, Close Dept & Add 5th/6th Bldg work cleanly', async () => {
  const dataDir = mkTempDir('company-campus-v2-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const init = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(init.buildingSlots.length, 6);
    assert.equal(Object.keys(init.companies).length, 4);
    assert.equal(Object.keys(init.agents).length, 15);
    assert.ok(init.companies['main-hq'] && init.companies['ui-ux-studio'] && init.companies['game-dev-studio'] && init.companies['video-dev-studio']);

    // Add 5th building on Plot 4
    const b5 = await (await fetch(`${srv.url}/api/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Aegis Security', template: 'security_firm', spawnStarterTeam: true }),
    })).json();
    assert.equal(b5.ok, true);
    assert.equal(b5.company.plotIndex, 4);

    // Add 6th building on Plot 5 (without starter team to stay comfortably under 20)
    const b6 = await (await fetch(`${srv.url}/api/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Launch Cottage', template: 'marketing_studio', spawnStarterTeam: false }),
    })).json();
    assert.equal(b6.ok, true);
    assert.equal(b6.company.plotIndex, 5);

    // Hire specialist into ui-ux-studio and move to video-dev-studio
    const hRes = await (await fetch(`${srv.url}/api/agents/hire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Totoro', title: 'Motion Lead', rolePreset: 'specialist', companyId: 'ui-ux-studio', llmModel: 'Gemini 4 Neon' }),
    })).json();
    assert.equal(hRes.ok, true);
    const mvRes = await (await fetch(`${srv.url}/api/agents/${hRes.agent.id}/move`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId: 'video-dev-studio' }),
    })).json();
    assert.equal(mvRes.ok, true);
    assert.equal(mvRes.agent.companyId, 'video-dev-studio');

    // Bulk fire Totoro + one security auditor
    const bfRes = await (await fetch(`${srv.url}/api/agents/bulk-fire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentIds: [hRes.agent.id], reason: 'Bulk QA test' }),
    })).json();
    assert.equal(bfRes.ok, true);
    assert.equal(bfRes.firedCount, 1);

    const usage = await (await fetch(`${srv.url}/api/usage`)).json();
    assert.ok(usage.agents.some((a) => a.id === hRes.agent.id && a.archived === true));

    // Close 5th & 6th buildings
    const d5 = await (await fetch(`${srv.url}/api/companies/${b5.company.id}`, { method: 'DELETE' })).json();
    assert.equal(d5.removed, true);
    const d6 = await (await fetch(`${srv.url}/api/companies/${b6.company.id}`, { method: 'DELETE' })).json();
    assert.equal(d6.removed, true);
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('Smart Staffer recommend + apply endpoints tune campus for software, game & video briefs', async () => {
  const dataDir = mkTempDir('company-staffer-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const sw = await (await fetch(`${srv.url}/api/staffing/recommend`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal: 'Build a SaaS dashboard API', projectType: 'software', scope: 'mvp', budget: 'lean', leadership: 'shared_hq' }),
    })).json();
    assert.equal(sw.ok, true);
    assert.ok(sw.recommendation.departments.find((d) => d.id === 'game-dev-studio').enabled === false);
    assert.ok(sw.recommendation.agents.find((a) => a.id === 'pm').enabled === true);

    const gm = await (await fetch(`${srv.url}/api/staffing/recommend`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal: 'Cozy 3D platformer game', projectType: 'game', deliverables: ['playable_game', '3d_art_levels'], scope: 'production', budget: 'balanced' }),
    })).json();
    assert.ok(gm.recommendation.departments.find((d) => d.id === 'game-dev-studio').enabled === true);
    assert.ok(gm.recommendation.agents.some((a) => a.id === 'gameplay-dev' && a.enabled));

    const vd = await (await fetch(`${srv.url}/api/staffing/recommend`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal: 'Launch trailer with original audio', projectType: 'video', deliverables: ['promo_video', 'audio_post'], scope: 'production', budget: 'balanced' }),
    })).json();
    assert.ok(vd.recommendation.departments.find((d) => d.id === 'video-dev-studio').enabled === true);

    // Apply software MVP plan live — closes unused game & video studios cleanly
    const ap = await (await fetch(`${srv.url}/api/staffing/apply`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sw.recommendation),
    })).json();
    assert.equal(ap.ok, true);
    assert.equal(ap.applied, true);
    assert.ok(ap.fired.length > 0);
    const after = await (await fetch(`${srv.url}/api/state`)).json();
    assert.ok(!after.companies['game-dev-studio']);
    assert.ok(after.agents.pm && after.agents.po);
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('MCP stdio exposes all 12 tools; Remote HTTP /mcp & /sse enforce optional Bearer token auth', async () => {
  const dataDir = mkTempDir('company-mcp-v2-');
  const openSrv = await startOfficeServer({ port: 0, dataDir, mcpToken: '' });
  const authSrv = await startOfficeServer({ port: 0, dataDir: mkTempDir('company-mcp-auth-'), mcpToken: 'secret-123' });

  const mcpProc = spawn(process.execPath, [path.join(ROOT, 'mcp/company-mcp.mjs')], {
    env: { ...process.env, COMPANY_OFFICE_URL: openSrv.url, COMPANY_MCP_NO_AUTOSPAWN: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = readline.createInterface({ input: mcpProc.stdout });
  const waiters = new Map();
  rl.on('line', (line) => { const m = JSON.parse(line); if (m.id !== undefined && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } });
  const callStdio = (id, method, params) => new Promise((r) => { waiters.set(id, r); mcpProc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });

  try {
    // 1. Stdio 12 tools
    await callStdio(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {} });
    const list = await callStdio(2, 'tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    assert.equal(names.length, 12);
    for (const req of ['company_recommend_staffing', 'company_apply_staffing', 'company_hire_agent', 'company_fire_agent', 'company_create_building', 'company_get_usage_report']) {
      assert.ok(names.includes(req), `Missing MCP tool ${req}`);
    }

    // 2. Open HTTP /mcp
    const info = await (await fetch(`${openSrv.url}/mcp`)).json();
    assert.equal(info.tools, 12);
    assert.equal(info.authRequired, false);
    const httpList = await (await fetch(`${openSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'tools/list', params: {} }),
    })).json();
    assert.equal(httpList.result.tools.length, 12);

    // 3. Legacy SSE /sse endpoint handshake
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${openSrv.url}/sse`, { signal: sseAbort.signal });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const firstChunk = new TextDecoder().decode((await reader.read()).value);
    assert.match(firstChunk, /event: endpoint/);
    sseAbort.abort();

    // 4. Bearer token protected /mcp (401 without token, 200 with Bearer token)
    const denied = await fetch(`${authSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(denied.status, 401);
    const allowed = await fetch(`${authSrv.url}/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer secret-123' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    assert.equal(allowed.status, 200);
    const allowedJson = await allowed.json();
    assert.equal(allowedJson.result.tools.length, 12);
  } finally { mcpProc.kill(); await openSrv.close(); await authSrv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('install.sh keeps other settings, gives other apps the older skill, and sets the old Claude copy aside', { skip: process.platform === 'win32' && 'install.sh is for Mac and Linux' }, () => {
  const fakeHome = mkTempDir('company-install-all-'); const bin = path.join(fakeHome, 'bin'); const calls = path.join(fakeHome, 'calls.txt');
  try {
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });
    fs.writeFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), JSON.stringify({ keep: 1 }), 'utf8');
    fs.mkdirSync(path.join(fakeHome, '.claude/skills/company/references'), { recursive: true }); fs.writeFileSync(path.join(fakeHome, '.claude/skills/company/references/roles.md'), 'old');
    fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\necho "$@" >> "${calls}"\n`, { mode: 0o755 });
    const env = { ...process.env, HOME: fakeHome, PATH: `${bin}:${path.dirname(process.execPath)}:/usr/local/bin:/usr/bin:/bin` };
    execFileSync('bash', [path.join(ROOT, 'install.sh'), '--platform', 'all'], { env, encoding: 'utf8' });
    const cfg = JSON.parse(fs.readFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), 'utf8'));
    assert.equal(cfg.keep, 1);
    assert.equal(cfg.plugins.company.enabled, true);
    assert.ok(fs.readFileSync(path.join(fakeHome, '.gemini/config/plugins/company/skills/company/SKILL.md'), 'utf8').includes('company_recommend_staffing'));
    assert.ok(fs.existsSync(path.join(fakeHome, '.cursor/rules/company.mdc')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.codeium/windsurf/memories/company.md')));
    assert.ok(fs.existsSync(path.join(fakeHome, '.codex/skills/company/SKILL.md')));
    assert.match(fs.readFileSync(calls, 'utf8'), /plugin marketplace add .*\nplugin install company@company-village/);
    assert.ok(!fs.existsSync(path.join(fakeHome, '.claude/skills/company'))); assert.equal(fs.readdirSync(path.join(fakeHome, '.claude/company-old')).length, 1);
  } finally { fs.rmSync(fakeHome, { recursive: true, force: true }); }
});
