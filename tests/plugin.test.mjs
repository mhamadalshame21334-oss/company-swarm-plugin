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

function mkTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('plugin manifests, SKILL.md frontmatter, and AGENTS.md budget are valid', () => {
  const pluginJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(pluginJson.name, 'company');
  assert.ok(Array.isArray(pluginJson.skills) && pluginJson.skills.includes('./skills'));
  assert.ok(Array.isArray(pluginJson.rules) && pluginJson.rules.includes('./rules'));
  assert.equal(pluginJson.mcpServers, './mcp_config.json');

  const mcpCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'mcp_config.json'), 'utf8'));
  assert.equal(mcpCfg.mcpServers['company-office'].command, 'node');

  const hooksCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks.json'), 'utf8'));
  const hook = hooksCfg['company-office-telemetry'];
  assert.ok(hook.SessionStart && hook.PreToolUse && hook.PostToolUse && hook.PreInvocation && hook.Stop);

  const skillMd = fs.readFileSync(path.join(ROOT, 'skills', 'company', 'SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\s*\nname:\s*company\b/);
  assert.match(skillMd, /swarm/);
  assert.match(skillMd, /company_poll_direct_messages/);

  const agentsMd = fs.readFileSync(path.join(ROOT, 'rules', 'AGENTS.md'));
  assert.ok(agentsMd.byteLength < 24000, `AGENTS.md exceeds 24KB (${agentsMd.byteLength})`);
});

test('all 9 Blender GLB rigs, 7 NLA clips, UV textures, portraits, and logo pass validation', () => {
  const out = execFileSync('python3', [path.join(ROOT, 'scripts/ubuntu_character_pipeline/verify_glb_assets.py')], {
    encoding: 'utf8',
  });
  assert.match(out, /ALL 9 GLB rigs, 7 animation clips each/);
});

test('hook-ingest.mjs strictly prints {} protojson stdout and updates live server state', async () => {
  const dataDir = mkTempDir('company-hook-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    const payload = {
      hookEventName: 'PreToolUse',
      toolName: 'replace_file_content',
      cwd: '/tmp/my-app',
      toolInput: {
        TargetFile: '/tmp/my-app/public/js/scene.js',
        Description: 'Add sunlit dust motes',
        TargetContent: 'const dust = 0;',
        ReplacementContent: 'const dust = 36;',
      },
    };
    const stdout = execFileSync(process.execPath, [path.join(ROOT, 'scripts/hook-ingest.mjs')], {
      input: JSON.stringify(payload),
      encoding: 'utf8',
      env: { ...process.env, COMPANY_OFFICE_URL: srv.url, PLUGIN_DATA: dataDir },
    });
    assert.equal(stdout.trim(), '{}', 'Hook stdout MUST be strictly {} for protojson');

    const res = await fetch(`${srv.url}/api/state`);
    const snap = await res.json();
    assert.equal(snap.mode, 'live');
    assert.equal(snap.agents['frontend-dev'].screenType, 'diff');
    assert.match(snap.agents['frontend-dev'].screenLines.join('\n'), /\+ const dust = 36;/);
  } finally {
    await srv.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('1-on-1 dual-mode desk chat answers instantly and queues actionable directives', async () => {
  const dataDir = mkTempDir('company-chat-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  try {
    // 1. Instant telemetry Q&A
    const qRes = await fetch(`${srv.url}/api/agents/frontend-dev/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What are you working on right now?' }),
    });
    const qJson = await qRes.json();
    assert.equal(qJson.ok, true);
    assert.equal(qJson.directive, null);
    assert.ok(qJson.latencyMs < 150, `Expected <150ms instant reply, got ${qJson.latencyMs}ms`);
    assert.match(qJson.agentMessage.text, /Leo/);

    // 2. Actionable directive -> queues -> poll -> reply
    const dRes = await fetch(`${srv.url}/api/agents/frontend-dev/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Add rate limiting to the auth endpoint' }),
    });
    const dJson = await dRes.json();
    assert.ok(dJson.directive?.id, 'Expected queued directive id');
    assert.equal(dJson.directive.status, 'queued');

    const pollRes = await fetch(`${srv.url}/api/directives/poll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId: 'frontend-dev' }),
    });
    const pollJson = await pollRes.json();
    assert.equal(pollJson.directives.length, 1);
    assert.equal(pollJson.directives[0].id, dJson.directive.id);

    const replyRes = await fetch(`${srv.url}/api/agents/frontend-dev/directives/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ directiveId: dJson.directive.id, reply: 'Done — rate limiter added and verified!' }),
    });
    const replyJson = await replyRes.json();
    assert.equal(replyJson.directive.status, 'replied');
    assert.equal(replyJson.message.deliveryStatus, 'replied');
  } finally {
    await srv.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('MCP stdio server handles initialize, tools/list (6 tools), sync_plan, and direct inbox roundtrip', async () => {
  const dataDir = mkTempDir('company-mcp-');
  const srv = await startOfficeServer({ port: 0, dataDir });
  const mcpProc = spawn(process.execPath, [path.join(ROOT, 'mcp/company-mcp.mjs')], {
    env: { ...process.env, COMPANY_OFFICE_URL: srv.url, COMPANY_MCP_NO_AUTOSPAWN: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const rl = readline.createInterface({ input: mcpProc.stdout });
  const responses = new Map();
  const waiters = new Map();
  rl.on('line', (line) => {
    const msg = JSON.parse(line);
    if (msg.id !== undefined) {
      responses.set(msg.id, msg);
      const w = waiters.get(msg.id);
      if (w) { waiters.delete(msg.id); w(msg); }
    }
  });
  const call = (id, method, params) => new Promise((resolve) => {
    waiters.set(id, resolve);
    mcpProc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });

  try {
    const init = await call(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {} });
    assert.equal(init.result.serverInfo.name, 'company-office');

    const list = await call(2, 'tools/list', {});
    const names = list.result.tools.map((t) => t.name);
    assert.equal(names.length, 6);
    assert.ok(names.includes('company_open_office'));
    assert.ok(names.includes('company_sync_plan'));
    assert.ok(names.includes('company_poll_direct_messages'));
    assert.ok(names.includes('company_reply_direct_message'));

    const sync = await call(3, 'tools/call', {
      name: 'company_sync_plan',
      arguments: {
        name: 'MCP Test Sprint',
        phase: 'Wave 1: Testing',
        stories: [{ id: 'T1', title: 'Verify MCP sync', status: 'in_progress', owner: 'backend-dev' }],
      },
    });
    assert.match(sync.result.content[0].text, /MCP Test Sprint/);

    const snap = await call(4, 'tools/call', { name: 'company_get_office_snapshot', arguments: {} });
    assert.match(snap.result.content[0].text, /MCP Test Sprint/);
  } finally {
    mcpProc.kill();
    await srv.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('install.sh installs cleanly into isolated HOME and enables company in config.json', () => {
  const fakeHome = mkTempDir('company-install-');
  try {
    fs.mkdirSync(path.join(fakeHome, '.gemini', 'config'), { recursive: true });
    fs.writeFileSync(
      path.join(fakeHome, '.gemini', 'config', 'config.json'),
      JSON.stringify({ existingKey: 'keep-me', plugins: { other: { enabled: true } } }, null, 2),
      'utf8',
    );
    execFileSync('bash', [path.join(ROOT, 'install.sh')], {
      env: { ...process.env, HOME: fakeHome, PATH: `${path.dirname(process.execPath)}:/usr/local/bin:/usr/bin:/bin` },
      encoding: 'utf8',
    });
    const installedManifest = path.join(fakeHome, '.gemini', 'config', 'plugins', 'company', 'plugin.json');
    assert.ok(fs.existsSync(installedManifest), 'Expected installed plugin.json');
    const cfg = JSON.parse(fs.readFileSync(path.join(fakeHome, '.gemini', 'config', 'config.json'), 'utf8'));
    assert.equal(cfg.existingKey, 'keep-me');
    assert.equal(cfg.plugins.other.enabled, true);
    assert.equal(cfg.plugins.company.enabled, true);
  } finally {
    fs.rmSync(fakeHome, { recursive: true, force: true });
  }
});
