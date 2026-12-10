---
name: verify-task
description: Verify the current task. Runs static checks and tests, then (only after explicit user approval) brings the stack up and exercises the feature with real data. Use it after a task is implemented and before /commit.
---

# Verify a task

## Step 1: Static checks (no approval needed)
Run, and report the result of each:
```
pnpm lint
pnpm build
pnpm test
```
Run `pnpm test:e2e` only if the DB is already up. If anything fails, fix it (or send test problems to `test-writer`) and run the checks again. Don't continue until everything passes.

## Step 2: Gate 1, ask the user
Use AskUserQuestion: "Static checks pass for Task N. May I start the stack and test with real data?" Show the exact commands you will run (from the task's **Verify** line in TASKS.md and the approved plan).
**If the user doesn't approve, stop here.**

## Step 3: Real-data check
1. `docker compose up -d` (wait for health with `docker compose ps`), then `pnpm db:migrate` if migrations exist.
2. Start the app if it isn't in Compose (`pnpm start:dev`, in the background).
3. Run the task's verification commands: curl with realistic payloads, psql queries, and negative cases.
4. Show the user the actual responses and query output. Don't summarise them away.
5. Tell the user what you left running and how to stop it.

## Step 4: Hand off
Report pass or fail per verification item. If all pass, say the task is ready for `/commit`, which needs a second approval (Gate 2).
