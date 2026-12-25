---
name: pixels
description: Shows the user's running Claude projects, coordinator, threads and agents as pixel art people, and what each one is doing now. Use when the user types /pixels or asks to see who is working in the pixel office.
---

# Pixels

Open the page, give the link, stop. The page follows the work by itself through hooks, so do not watch, poll, schedule checks, start agents or explain how it works. Reply in the user's language, in simple words.

## On the user's computer

When there is no `/mnt/project-files/` folder, run this and give the link it prints, in one line:

`node "${CLAUDE_PLUGIN_ROOT}/serve.mjs"`

It shows every Claude Code on this computer. In a cloud session outside a project the user cannot open that link: say that `/pixels` works in a Claude project or on their own computer.

## In a Claude project

1. If you are the coordinator (you answer in the project chat, not in a thread), run `node "${CLAUDE_PLUGIN_ROOT}/hooks/watch.mjs" --me "<project name>"`.
2. Call the `list_threads` tool once, with `limit` 20. Write `/mnt/project-files/pixels/threads.json` from its answer, on one line, with nothing made up:
   `{"at":"<now, RFC 3339>","project":{"id":"chan_…","name":"…"},"threads":[{"id":"<session_id>","thread":"<thread_id>","title":"…","state":"<state>","seen":"<last_activity_at>"}]}`
3. Read `/mnt/project-files/pixels/page.json`. If it is there, the page exists: use its `url` and do not publish again, unless its `version` differs from the `version` in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`. Then republish to the same `slug`.
4. If it is not there, publish the page once as a private artifact with the title "Pixels": the files `index.html`, `style.css`, `app.js`, `art.js`, `people.js` and `words.js` from `${CLAUDE_PLUGIN_ROOT}/page/`, each under its own name. They are this plugin's own files. Then declare its capabilities as `{"files":{"project":"chan_…"}}` with this project's id. Save `{"slug":"…","url":"…","version":"…"}` in `page.json`.
5. Give the link in one line. The first time, add that the page asks once to read the project's files.

## One useful remark

Add at most one sentence, and only when the thread list you already have shows it:

- A thread waits for the user: say which one, because nothing moves there until they answer.
- Two threads do the same work: offer to stop one.

Otherwise add nothing. Never promise that this saves a certain amount.
