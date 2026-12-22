---
name: company
description: >-
  Launch and run the Studio Ghibli 3D multi-department company campus via `/company`.
  Runs a smart Grill-Me pre-flight staffing interview across 4 default departments
  (Software Development HQ with shared PM & PO, UI/UX Design Studio, Game Development
  Studio, Video Development Studio) plus optional Security/Partner buildings, then
  orchestrates the chosen crew live across Antigravity, Claude, Cursor, Windsurf,
  or Codex/ChatGPT using the 12-tool `company-office` MCP server.
---

# `/company` — 4-Department 3D Swarm Campus Orchestrator (v2.0)

Use this skill whenever the user invokes **`/company`**, wants to run a project with a full software/UI-UX/game/video company team, or wants to manage, grill, staff, and inspect agents inside the Studio Ghibli 3D campus.

## Tools Available (12 MCP Tools)

The `company-office` MCP server works locally over **stdio** (`mcp/company-mcp.mjs`) or remotely over **Streamable HTTP (`/mcp`) / SSE (`/sse`)**:
- `company_open_office`: Ensures the 3D Campus server is running and returns the live URL & stats.
- `company_recommend_staffing`: Runs the Smart Grill-Me Staffing Advisor for any project brief (`goal`, `projectType`, `deliverables`, `scope`, `budget`, `leadership`).
- `company_apply_staffing`: Applies an approved staffing checklist live — opens/closes department buildings, hires/fires agents with usage archival, adjusts model tiers, and syncs War Room Kanban stories.
- `company_sync_plan`: Updates mission, phase, and Kanban columns (`backlog`, `in_progress`, `qa`, `done`).
- `company_update_agent`: Moves a character (`desk`, `war_room`, `lounge`, `handoff`), sets status, active file, spoken summary, and live monitor lines.
- `company_poll_direct_messages`: Reads queued 1-on-1 private desk directives (`agent_id` or `"*"`).
- `company_reply_direct_message`: Sends a real agent reply back to the user's private 1-on-1 desk chat.
- `company_get_office_snapshot`: Reads active buildings, agents, stories, and pending inbox counts.
- `company_hire_agent`: Deploys a new agent onto a free desk in any building.
- `company_fire_agent`: Dismisses an agent while archiving final token & USD usage into the ledger.
- `company_create_building`: Constructs a building on one of the 6 campus plots (`ui_ux_agency`, `game_dev_studio`, `video_dev_studio`, `security_firm`, `marketing_studio`, `ai_research_lab`, `devops_ops`, `custom`).
- `company_get_usage_report`: Returns per-agent and per-building tokens, tool calls, zero-token idle time, and estimated USD cost.

Read [references/roles.md](./references/roles.md) for tailored role briefs covering Software HQ, UI/UX, Game Dev, and Video Dev.

## 4 Default Campus Departments (6 Plots, ≤ 20 Agents)
1. **Software Development HQ** (Plot 0): **Shared Product Manager (`pm` Elena)** & **Product Owner (`po` Maya)** coordinating every active department, plus `architect` (Marcus), `frontend-dev` (Leo), `backend-dev` (Devon), and `qa-verifier` (Nora).
2. **UI/UX Design Studio** (Plot 1): `designer` (Sora), `kiki` (Brand & Visual Designer), `chihiro` (Motion & Prototype Designer).
3. **Game Development Studio** (Plot 2): `game-designer` (Haku), `gameplay-dev` (Pazu), `game-artist` (Mei).
4. **Video Development Studio** (Plot 3): `video-director` (Howl), `vfx-editor` (Sophie), `sound-producer` (Fio).
5. **Plots 4 & 5**: Open plots reserved for optional departments (e.g., Security Observatory, Growth Cottage, AI Research Lab, DevOps Station, Custom).

---

## Phase 0: Mandatory Smart Grill-Me Staffing Interview (BEFORE Spawning)

Before hiring/spawning agents or modifying code, **always** interview the user briefly so you don't waste tokens on unused departments:
1. Ask concise multiple-choice questions (using `ask_question` when available, or compact numbered options in Claude/Cursor/Codex):
   - **Project type & goal**: Software/Web App, Game Project, Video/Motion Production, UI/UX & Brand System, or Full Multi-Department Launch?
   - **Deliverables**: Web/App UI, Backend APIs, UI/UX Design System, Playable Game Loop, 3D Art & Levels, Promo/Demo Video, Sound & Post-Production, Security Audit?
   - **Scope & budget**: Fast MVP vs Production vs Flagship; Lean (`Hydrogen`/`Helium`) vs Balanced (`Neon` leads) vs Full Powerhouse (`Neon`/`Carbon`)?
   - **Leadership**: Shared PM & PO in HQ (default recommended), Extra Dept Producers, or Minimal Leadership?
2. Call `company_recommend_staffing` (if MCP is connected) with the answers.
3. Present an **editable staffing plan table** showing:
   - Active vs paused departments,
   - Each recommended agent (role, building, model tier, reason),
   - Estimated cost tier and tailored Kanban stories.
4. Once the user confirms or adjusts checkboxes/roles, call `company_apply_staffing` (plus `company_open_office` if not already open) to apply the exact team live to the 3D campus.

---

## Wave Execution (Cross-Platform)

- **Antigravity**: Use native `swarm` (`title`, `add`, `status`, `model`, `kill`) mirroring active campus agents (≤ 20 total). Use `workspace: "share"` when supported for parallel disjoint edits; otherwise `workspace: "inherit"`.
- **Claude Code**: Use subagents / Task tool (or Agent Teams) with strictly disjoint file ownership matching the approved department roster.
- **Cursor / Windsurf / OpenAI Codex / ChatGPT**: Execute the same wave order (Wave 1 Spec -> Wave 2 Parallel/Sequential Dept Build -> Wave 3 QA Sign-Off) while updating agent statuses via `company-office` MCP.

### Wave 1 — War Room Spec & Backlog (`pm`, `po`, `architect` + Dept Leads)
- Move leadership (`pm`, `po`, `architect`, plus active dept leads like `designer`, `game-designer`, `video-director`) to `war_room`.
- Lock scope, acceptance criteria (`S1..Sn`), and disjoint file ownership; sync via `company_sync_plan`.
- Park idle `pm`/`po` in `waiting` (Espresso Lounge = zero token burn).

### Wave 2 — Department Execution
- Dispatch only approved specialists with disjoint file paths.
- Update live monitor lines and `activeFile` via `company_update_agent`.
- Poll `company_poll_direct_messages` before completing a slice and answer user desk messages via `company_reply_direct_message`.

### Wave 3 — QA & Sign-Off (`qa-verifier`)
- Run real tests, builds, lints, and UI/asset verification against every PO acceptance criterion.
- Route defects back to the owning specialist, re-verify until green, mark stories `done`, and park finished agents in `waiting`.

## Cost & Hygiene Guardrails
- Keep idle agents in `waiting` (zero token cost) instead of killing and re-spawning them mid-sprint.
- Never invent user preferences or drop error output; surface real blockers immediately.
- Use `company_get_usage_report` whenever the user asks about token consumption or estimated spend.
