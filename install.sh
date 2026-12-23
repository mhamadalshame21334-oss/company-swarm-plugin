#!/usr/bin/env bash
# Installs the company village.
#   Claude Code (recommended):  curl -fsSL https://raw.githubusercontent.com/mhamadalshame21334-oss/company-swarm-plugin/main/install.sh | bash
#   Other apps, from a copy of this folder:  ./install.sh --platform antigravity|cursor|windsurf|codex|all
set -euo pipefail

DRY_RUN=0
PLATFORM="claude"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --platform)
      PLATFORM="${2:-claude}"
      shift 2
      ;;
    --platform=*)
      PLATFORM="${1#*=}"
      shift
      ;;
    -h|--help)
      echo "Usage: ./install.sh [--platform claude|antigravity|cursor|windsurf|codex|all] [--dry-run]"
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

REPO="mhamadalshame21334-oss/company-swarm-plugin"
PLUGIN_NAME="company"
SCRIPT_DIR=""
if [[ -n "${BASH_SOURCE[0]:-}" && -f "${BASH_SOURCE[0]}" ]]; then SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; fi

if ! command -v node >/dev/null 2>&1; then
  echo "The village needs Node.js, a small free program. Get it from https://nodejs.org (choose LTS), then run this again." >&2
  exit 1
fi
if [[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -lt 20 ]]; then
  echo "Your Node.js is too old ($(node -v)). Get the newest one from https://nodejs.org (choose LTS), then run this again." >&2
  exit 1
fi

if [[ "${DRY_RUN}" -eq 1 ]]; then
  echo "[dry-run] Would install '${PLUGIN_NAME}' for platform '${PLATFORM}'"
  exit 0
fi
if [[ "${PLATFORM}" != "claude" && ! -f "${SCRIPT_DIR}/platforms/universal/company/SKILL.md" ]]; then
  echo "For ${PLATFORM}, download the whole project first: git clone https://github.com/${REPO}.git" >&2
  exit 1
fi

merge_mcp_json() {
  local target_file="$1"
  local mcp_script="$2"
  node -e '
const fs = require("fs");
const path = require("path");
const [cfgPath, mcpPath] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) {
  try { cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch { cfg = {}; }
}
if (!cfg || typeof cfg !== "object") cfg = {};
if (!cfg.mcpServers || typeof cfg.mcpServers !== "object") cfg.mcpServers = {};
cfg.mcpServers["company-office"] = { command: "node", args: [mcpPath] };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
' "${target_file}" "${mcp_script}"
}

copy_clean_repo() {
  local dest="$1"
  mkdir -p "$(dirname "${dest}")"
  rm -rf "${dest}"
  mkdir -p "${dest}"
  cp -R "${SCRIPT_DIR}/." "${dest}/"
  rm -rf "${dest}/.git" "${dest}/node_modules" "${dest}/dist"
  # these apps use the older office; the village skill is for Claude Code
  rm -rf "${dest}/skills/${PLUGIN_NAME}" "${dest}/hooks" "${dest}/.mcp.json" "${dest}/agents"
  cp -R "${SCRIPT_DIR}/platforms/universal/${PLUGIN_NAME}" "${dest}/skills/${PLUGIN_NAME}"
  chmod +x "${dest}/scripts/hook-ingest.mjs" "${dest}/mcp/company-mcp.mjs" "${dest}/install.sh" 2>/dev/null || true
}

install_antigravity() {
  local target_dir="${HOME}/.gemini/config/plugins/${PLUGIN_NAME}"
  local config_file="${HOME}/.gemini/config/config.json"
  copy_clean_repo "${target_dir}"
  node -e '
const fs = require("fs");
const path = require("path");
const [cfgPath, pluginName] = process.argv.slice(1);
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) {
  try { cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch { cfg = {}; }
}
if (!cfg || typeof cfg !== "object") cfg = {};
if (!cfg.plugins || typeof cfg.plugins !== "object") cfg.plugins = {};
cfg.plugins[pluginName] = { ...(cfg.plugins[pluginName] || {}), enabled: true };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
' "${config_file}" "${PLUGIN_NAME}"
  if command -v agy >/dev/null 2>&1; then
    agy plugin install "${target_dir}" || true
  fi
  echo "  [✓] Antigravity plugin -> ${target_dir}"
}

install_claude() {
  if ! command -v claude >/dev/null 2>&1; then
    echo "Claude Code is not on this computer yet. Get it from https://claude.com/claude-code, sign in once, then run this again." >&2
    return 1
  fi
  # version 2 of this skill was copied by hand. Two /company skills would confuse everybody, so set it aside.
  local old="${HOME}/.claude/skills/${PLUGIN_NAME}"
  if [[ -f "${old}/references/roles.md" ]]; then
    mkdir -p "${HOME}/.claude/company-old"
    mv "${old}" "${HOME}/.claude/company-old/skill-$(date +%Y%m%d%H%M%S)"
    claude mcp remove company-office -s user >/dev/null 2>&1 || true
    echo "  The old version was moved to ~/.claude/company-old"
  fi
  local source="${REPO}"
  if [[ -n "${SCRIPT_DIR}" && -f "${SCRIPT_DIR}/.claude-plugin/marketplace.json" ]]; then source="${SCRIPT_DIR}"; fi
  claude plugin marketplace add "${source}"
  claude plugin install "${PLUGIN_NAME}@company-village"
}

install_cursor() {
  local plugin_dir="${HOME}/.cursor/plugins/${PLUGIN_NAME}"
  copy_clean_repo "${plugin_dir}"
  mkdir -p "${HOME}/.cursor/rules"
  cp "${SCRIPT_DIR}/.cursor/rules/company.mdc" "${HOME}/.cursor/rules/company.mdc"
  merge_mcp_json "${HOME}/.cursor/mcp.json" "${plugin_dir}/mcp/company-mcp.mjs"
  echo "  [✓] Cursor rules + MCP -> ~/.cursor/rules/company.mdc"
}

install_windsurf() {
  local plugin_dir="${HOME}/.codeium/windsurf/plugins/${PLUGIN_NAME}"
  copy_clean_repo "${plugin_dir}"
  mkdir -p "${HOME}/.codeium/windsurf/memories"
  cp "${SCRIPT_DIR}/.windsurf/rules/company.md" "${HOME}/.codeium/windsurf/memories/company.md"
  merge_mcp_json "${HOME}/.codeium/windsurf/mcp_config.json" "${plugin_dir}/mcp/company-mcp.mjs"
  echo "  [✓] Windsurf rules + MCP -> ~/.codeium/windsurf/memories/company.md"
}

install_codex() {
  local skill_dir="${HOME}/.codex/skills/${PLUGIN_NAME}"
  mkdir -p "${HOME}/.codex/skills"
  rm -rf "${skill_dir}"
  cp -R "${SCRIPT_DIR}/platforms/universal/${PLUGIN_NAME}" "${skill_dir}"
  cp "${SCRIPT_DIR}/AGENTS.md" "${skill_dir}/AGENTS.md"
  echo "  [✓] OpenAI Codex skill -> ${skill_dir}"
}

case "${PLATFORM}" in
  antigravity) install_antigravity ;;
  claude) install_claude ;;
  cursor) install_cursor ;;
  windsurf) install_windsurf ;;
  codex) install_codex ;;
  all)
    install_antigravity
    install_claude
    install_cursor
    install_windsurf
    install_codex
    ;;
  *)
    echo "Unknown platform '${PLATFORM}'. Choose: antigravity|claude|cursor|windsurf|codex|all" >&2
    exit 1
    ;;
esac

echo ""
if [[ "${PLATFORM}" == "claude" || "${PLATFORM}" == "all" ]]; then
  echo "Done. Open your project folder, start Claude Code by typing: claude"
  echo "Then type: /company:company"
else
  echo "Done. Start a new chat and type: /company <your idea>"
fi
