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

test('plugin manifests, SKILL.md frontmatter, and AGENTS.md budget are valid', () => {
  const pluginJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(pluginJson.name, 'company');
  assert.ok(pluginJson.skills.includes('./skills') && pluginJson.rules.includes('./rules'));
  const skillMd = fs.readFileSync(path.join(ROOT, 'skills', 'company', 'SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\s*\nname:\s*company\b/);
  assert.match(skillMd, /company_hire_agent/);
  assert.match(skillMd, /company_create_building/);
  assert.match(skillMd, /company_get_usage_report/);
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

test('multi-company building creation, hire/fire agents & archived usage tracking work cleanly', async () => {
  const dataDir = mkTempDir('company-campus-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    // Default campus has 2 buildings: main-hq + atelier-sora (3rd-party UI/UX agency)
    const init = await (await fetch(`${srv.url}/api/state`)).json();
    assert.equal(Object.keys(init.companies).length, 2);
    assert.ok(init.companies['atelier-sora']);

    // Create 3rd company building on Plot 2
    const bRes = await (await fetch(`${srv.url}/api/companies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Aegis Security Audit', template: 'security_firm', spawnStarterTeam: true }),
    })).json();
    assert.equal(bRes.ok, true);
    assert.equal(bRes.company.plotIndex, 2);
    assert.equal(bRes.spawnedAgents.length, 2);

    // Hire new specialist into Atelier Sora
    const hRes = await (await fetch(`${srv.url}/api/agents/hire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Totoro', title: 'Motion Lead', rolePreset: 'specialist', companyId: 'atelier-sora', llmModel: 'Gemini 4 Neon' }),
    })).json();
    assert.equal(hRes.ok, true);
    assert.equal(hRes.agent.companyId, 'atelier-sora');

    // Ask Totoro about usage via 1-on-1 chat (increments usage)
    const cRes = await (await fetch(`${srv.url}/api/agents/${hRes.agent.id}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Show me your token usage and cost' }),
    })).json();
    assert.equal(cRes.ok, true);
    assert.match(cRes.agentMessage.text, /tokens/i);

    // Fire Totoro & verify usage is archived cleanly!
    const fRes = await (await fetch(`${srv.url}/api/agents/${hRes.agent.id}/fire`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Completed contract' }),
    })).json();
    assert.equal(fRes.fired, true);
    assert.ok(fRes.archivedRecord.totalTokens > 0);

    const usage = await (await fetch(`${srv.url}/api/usage`)).json();
    assert.ok(usage.totals.totalTokens > 0);
    assert.ok(usage.totals.estimatedCostUsd > 0);
    assert.ok(usage.agents.some((a) => a.id === hRes.agent.id && a.archived === true));

    // Cleanly delete added 3rd company building
    const dRes = await (await fetch(`${srv.url}/api/companies/${bRes.company.id}`, { method: 'DELETE' })).json();
    assert.equal(dRes.removed, true);
    assert.equal(dRes.archivedAgents, 2);
  } finally { await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('MCP stdio server exposes all 10 tools including hire, fire, create_building & usage_report', async () => {
  const dataDir = mkTempDir('company-mcp-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  const mcpProc = spawn(process.execPath, [path.join(ROOT, 'mcp/company-mcp.mjs')], {
    env: { ...process.env, COMPANY_OFFICE_URL: srv.url, COMPANY_MCP_NO_AUTOSPAWN: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = readline.createInterface({ input: mcpProc.stdout });
  const waiters = new Map();
  rl.on('line', (line) => { const m = JSON.parse(line); if (m.id !== undefined && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } });
  const call = (id, method, params) => new Promise((r) => { waiters.set(id, r); mcpProc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
  try {
    await call(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {} });
    const list = await call(2, 'tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    assert.equal(names.length, 10);
    for (const req of ['company_hire_agent', 'company_fire_agent', 'company_create_building', 'company_get_usage_report']) {
      assert.ok(names.includes(req), `Missing MCP tool ${req}`);
    }
    const usage = await call(3, 'tools/call', { name: 'company_get_usage_report', arguments: {} });
    assert.match(usage.result.content[0].text, /estimatedCostUsd/);
  } finally { mcpProc.kill(); await srv.close(); fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('install.sh installs cleanly into isolated HOME and enables company in config.json', () => {
  const fakeHome = mkTempDir('company-install-');
  try {
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });
    fs.writeFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), JSON.stringify({ keep: 1 }), 'utf8');
    execFileSync('bash', [path.join(ROOT, 'install.sh')], {
      env: { ...process.env, HOME: fakeHome, PATH: `${path.dirname(process.execPath)}:/usr/local/bin:/usr/bin:/bin` },
      encoding: 'utf8',
    });
    const cfg = JSON.parse(fs.readFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), 'utf8'));
    assert.equal(cfg.keep, 1);
    assert.equal(cfg.plugins.company.enabled, true);
  } finally { fs.rmSync(fakeHome, { recursive: true, force: true }); }
});
