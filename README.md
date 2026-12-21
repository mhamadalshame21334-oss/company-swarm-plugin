# Company 3D Swarm Office — Antigravity Plugin & `/company` Skill

An installable, cross-platform **Google Antigravity Plugin (`company`)** that bundles the **`/company`** slash-command skill, a global **`/plan`** sync rule, lifecycle telemetry hooks, a local zero-dependency **MCP + WebSocket server**, and a living **HD-2D 3D Voxel-Pixel Office** powered by **Three.js + Ubuntu Blender 4.0 + Nano Banana 3 drop-in support**.

Watch every role in your AI software company collaborate in real time, inspect their live code diffs/terminals/PRD/wireframes on 3D dual monitors, walk into the Glass War Room Kanban whiteboard, and **talk 1-on-1 to any individual agent** directly from their desk.

## Features

- **`/company` Multi-Agent Swarm Orchestrator** (`skills/company/SKILL.md`): Drives Antigravity's native `/swarm` board across 3 structured waves:
  1. **Wave 1 — Glass War Room Planning**: `pm` (Elena), `po` (Maya), `architect` (Marcus), `designer` (Sora)
  2. **Wave 2 — Parallel Department Execution**: `frontend-dev` (Leo), `backend-dev` (Devon), `worker` (Sam), plus elastic overflow hot-desks (`dev-3..dev-14`, up to 20 total workers)
  3. **Wave 3 — QA & Server Rack Lab**: `qa-verifier` (Nora)
- **Living 5-Zone HD-2D 3D Pixel-Art Office**:
  - Glass War Room with clickable live `<canvas>` Kanban whiteboard
  - Product Strategy Pods with sticky-note corkboard
  - UI/UX Design Studio with palette swatch wall
  - Elastic Engineering Floor with dual live-updating 3D monitors & standby overflow desks
  - QA & Server Rack Lab with emerald/amber/crimson pulsing server LEDs
  - Espresso Break Lounge with steaming copper espresso machine, watercooler & zero-token idle lounging
  - **Daylight / Golden Hour / Night Crunch** lighting moods, spinning industrial ceiling fans, floating sunlit dust motes, swaying plants, and toggleable procedural WebAudio mechanical typing FX
- **Dual-Mode 1-on-1 Private Desk Chat**:
  - Click any character (or roster card) to smoothly zoom to their desk, watch them wave, and see their live virtual monitor.
  - **Instant Telemetry Q&A (`<150ms`)**: Ask *"What are you working on?"*, *"Any blockers?"*, or *"Latest diff"* for an immediate grounded first-person reply.
  - **Real Antigravity Agent Inbox**: Send actionable directives (or toggle *Send as Live Swarm Task*) to queue tasks into `pendingDirectives[agentId]`. Agents pick them up with `company_poll_direct_messages` and reply back via `company_reply_direct_message`!
- **Smart Global `/plan` Integration** (`rules/AGENTS.md`): Automatically syncs `/plan` tasks and role owners onto the War Room whiteboard without adding overhead to tiny 1-line questions.
- **Zero Runtime Dependencies**: Vendored Three.js r170 + pure Node.js 22 ESM HTTP/RFC-6455 WebSocket/MCP server — **no `npm install` needed** on Windows, Linux, or macOS!

## Quick Install

### Windows (PowerShell)
```powershell
git clone https://github.com/mhamadalshame21334-oss/company-swarm-plugin.git
cd company-swarm-plugin
.\install.ps1
```

### Ubuntu / Linux / macOS
```bash
git clone https://github.com/mhamadalshame21334-oss/company-swarm-plugin.git
cd company-swarm-plugin
chmod +x install.sh && ./install.sh
```

### Antigravity CLI
```bash
agy plugin install ./company-swarm-plugin
```

Once installed, restart Antigravity (or start a new chat) and run:
```text
/company Build a full-stack task manager app with full team planning and QA
```

To launch the 3D Office UI standalone anytime (with interactive multi-wave **Run Sprint** demo mode):
```bash
node ~/.gemini/config/plugins/company/server/office-server.mjs
# Open http://localhost:4747
```

## Architecture

```text
company-swarm-plugin/
├── plugin.json                     # Antigravity plugin manifest
├── mcp_config.json                 # Local stdio MCP server registration
├── hooks.json                      # Root lifecycle hooks (protojson-safe)
├── rules/AGENTS.md                 # Smart global /plan whiteboard sync rule
├── skills/company/
│   ├── SKILL.md                    # /company slash-command orchestrator
│   └── references/roles.md         # Brief templates for all 8+ roles
├── mcp/company-mcp.mjs             # 6-tool JSON-RPC 2.0 MCP server
├── scripts/
│   ├── hook-ingest.mjs             # Fast lifecycle hook -> HTTP/JSONL bridge
│   └── ubuntu_character_pipeline/  # Free Ubuntu Blender 4.0 + Pillow + Nano Banana pipeline
├── server/
│   ├── office-server.mjs           # Pure Node HTTP + WebSocket server (port 4747)
│   ├── state-store.mjs             # Atomic state, Kanban, chats & directive queues
│   ├── transcript-watcher.mjs      # Live transcript.jsonl swarm & diff tailer
│   ├── chat-responder.mjs          # Dual-mode instant Q&A + directive router
│   ├── demo-choreographer.mjs      # Multi-wave sprint simulation preview
│   └── roles.mjs                   # 8 core + 12 elastic overflow desk map
├── public/                         # Vendored Three.js r170 HD-2D 3D pixel-art HQ
│   ├── assets/models/*.glb         # 9 Blender 4.0 rigged GLBs (7 clips each)
│   ├── assets/portraits/*.png      # Crisp HD-2D pixel-art HUD portraits
│   └── assets/textures/*_uv.png    # Nearest-neighbor pixel UV atlases
├── install.sh / install.ps1        # 1-command cross-platform installers
└── tests/plugin.test.mjs           # Automated manifest, hook, MCP & chat suite
```

## MCP Tools Exposed (`company-office`)

| Tool | Purpose |
| :--- | :--- |
| `company_open_office` | Starts/verifies `office-server.mjs` and returns live URL & stats |
| `company_sync_plan` | Syncs mission, phase, and Kanban stories onto the 3D War Room whiteboard |
| `company_update_agent` | Moves an agent (`desk`, `war_room`, `lounge`), sets status, active file & 3D screen lines |
| `company_poll_direct_messages` | Polls queued 1-on-1 user desk directives for an agent (or `"*"`) |
| `company_reply_direct_message` | Sends a real swarm agent's reply back to the user's private desk chat |
| `company_get_office_snapshot` | Returns compact office roster, stories & pending inbox counts |

## Regenerating Characters (Ubuntu Blender 4.0 + Nano Banana 3)

The 9 shipped `.glb` character rigs (`pm`, `po`, `architect`, `designer`, `frontend-dev`, `backend-dev`, `worker`, `qa-verifier`, `overflow-dev`) each include **7 looping NLA animation clips**: `Idle`, `Walk`, `SitTyping`, `Thinking`, `WhiteboardPoint`, `SipCoffee`, and `WaveTalk`.

To regenerate with **Nano Banana 3** artwork (prompts stored in `scripts/ubuntu_character_pipeline/nanobanana_prompts.json`):
1. Save generated PNGs to `assets/nanobanana/<role>.png` (and `assets/nanobanana/logo.png`).
2. Run the free Ubuntu pipeline:
   ```bash
   sudo apt-get install -y blender python3-numpy python3-pil
   npm run pipeline:images -- --uv
   npm run pipeline:blender
   npm run pipeline:images -- --portraits
   npm run pipeline:verify
   ```

## License

MIT
