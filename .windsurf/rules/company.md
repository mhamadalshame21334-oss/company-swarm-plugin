# Windsurf Rule — Company 3D Swarm Campus (`/company`)

When the user invokes `/company` or wants a structured multi-department team (Software Dev HQ with shared PM & PO, UI/UX Design Studio, Game Dev Studio, Video Dev Studio):
1. Follow `platforms/universal/company/SKILL.md` and `platforms/universal/company/references/roles.md`.
2. Run the **Smart Grill-Me** interview first (project type, deliverables, scope, budget, leadership) and show an editable staffing plan.
3. If `company-office` MCP is connected (`./mcp/company-mcp.mjs` or Remote Cloud `/mcp`), call `company_recommend_staffing` and `company_apply_staffing`, then keep statuses synced through `company_update_agent` and `company_sync_plan`.
