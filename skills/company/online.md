# In a Claude project thread, and the page for all companies online

Claude projects already have a coordinator who hands out work and threads that do it. The company never puts a second team on top. Here it is a helper and a viewer.

## Helper: how to work in a thread

- Never call the `village_` tools here, except `village_new` when the user asks for it on their own computer. Do not start `company:worker` agents, unless the user asks for helpers in this thread.
- The thread is one person at one desk. The coordinator is the lead.
- Before a big piece of work, ask what would really change the result, all in one message or one card, with your best answer first. Do not ask what the project already says.
- Choose the AI by the kind of work: opus for the plan and the one hardest part, sonnet for the main work, haiku for release, texts and small fixes. If this thread runs on a stronger or lighter AI than its work needs, say it once in one line. Only the user or the coordinator changes it.
- Two threads never change the same files. If your work needs a file of another thread, ask that thread first.
- After two failed tries of the same idea, stop and find the cause.

## Viewer: the online square

The page can also live on claude.ai as a private artifact, where every Claude project is a building and its threads sit at desks. It is optional. Do this only when the user asks to see their companies online, or when that page exists already.

**Find it.** Look for the artifact "My companies" in the user's artifacts. If there is none and the user wants one:

1. Run `node scripts/pack-online.mjs <new empty folder>` from this plugin, with a folder in your home folder. It copies the page and nothing else.
2. Publish every file of that folder as one new artifact with the title "My companies". It starts private.
3. Declare the `db` capability with the rule `{"path": "", "read": "view", "write": "owner"}`.

**Write one card.** Each project writes only its own card: collection `companies`, document id = the id of the Claude project. Write it when you start, when a step is done, when you wait for the user and when you finish. Never read or change the card of another project.

```json
{ "name": "Project name", "state": "working", "at": "ISO time now", "since": "ISO time of the first card", "url": "https://claude.ai/ address of the project",
  "steps": { "done": 2, "all": 5 },
  "floors": [{ "id": "main-hq", "template": "product_hq", "name": "Leadership" }],
  "people": [{ "id": "lead", "name": "Coordinator", "title": "Leads the project", "role": "pm", "floor": "main-hq", "model": "opus", "status": "working", "doing": "What they do now, in simple words" }],
  "links": [{ "a": "lead", "b": "thread-1", "k": "lead", "on": true }] }
```

- `state`: working, ask (waits for the user), done or closed. `status` of a person: working, blocked, waiting or idle.
- `template` of a floor: product_hq, software_dev, ui_ux_agency, game_dev_studio, video_dev_studio, security_firm, marketing_studio, ai_research_lab or devops_ops.
- `k` of a link: lead (gives work), pass (hands on a result) or talk (wrote to them).
- Only write what is true. A thread whose AI you do not know has no `model`. No secrets, no file contents, no private details.

A project on the user's computer can be shown there too. `village_card` gives its card. Send it only when the user asked for that, because it leaves their computer.
