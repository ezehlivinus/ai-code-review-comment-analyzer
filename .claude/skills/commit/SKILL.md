---
name: commit
description: Commit the current task branch and merge it into main, ONLY after the user has explicitly approved the commit for this task (Gate 2). Writes a Conventional Commit message, ticks the task in TASKS.md, and merges --no-ff.
model: haiku
argument-hint: "[optional extra notes for the commit body]"
---

# Commit a task (Gate 2)

## Preconditions (check all; stop if any fails)
- The user explicitly approved committing **this** task in the current conversation. If not, ask with AskUserQuestion and stop unless they approve.
- The current branch matches `task/*`. Never commit straight onto `main`.
- `/verify-task` passed for this task.

## Steps
1. In TASKS.md, change this task from `[~]` to `[x]`. Make sure DECISIONS.md has an entry for any new decision made during the task.
2. Run `git status` and `git diff --stat`. Read the diff. Make sure there are no secrets (`.env`, keys, tokens) and no stray files (`dist/`, `node_modules/`, logs). If you find any, stop and tell the user.
3. Stage the intended files explicitly (`git add <paths>`; avoid `git add -A` unless the status output is clean and fully intended).
4. Commit with a Conventional Commit message:
   ```
   <type>(<scope>): <summary, imperative, ≤72 chars>

   - bullet points: what changed and why
   - Verified: <one line on how it was verified>

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
   The type is one of `feat|fix|chore|docs|test|refactor|build`, and the scope is the task area (e.g. `analysis`, `db`, `rules`). Pass the message with a heredoc.
5. Merge: `git checkout main && git merge --no-ff task/<NN>-<slug> -m "Merge task/<NN>-<slug>"`.
6. Report `git log --oneline -n 5` and name the next task from TASKS.md. Don't start it.

Never push, force-push, rebase, or amend unless the user asks.
