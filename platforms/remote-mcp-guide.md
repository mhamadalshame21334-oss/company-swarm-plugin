# Remote Cloud MCP & Multi-Platform Guide (v2.0.0)

Host the **Company 3D Swarm Campus** server (`server/office-server.mjs`) on any Node 22 or Docker host (Render, Railway, Fly.io, VPS) to connect web-based AI platforms and remote IDEs to all **12 MCP tools** over HTTPS.

## 1. Deploy with Optional Bearer Auth

### Render (1-Click Blueprint)
Use the included `render.yaml`:
- Set `COMPANY_MCP_TOKEN` to a strong random secret in Render's Environment tab (optional for local dev; **required** for public deployments).
- Health check: `GET /api/health`

### Docker (Any Cloud)
```bash
docker build -t company-office .
docker run -p 8080:8080 -e COMPANY_MCP_TOKEN="YOUR_SECRET_TOKEN" company-office
```

## 2. Endpoints (All 12 Tools)
- **Streamable HTTP MCP**: `POST https://YOUR-DOMAIN/mcp`
  - Header: `Authorization: Bearer YOUR_SECRET_TOKEN`
  - Discovery info: `GET https://YOUR-DOMAIN/mcp`
- **Legacy SSE MCP**: `GET https://YOUR-DOMAIN/sse?token=YOUR_SECRET_TOKEN`
  - Posts follow-up RPCs to `/messages?sessionId=<id>&token=YOUR_SECRET_TOKEN`

## 3. Connect Each Platform
- **Antigravity**: Run `./install.sh --platform antigravity` (or `.\install.ps1 -Platform antigravity`), then `/company <goal>`.
- **Claude Code**: Run `./install.sh --platform claude` or add the repo via `/plugin marketplace add https://github.com/mhamadalshame21334-oss/company-swarm-plugin`.
- **Claude Desktop**: Merge `platforms/claude-desktop-config.json` into your `claude_desktop_config.json` (or connect to your Remote `/sse` / `/mcp` connector URL).
- **Cursor**: Run `./install.sh --platform cursor` (copies `.cursor/rules/company.mdc` and merges `~/.cursor/mcp.json`).
- **Windsurf**: Run `./install.sh --platform windsurf` (copies rule memory and merges `~/.codeium/windsurf/mcp_config.json`).
- **OpenAI Codex / ChatGPT**: Run `./install.sh --platform codex`, or drop `AGENTS.md` + `platforms/universal/company/SKILL.md` into your ChatGPT Project / custom GPT.
