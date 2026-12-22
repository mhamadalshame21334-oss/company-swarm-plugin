#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=0
PLATFORM="antigravity"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --platform)
      PLATFORM="${2:-antigravity}"
      shift 2
      ;;
    --platform=*)
      PLATFORM="${1#*=}"
      shift
      ;;
    -h|--help)
      echo "Usage: ./install.sh [--platform antigravity|claude|cursor|windsurf|codex|all] [--dry-run]"
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_NAME="company"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js (>=20) is required. Install Node.js and re-run." >&2
  exit 1
fi

echo "==> Installing '${PLUGIN_NAME}' v2.0.0 (platform: ${PLATFORM})"
echo "    Source: ${SCRIPT_DIR}"
echo "    Node.js: $(node -v)"

if [[ "${DRY_RUN}" -eq 1 ]]; then
  echo "[dry-run] Would install '${PLUGIN_NAME}' for platform '${PLATFORM}'"
  exit 0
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
    agy plugin install "${SCRIPT_DIR}" || true
  fi
  echo "  [✓] Antigravity plugin -> ${target_dir}"
}

install_claude() {
  local plugin_dir="${HOME}/.claude/plugins/${PLUGIN_NAME}"
  local skill_dir="${HOME}/.claude/skills/${PLUGIN_NAME}"
  local mcp_script="${plugin_dir}/mcp/company-mcp.mjs"
  copy_clean_repo "${plugin_dir}"
  mkdir -p "${HOME}/.claude/skills"
  rm -rf "${skill_dir}"
  cp -R "${SCRIPT_DIR}/skills/${PLUGIN_NAME}" "${skill_dir}"
  merge_mcp_json "${HOME}/.claude.json" "${mcp_script}"
  if [[ "$(uname -s)" == "Darwin" ]]; then
    merge_mcp_json "${HOME}/Library/Application Support/Claude/claude_desktop_config.json" "${mcp_script}"
  else
    merge_mcp_json "${HOME}/.config/Claude/claude_desktop_config.json" "${mcp_script}"
  fi
  echo "  [✓] Claude Code + Desktop -> ${skill_dir} & MCP config"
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
  cp -R "${SCRIPT_DIR}/skills/${PLUGIN_NAME}" "${skill_dir}"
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
echo "[install] Done! Start a new session and run: /company <your project goal>"
