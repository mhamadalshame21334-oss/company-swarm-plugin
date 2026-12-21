#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=0
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_NAME="company"
TARGET_DIR="${HOME}/.gemini/config/plugins/${PLUGIN_NAME}"
CONFIG_FILE="${HOME}/.gemini/config/config.json"

echo "==> Installing '${PLUGIN_NAME}' Antigravity Plugin"
echo "    Source: ${SCRIPT_DIR}"
echo "    Target: ${TARGET_DIR}"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js (>=20) is required. Install Node.js and re-run." >&2
  exit 1
fi

NODE_VER="$(node -v)"
echo "    Node.js: ${NODE_VER}"

if [[ "${DRY_RUN}" -eq 1 ]]; then
  echo "[dry-run] Would copy plugin to ${TARGET_DIR} and enable '${PLUGIN_NAME}' in ${CONFIG_FILE}"
  exit 0
fi

mkdir -p "$(dirname "${TARGET_DIR}")"
rm -rf "${TARGET_DIR}"
mkdir -p "${TARGET_DIR}"

# Copy plugin contents excluding .git and node_modules
cp -R "${SCRIPT_DIR}/." "${TARGET_DIR}/"
rm -rf "${TARGET_DIR}/.git" "${TARGET_DIR}/node_modules"

chmod +x "${TARGET_DIR}/scripts/hook-ingest.mjs" "${TARGET_DIR}/mcp/company-mcp.mjs" "${TARGET_DIR}/install.sh" 2>/dev/null || true

# Safely merge plugins.company.enabled = true into config.json
node -e '
const fs = require("fs");
const path = require("path");
const cfgPath = process.argv[1];
const pluginName = process.argv[2];
fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
let cfg = {};
if (fs.existsSync(cfgPath)) {
  try { cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8")); } catch { cfg = {}; }
}
if (!cfg || typeof cfg !== "object") cfg = {};
if (!cfg.plugins || typeof cfg.plugins !== "object") cfg.plugins = {};
cfg.plugins[pluginName] = { ...(cfg.plugins[pluginName] || {}), enabled: true };
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
' "${CONFIG_FILE}" "${PLUGIN_NAME}"

# Also register via agy CLI if present on PATH
if command -v agy >/dev/null 2>&1; then
  echo "==> Registering via agy plugin install..."
  agy plugin install "${SCRIPT_DIR}" || true
fi

echo ""
echo "[install] Successfully installed & enabled '${PLUGIN_NAME}' plugin!"
echo "    Config: ${CONFIG_FILE}"
echo "    Restart Antigravity (or start a new chat) and run: /company <your project goal>"
echo "    To preview the 3D Office directly: node \"${TARGET_DIR}/server/office-server.mjs\""
