# Company village: notes for working on this repository

- The product is the Claude Code plugin `company` in the marketplace `company-village`. People start it with `/company:company`, which follows `skills/company/SKILL.md`.
- The people who use it may know nothing about code. Everything they read is short, in simple words, and in both English and Arabic (`public/village/words.js`, `public/site/site.js`, `README.md`). Change both languages together, and check the right to left layout.
- No API keys, no sign in, no stored credentials. All AI work happens in the user's own Claude Code session on their own plan.
- The village shows only what really happened. Never add made up numbers. Practice data lives only in `public/village/demo.js`.
- Claude writes the plan before Start (`village_propose`), with the smallest team that does it well (`public/village/team.js`). Nothing is made before Start.
- `server/village/risk.mjs` reads commands for Ask me first, `saves.mjs` keeps the save points for Undo in its own git store and never touches the project's git. The skill must work for any kind of project, not one engine or tool.
- State is kept per project in `.company/`. The server in `server/village` answers only the user's own computer.
- `server/office-server.mjs`, `mcp/company-mcp.mjs`, `platforms/` and `public/campus.html` are the older office for other apps. `AGENTS.md` describes them.
- `pixels/` is a second, much smaller plugin in the same marketplace (`/pixels:pixels`): it only shows the user's Claude projects, coordinator, threads and helpers as pixel people. `hooks/watch.mjs` writes one note per Claude without a model, `page/` draws them both on the user's computer (`serve.mjs`) and in a Claude project (an artifact that reads the project's files). Never keep commands or file contents in a note, and keep the skill cheap: watching must not use the plan.
- Run `npm test` before you finish. After a change to the server, the hooks or the skill, also run `node tests/practice/real.mjs <new folder> --stand-in`: a whole practice project in the real Claude Code program, with a script instead of the model. Without `--stand-in` it uses the person's own plan, so ask first.
