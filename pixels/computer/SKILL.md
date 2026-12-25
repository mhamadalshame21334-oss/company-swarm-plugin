---
name: pixels
description: Shows Claude's workers on this computer as pixel people and sets up a project. Use for /pixels, a job card, or a handoff of a long chat.
---

# Pixels on this computer

Reply in the user's language, in short simple words. Do not poll or schedule checks.

## Open the page

1. When this is a real project folder, not the home folder, and it has no `pixels/brief.md`, do the First run before this.
2. Run `node` with the full path of `.claude/pixels-app/plugin/serve.mjs` in the user's home folder. Give the link it prints, in one line. It shows every Claude Code on this computer.

## First run

1. Look at the README, `CLAUDE.md` and the top folder names. Read no more.
2. Ask only what is still open, one question at a time with a recommended answer, at most six: what it is and for whom, what finished looks like, what exists, the tools, the style they like or refuse, what is next and what must never be touched.
3. Write `pixels/brief.md`: a brief of at most 60 words, then the answers.
4. Add the Working rules to the project's `CLAUDE.md` between `<!-- pixels -->` marks, and keep everything else in that file. New chats in this folder then follow them.
5. Propose one small folder tree and wait for the yes. Keep the structure that exists, and the layout an engine or tool expects. Otherwise use only what is needed of `brief`, `references`, `work`, `assets`, `exports`, `pixels/handoffs`. Create only missing folders. Never move, rename, overwrite or delete anything.

## Job card

When a chat gets a job, work as a senior professional with fifteen years in it. Before starting, settle for yourself three things such a person checks that a beginner misses, what they would refuse to deliver, and one "done when" test. Load the one installed skill that fits best. Do the test before delivering.

## Handoff

When a chat became long and real work is left, finish the step, save the work and write `pixels/handoffs/<short name>.md`, at most 400 words: the goal and the "done when" test, what is done and where, what is next, the user's decisions, what failed, the job. Then tell the user to start a new chat with: "Continue from pixels/handoffs/<short name>.md".

## Working rules

1. Know what "done" looks like before you start. Do that check once at the end of a group of changes, and run again only what failed.
2. Search first, then read only the part you need. Do not read a file again that did not change. Keep long output out of the chat.
3. Use the smallest model that does the job well: Haiku for easy, Sonnet for normal, Opus for hard. Move up only when the check fails.
4. After two failed tries of the same idea, stop and find the cause or ask.
5. Show a small sample before making many of the same thing, such as one hero before ten.
6. One chat for one goal. No second worker on the same files. No helpers unless the user asked.
7. Save decisions and facts in `pixels/brief.md` once, so that nobody has to find them again.
8. When a chat is long and more work is left, hand off to a fresh one. Unrelated new work gets a fresh chat.
9. Keep replies short, with the result first. Ask everything you need in one go.
10. Never save by skipping the check, guessing, or delivering less than a senior would sign.

Never promise a certain saving.
