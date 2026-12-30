# Company: notes for working on this repository

- The product is the Claude Code plugin `company` in the marketplace `company-village`. People start it with `/company:company`, which follows `skills/company/SKILL.md`.
- The people who use it may know nothing about code. Everything they read is short, in simple words, and in both English and Arabic (`public/village/words.js`, `public/site/site.js`, `README.md`). Change both languages together, and check the right to left layout.
- No API keys, no sign in, no stored credentials. All AI work happens in the user's own Claude Code session on their own plan.
- Every project is one company with its own building, floors are departments (`public/village/structure.js`: people, structures, model rules, cables). Projects share nothing: state stays in each `.company/`, and each project writes only its own card in the shared `companies` folder (`server/village/companies.mjs`).
- No people on screen who are not real agents. One project per company.
- The page shows only what really happened. Never add made up numbers. Practice data lives only in `public/village/demo.js`.
- Order of a new project: structure, people and their AI, then the idea and the questions, then the plan (`village_propose`), then Start. Nothing is made before Start. The plugin itself refuses a plan or a worker that breaks the user's picks or wastes the strongest model.
- In a Claude project thread the skill is only a helper and a viewer (`skills/company/online.md`). `scripts/pack-online.mjs` packs the page for claude.ai.
- `server/village/risk.mjs` reads commands for Ask me first, `saves.mjs` keeps the save points for Undo in its own git store and never touches the project's git. The skill must work for any kind of project, not one engine or tool.
- State is kept per project in `.company/`. The server in `server/village` answers only the user's own computer.
- `server/office-server.mjs`, `mcp/company-mcp.mjs`, `platforms/` and `public/campus.html` are the older office for other apps. `AGENTS.md` describes them.
- Run `npm test` before you finish. After a change to the server, the hooks or the skill, also run `node tests/practice/real.mjs <new folder> --stand-in`: a whole practice project in the real Claude Code program, with a script instead of the model. Without `--stand-in` it uses the person's own plan, so ask first.
