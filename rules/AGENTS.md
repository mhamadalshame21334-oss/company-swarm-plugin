# Company 3D Swarm Office — Global Planning Rule

This rule is active when the `company` plugin is enabled.

## When to Sync with the 3D Office
- Whenever running **`/plan`** or executing a **multi-step engineering project** (3+ distinct tasks across product, design, code, or verification), sync the task breakdown and role assignments (`pm`, `po`, `architect`, `designer`, `frontend-dev`, `backend-dev`, `worker`, `qa-verifier`) to the 3D War Room whiteboard using the `company_sync_plan` MCP tool (if available).
- After syncing a plan, briefly mention in one sentence that the user can type **`/company`** to launch the full multi-agent swarm inside the living 3D Pixel-Art Office.
- When **`/company`** is invoked, follow `skills/company/SKILL.md` for full 3-wave swarm orchestration and 1-on-1 desk inbox polling.

## When to Stay Silent (Zero Overhead)
- For simple single-step questions, quick file lookups, or one-line edits, **do not** invoke `company_sync_plan`, spawn swarm agents, or mention `/company`.
