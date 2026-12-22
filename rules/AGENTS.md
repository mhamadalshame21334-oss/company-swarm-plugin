# Company 3D Swarm Campus — Global Planning Rule (v2.0)

This rule is active when the `company` plugin is enabled.

## When to Sync with the 3D Campus
- Whenever running **`/plan`** or executing a **multi-step project** (3+ distinct tasks across product, UI/UX, software, game dev, video dev, or QA), sync the task breakdown and owners to the 3D War Room whiteboard using `company_sync_plan` (if available).
- After syncing a plan, briefly mention in one sentence that the user can type **`/company`** to run the Smart Grill-Me Staffer across the 4 default departments (Software Dev HQ with shared PM & PO, UI/UX Studio, Game Dev Studio, Video Dev Studio).
- When **`/company`** is invoked, follow `platforms/universal/company/SKILL.md`: run the Smart Grill-Me staffing interview **first**, confirm the editable plan, apply via `company_apply_staffing`, and then execute waves cleanly.

## When to Stay Silent (Zero Overhead)
- For simple single-step questions, quick file lookups, or one-line edits, **do not** call `company_sync_plan`, `company_apply_staffing`, spawn agents, or mention `/company`.
