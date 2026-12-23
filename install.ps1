<#
.SYNOPSIS
  Installs the company village.
  Claude Code (recommended):  irm https://raw.githubusercontent.com/mhamadalshame21334-oss/company-swarm-plugin/main/install.ps1 | iex
  Other apps, from a copy of this folder:  .\install.ps1 -Platform antigravity
#>
param(
  [ValidateSet('claude', 'antigravity', 'cursor', 'windsurf', 'codex', 'all')]
  [string]$Platform = 'claude',
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$Repo = "mhamadalshame21334-oss/company-swarm-plugin"
$PluginName = "company"
$ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { "" }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "The village needs Node.js, a small free program. Get it from https://nodejs.org (choose LTS), then run this again." -ForegroundColor Yellow
  return
}
if ([int](node -p "process.versions.node.split('.')[0]") -lt 20) {
  Write-Host "Your Node.js is too old. Get the newest one from https://nodejs.org (choose LTS), then run this again." -ForegroundColor Yellow
  return
}
if ($DryRun) {
  Write-Host "[dry-run] Would install '$PluginName' for platform '$Platform'"
  return
}
if ($Platform -ne 'claude' -and -not ($ScriptDir -and (Test-Path (Join-Path $ScriptDir "platforms\universal\company\SKILL.md")))) {
  Write-Host "For $Platform, download the whole project first: git clone https://github.com/$Repo.git" -ForegroundColor Yellow
  return
}

function Copy-CleanRepo([string]$Dest) {
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Dest) | Out-Null
  if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
  New-Item -ItemType Directory -Force -Path $Dest | Out-Null
  Get-ChildItem -Path $ScriptDir -Force | Where-Object { $_.Name -notin @('.git', 'node_modules', 'dist') } | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $Dest -Recurse -Force
  }
  # these apps use the older office; the village skill is for Claude Code
  foreach ($Item in @("skills\$PluginName", "hooks", ".mcp.json", "agents")) {
    $Old = Join-Path $Dest $Item
    if (Test-Path $Old) { Remove-Item -Recurse -Force $Old }
  }
  Copy-Item -Path (Join-Path $ScriptDir "platforms\universal\$PluginName") -Destination (Join-Path $Dest "skills\$PluginName") -Recurse -Force
}

function Merge-McpJson([string]$CfgPath, [string]$McpScript) {
  $Patch = @"
const fs = require('fs');
const path = require('path');
const [cfgPath, mcpPath] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) { try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch { cfg = {}; } }
if (!cfg || typeof cfg !== 'object') cfg = {};
if (!cfg.mcpServers || typeof cfg.mcpServers !== 'object') cfg.mcpServers = {};
cfg.mcpServers['company-office'] = { command: 'node', args: [mcpPath] };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
"@
  node -e $Patch $CfgPath $McpScript
}

function Install-Antigravity {
  $ConfigDir = Join-Path $env:USERPROFILE ".gemini\config"
  $TargetDir = Join-Path $ConfigDir "plugins\$PluginName"
  $ConfigFile = Join-Path $ConfigDir "config.json"
  Copy-CleanRepo $TargetDir
  $NodePatch = @"
const fs = require('fs');
const path = require('path');
const [cfgPath, pluginName] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) { try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch { cfg = {}; } }
if (!cfg || typeof cfg !== 'object') cfg = {};
if (!cfg.plugins || typeof cfg.plugins !== 'object') cfg.plugins = {};
cfg.plugins[pluginName] = { ...(cfg.plugins[pluginName] || {}), enabled: true };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
"@
  node -e $NodePatch $ConfigFile $PluginName
  if (Get-Command agy -ErrorAction SilentlyContinue) { agy plugin install $TargetDir }
  Write-Host "  [OK] Antigravity plugin -> $TargetDir" -ForegroundColor Green
}

function Install-Claude {
  if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    Write-Host "Claude Code is not on this computer yet. Get it from https://claude.com/claude-code, sign in once, then run this again." -ForegroundColor Yellow
    return $false
  }
  # version 2 of this skill was copied by hand. Two /company skills would confuse everybody, so set it aside.
  $Old = Join-Path $env:USERPROFILE ".claude\skills\$PluginName"
  if (Test-Path (Join-Path $Old "references\roles.md")) {
    $Keep = Join-Path $env:USERPROFILE ".claude\company-old"
    New-Item -ItemType Directory -Force -Path $Keep | Out-Null
    Move-Item -Path $Old -Destination (Join-Path $Keep ("skill-" + (Get-Date -Format "yyyyMMddHHmmss")))
    try { claude mcp remove company-office -s user 2>&1 | Out-Null } catch { }
    Write-Host "  The old version was moved to $Keep"
  }
  $Source = $Repo
  if ($ScriptDir -and (Test-Path (Join-Path $ScriptDir ".claude-plugin\marketplace.json"))) { $Source = $ScriptDir }
  claude plugin marketplace add $Source | Out-Host
  if ($LASTEXITCODE -ne 0) { return $false }
  claude plugin install "$PluginName@company-village" | Out-Host
  return ($LASTEXITCODE -eq 0)
}

function Install-Cursor {
  $PluginDir = Join-Path $env:USERPROFILE ".cursor\plugins\$PluginName"
  Copy-CleanRepo $PluginDir
  $RulesDir = Join-Path $env:USERPROFILE ".cursor\rules"
  New-Item -ItemType Directory -Force -Path $RulesDir | Out-Null
  Copy-Item -Path (Join-Path $ScriptDir ".cursor\rules\company.mdc") -Destination (Join-Path $RulesDir "company.mdc") -Force
  Merge-McpJson (Join-Path $env:USERPROFILE ".cursor\mcp.json") (Join-Path $PluginDir "mcp\company-mcp.mjs")
  Write-Host "  [OK] Cursor rules + MCP -> $RulesDir\company.mdc" -ForegroundColor Green
}

function Install-Windsurf {
  $PluginDir = Join-Path $env:USERPROFILE ".codeium\windsurf\plugins\$PluginName"
  Copy-CleanRepo $PluginDir
  $MemDir = Join-Path $env:USERPROFILE ".codeium\windsurf\memories"
  New-Item -ItemType Directory -Force -Path $MemDir | Out-Null
  Copy-Item -Path (Join-Path $ScriptDir ".windsurf\rules\company.md") -Destination (Join-Path $MemDir "company.md") -Force
  Merge-McpJson (Join-Path $env:USERPROFILE ".codeium\windsurf\mcp_config.json") (Join-Path $PluginDir "mcp\company-mcp.mjs")
  Write-Host "  [OK] Windsurf rules + MCP -> $MemDir\company.md" -ForegroundColor Green
}

function Install-Codex {
  $SkillDir = Join-Path $env:USERPROFILE ".codex\skills\$PluginName"
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $SkillDir) | Out-Null
  if (Test-Path $SkillDir) { Remove-Item -Recurse -Force $SkillDir }
  Copy-Item -Path (Join-Path $ScriptDir "platforms\universal\$PluginName") -Destination $SkillDir -Recurse -Force
  Copy-Item -Path (Join-Path $ScriptDir "AGENTS.md") -Destination (Join-Path $SkillDir "AGENTS.md") -Force
  Write-Host "  [OK] OpenAI Codex skill -> $SkillDir" -ForegroundColor Green
}

$Ok = $true
switch ($Platform) {
  'claude' { $Ok = Install-Claude }
  'antigravity' { Install-Antigravity }
  'cursor' { Install-Cursor }
  'windsurf' { Install-Windsurf }
  'codex' { Install-Codex }
  'all' { Install-Antigravity; Install-Cursor; Install-Windsurf; Install-Codex; $Ok = Install-Claude }
}

Write-Host ""
if (-not $Ok) {
  Write-Host "The village is not installed yet. Read the message above, then run this again." -ForegroundColor Yellow
} elseif ($Platform -in @('claude', 'all')) {
  Write-Host "Done. Open your project folder, start Claude Code by typing: claude" -ForegroundColor Green
  Write-Host "Then type: /company:company" -ForegroundColor Green
} else {
  Write-Host "Done. Start a new chat and type: /company <your idea>" -ForegroundColor Green
}
