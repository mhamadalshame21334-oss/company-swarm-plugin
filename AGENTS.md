# AGENTS.md — Universal Multi-Platform Company Orchestrator (v2.0)

This repository implements **Company 3D Swarm Campus (`company`)**, compatible with **Antigravity**, **Claude Code / Claude Desktop**, **Cursor**, **Windsurf**, and **OpenAI Codex / ChatGPT**.

## How to Run `/company` on Any AI Platform
1. Read `platforms/universal/company/SKILL.md` and `platforms/universal/company/references/roles.md`.
2. Start with **Phase 0 — Smart Grill-Me Staffing Interview**: ask concise choices for project type (`software`, `game`, `video`, `design`, `full_launch`), deliverables, scope (`mvp`/`production`/`flagship`), budget (`lean`/`balanced`/`full`), and leadership (`shared_hq`/`dept_leads`/`minimal`).
3. Map staffing across the **4 default departments**:
   - **Software Development HQ** (Plot 0): shared `pm` (Elena), shared `po` (Maya), `architect` (Marcus), `frontend-dev` (Leo), `backend-dev` (Devon), `qa-verifier` (Nora)
   - **UI/UX Design Studio** (Plot 1): `designer` (Sora), `kiki`, `chihiro`
   - **Game Development Studio** (Plot 2): `game-designer` (Haku), `gameplay-dev` (Pazu), `game-artist` (Mei)
   - **Video Development Studio** (Plot 3): `video-director` (Howl), `vfx-editor` (Sophie), `sound-producer` (Fio)
4. If the `company-office` MCP server is connected (stdio or Remote Cloud `/mcp` / `/sse`), call `company_recommend_staffing` -> confirm with user -> `company_apply_staffing`, then sync wave updates via `company_update_agent` and `company_sync_plan`.
5. Keep file ownership strictly disjoint across parallel agents and run tests before marking stories done.
