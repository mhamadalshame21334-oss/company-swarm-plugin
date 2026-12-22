# Company 3D Swarm Campus — Claude Code & Claude Desktop Guide

When the user invokes **`/company`** or asks to build a project with a full multi-department AI company:
1. Follow `skills/company/SKILL.md` and `skills/company/references/roles.md`.
2. **Phase 0 (Smart Grill-Me)**: Always interview the user first (project type, deliverables, scope/budget, leadership mode), call `company_recommend_staffing`, present an editable staffing plan across the 4 default departments (**Software Dev HQ** with shared PM & PO, **UI/UX Design Studio**, **Game Dev Studio**, **Video Dev Studio**), and apply it via `company_apply_staffing` after confirmation.
3. Dispatch only approved agents using Claude Code subagents/Task tool with **strictly disjoint file ownership**.
4. Mirror progress on the 3D campus via the 12-tool `company-office` MCP server (`stdio` or Remote Cloud `/mcp` / `/sse`), answer queued 1-on-1 desk messages, and run QA verification before finishing.
