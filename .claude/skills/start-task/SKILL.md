---
name: start-task
description: Start the next (or a given) task from TASKS.md. Creates the task branch from main, marks the task in progress, and enters plan mode. Use it when the user says "start task N" or "next task".
argument-hint: "[task number, e.g. 3 or 4b]"
---

# Start a task

1. Read `TASKS.md`. Pick the task given in `$ARGUMENTS`, or the first `[ ]` task if none is given. Read `docs/ASSESSMENT.md` and `docs/DECISIONS.md` for context.
2. Make sure the working tree is clean (`git status --porcelain`). If it isn't, stop and tell the user.
3. `git checkout main && git checkout -b task/<NN>-<slug>`, using the branch name listed in TASKS.md.
4. Change the task's status in TASKS.md from `[ ]` to `[~]`.
5. **Enter plan mode.** Before planning, look up the official docs for every library the task touches (rule 1 in CLAUDE.md) and check the latest package versions with `npm view <pkg> version`.
6. The plan must list: files to create or change, which library APIs it uses (citing the docs), which tests `test-writer` will write, and the exact real-data verification commands for Gate 1.
7. Exit plan mode for user approval. Don't implement anything before the plan is approved.
