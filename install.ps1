<#
.SYNOPSIS
  Install and enable the Company 3D Swarm Office plugin for Google Antigravity on Windows.
#>
param(
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginName = "company"
$ConfigDir = Join-Path $env:USERPROFILE ".gemini\config"
$TargetDir = Join-Path $ConfigDir "plugins\$PluginName"
$ConfigFile = Join-Path $ConfigDir "config.json"

Write-Host "==> Installing '$PluginName' Antigravity Plugin" -ForegroundColor Cyan
Write-Host "    Source: $ScriptDir"
Write-Host "    Target: $TargetDir"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js (>=20) is required. Install Node.js from https://nodejs.org and re-run."
  exit 1
}

$NodeVer = node -v
Write-Host "    Node.js: $NodeVer"

if ($DryRun) {
  Write-Host "[dry-run] Would copy plugin to $TargetDir and enable '$PluginName' in $ConfigFile"
  exit 0
}

New-Item -ItemType Directory -Force -Path (Split-Path -Parent $TargetDir) | Out-Null
if (Test-Path $TargetDir) { Remove-Item -Recurse -Force $TargetDir }
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

# Copy files excluding .git and node_modules
Get-ChildItem -Path $ScriptDir -Force | Where-Object { $_.Name -notin @('.git', 'node_modules') } | ForEach-Object {
  Copy-Item -Path $_.FullName -Destination $TargetDir -Recurse -Force
}

# Safely merge plugins.company.enabled = true into config.json
$NodePatch = @"
const fs = require('fs');
const path = require('path');
const cfgPath = process.argv[1];
const pluginName = process.argv[2];
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) {
  try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch { cfg = {}; }
}
if (!cfg || typeof cfg !== 'object') cfg = {};
if (!cfg.plugins || typeof cfg.plugins !== 'object') cfg.plugins = {};
cfg.plugins[pluginName] = { ...(cfg.plugins[pluginName] || {}), enabled: true };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
"@
node -e $NodePatch $ConfigFile $PluginName

if (Get-Command agy -ErrorAction SilentlyContinue) {
  Write-Host "==> Registering via agy plugin install..." -ForegroundColor Yellow
  agy plugin install $ScriptDir
}

Write-Host ""
Write-Host "[install] Successfully installed & enabled '$PluginName' plugin!" -ForegroundColor Green
Write-Host "    Config: $ConfigFile"
Write-Host "    Restart Antigravity (or open a new chat) and run: /company <your project goal>"
Write-Host "    Direct 3D Office preview: node `"$TargetDir\server\office-server.mjs`""
