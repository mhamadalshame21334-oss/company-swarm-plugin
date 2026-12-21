---
name: company
description: >-
  Launch and run the full Company 3D Swarm Office inside any project via `/company`.
  Orchestrates an 8-role company hierarchy (Product Manager, Product Owner, Architect,
  UI/UX Designer, Frontend Dev, Backend Dev, General Worker, QA Verifier) plus elastic
  overflow workers (up to 20 total) using Antigravity's native `swarm` tool, mirrored
  live inside the interactive HD-2D 3D pixel-art office with clickable live monitors,
  War Room Kanban whiteboard, and dual-mode 1-on-1 private desk chat.
---

# `/company` — 3D Pixel-Art Swarm Office Orchestrator

Use this skill whenever the user invokes **`/company`**, asks to run a project with a full software company team, or wants to watch and talk to their multi-agent team inside the 3D pixel-art office.

## Prerequisites & Tools

This skill orchestrates two tool families together:
1. **Antigravity Native `swarm` tool**: Explicitly authorized by this skill to manage the shared board (`title`, `add`, `status`, `model`, `kill`). Always keep total live workers ≤ 20.
2. **`company-office` MCP tools** (provided by this plugin):
   - `company_open_office`: Ensures the 3D Office HTTP/WebSocket server (`http://localhost:4747`) is running and returns the live URL & active snapshot.
   - `company_sync_plan`: Updates the active mission, phase, and War Room Kanban columns (`backlog`, `in_progress`, `qa`, `done`).
   - `company_update_agent`: Moves a character between zones (`desk`, `war_room`, `lounge`, `handoff`), sets status (`working`, `thinking`, `war_room`, `handoff`, `waiting`, `error`), spoken first-person status, active file, and live 3D monitor contents.
   - `company_poll_direct_messages`: Reads queued 1-on-1 private desk instructions the user typed directly to any agent in the 3D office.
   - `company_reply_direct_message`: Sends a real agent's completed response back to the user's private 1-on-1 desk chat thread.
   - `company_get_office_snapshot`: Reads the compact current office roster, companies, stories, and pending inbox count.
   - `company_hire_agent`: Deploys a new agent onto a free desk inside Main Product HQ or any third-party company building.
   - `company_fire_agent`: Dismisses an agent while archiving their final token & cost usage into the ledger.
   - `company_create_building`: Constructs a new company building on the 3D city-block campus (`ui_ux_agency`, `security_firm`, `marketing_studio`, `ai_research_lab`, `devops_ops`, or `custom`).
   - `company_get_usage_report`: Returns per-agent and per-building token usage, tool calls, zero-token idle time, and estimated USD cost.

Read [references/roles.md](./references/roles.md) for tailored system briefs and acceptance templates for every company role.

## 3-Wave Company Execution Protocol

### Phase 0: Boot the 3D Office & Sync Mission
1. Call `company_open_office` to start/confirm the local 3D Office server.
   - If running in a remote session that supports `.url.json` preview cards, create a user-facing URL bookmark pointing to `http://localhost:4747` (`Company 3D Swarm Office.url.json`).
2. Call `swarm(action="title", title="<Concise Project Title>")`.
3. Call `company_sync_plan` with initial project metadata (`name`, `mission`, `phase: "Wave 1: War Room Planning"`) and initial `backlog` cards.
4. Move leadership characters (`pm`, `po`, `architect`, `designer`) into `war_room` via `company_update_agent`.

### Wave 1: Glass War Room Discovery & Spec (`pm`, `po`, `architect`, `designer`)
Spawn the leadership crew on the `/swarm` board (only the roles needed for the task, defaulting to all 4 for full product builds):
- `pm` (Product Manager): Defines mission scope, core user goals, non-goals, and success metrics.
- `po` (Product Owner): Turns scope into prioritized user stories with concrete, testable acceptance criteria (`S1`, `S2`, ...).
- `architect` (Tech Lead / Architect): Defines file/module boundaries, API contracts, data flow, and verifies zero conflicting edits.
- `designer` (UI/UX Designer): Defines color palette, typography, spacing, micro-animations, and responsive layout spec (skip only for pure backend/CLI tasks).

Once Wave 1 posts specs on the shared board:
- Call `company_sync_plan` with the finalized Kanban stories mapped to owners (`backlog` / `in_progress`).
- Transition `pm` and `po` to `waiting` (they automatically walk to the **Espresso Lounge** and consume **zero tokens** while idle!).

### Wave 2: Parallel Department Execution (`frontend-dev`, `backend-dev`, `worker` + Elastic `dev-3..N`)
Spawn builders with **strictly disjoint file ownership**:
- Use `workspace: "share"` when the environment supports shared git worktrees for concurrent edits; otherwise fall back cleanly to `workspace: "inherit"` and ensure zero overlapping file paths.
- For broad tasks across many independent modules, scale horizontally with elastic overflow workers (`dev-3`, `dev-4`, ... up to the 20-worker cap). They automatically light up standby hot-desks on the 3D Engineering Floor!
- Every worker brief must instruct them to:
  1. Call `company_update_agent` at start/key milestones with their real `activeFile` and monitor diff/code/terminal snippet.
  2. Call `company_poll_direct_messages` before finishing, execute any direct user instruction sent to their desk, and reply with `company_reply_direct_message`.
  3. `@mention` `qa-verifier` on the board when their deliverable is ready to test.

### Wave 3: QA Lab Verification (`qa-verifier`) & Final Sign-Off
1. Spawn `qa-verifier` (moves to QA & Server Rack Lab).
2. `qa-verifier` runs real tests, builds, lints, or live UI verification against **every PO acceptance criterion**.
3. If bugs are found, `@mention` the responsible dev (`@frontend-dev`, `@backend-dev`, etc.) to fix and re-verify.
4. Once green, call `company_sync_plan` moving stories to `done`, update server rack health, transition finished agents to `waiting` (Espresso Lounge — zero token cost), and present a crisp executive summary to the user.

## 1-on-1 Private Desk Inbox Protocol
Whenever the coordinator wakes up between waves (or receives a user follow-up), call `company_poll_direct_messages(agent_id="*")`:
- If a pending directive exists for an agent (e.g., `frontend-dev`), post an `@frontend-dev` message on the `/swarm` board (or handle it directly if coordinator-owned) with the user's exact request.
- Once executed, call `company_reply_direct_message(agent_id, directive_id, reply)` so the user's private desk chat displays `✅ Executed by Swarm Agent` alongside the real reply.

## Cost & Hygiene Guardrails
- Keep idle agents in `waiting` (zero token cost in the Espresso Lounge) instead of killing and re-spawning them mid-project.
- Only call `swarm(action="kill")` for elastic overflow workers once their slice is landed and verified.
- Never invent user preferences or drop error outputs; escalate genuine blockers immediately to the user.
