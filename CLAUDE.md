# Company village: notes for working on this repository

- The product is the Claude Code plugin `company` in the marketplace `company-village`. People start it with `/company:company`, which follows `skills/company/SKILL.md`.
- The people who use it may know nothing about code. Everything they read is short, in simple words, and in both English and Arabic (`public/village/words.js`, `public/site/site.js`, `README.md`). Change both languages together, and check the right to left layout.
- No API keys, no sign in, no stored credentials. All AI work happens in the user's own Claude Code session on their own plan.
- The village shows only what really happened. Never add made up numbers. Practice data lives only in `public/village/demo.js`.
- State is kept per project in `.company/`. The server in `server/village` answers only the user's own computer.
- `server/office-server.mjs`, `mcp/company-mcp.mjs`, `platforms/` and `public/campus.html` are the older office for other apps. `AGENTS.md` describes them.
- Run `npm test` before you finish.
