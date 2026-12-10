# CLAUDE.md

NestJS API that classifies AI code-review comments as `reliability` / `security` / `other` (YAML keyword rules), stores them in Postgres, and fetches them by id.
Brief: [docs/ASSESSMENT.md](docs/ASSESSMENT.md) · Tasks: [TASKS.md](TASKS.md) · Decisions: [docs/DECISIONS.md](docs/DECISIONS.md)

## Stack
NestJS 12 · TypeScript · pnpm · Node 24 · Postgres 18 (Compose) · Drizzle via `@nestjs/drizzle` + drizzle-kit · `@nestjs/cqrs` · zod 4 + `StandardSchemaValidationPipe` (no class-validator) · `@nestjs/terminus` · `@nestjs/idempotency` · `@nestjs/jwt` (bonus). No LLM.

## Rules
- Check the library's official docs before using its API, and prefer the official Nest integration.
- Use the latest package versions. Record any pin in DECISIONS.md.
- Validate all external input (HTTP, env, rule file) with zod.
- Controllers only dispatch commands/queries. The classifier stays pure.
- Tests: integration and e2e only (`test/`). No new unit tests.
- Keep docs short. Update TASKS.md and DECISIONS.md in the same task.

## Commands
```
cp .env.example .env                 # set DB_PORT to a free host port
docker compose up -d db && pnpm db:migrate && pnpm start:dev
pnpm db:generate                     # after editing src/database/schema.ts
pnpm lint && pnpm build && pnpm test && pnpm test:e2e
```
ESM project: relative imports end in `.js`; tests use Vitest (`vi.fn()`). Nest docs index: https://docs.nestjs.com/llms.txt

## Models
Opus (main) plans, writes core code, reviews. `test-writer` (Sonnet) writes tests. `haiku-helper` and `/commit` (Haiku) do lookups, doc updates, commits.

## Workflow per task
`/start-task` (branch + plan mode) → implement → checks pass → **Gate 1: user approves** → `/verify-task` (real data, stack up) → **Gate 2: user approves** → `/commit` (merge `--no-ff` into main).
Never commit or run the real-data check without approval.
