# Decisions

Add new entries at the end. To change a decision, mark the old one superseded instead of editing it.

1. **NestJS**: the user's preference.
2. **Keyword/regex rules, no LLM**: deterministic, testable, needs no API keys.
3. **Drizzle via `@nestjs/drizzle`**: the official integration; migrations via drizzle-kit as a separate step. If the drizzle `rc` breaks something, fall back to stable 0.45.x.
4. **CQRS (`@nestjs/cqrs`)**: the user's request. Writes are commands, reads are queries.
5. **zod + `StandardSchemaValidationPipe`**: one validation library for HTTP, env and rules.
6. **Reliability features**: terminus (health, shutdown) and idempotency on `POST /analyze`. Resilience and locks are skipped because there are no outbound calls or cron jobs.
7. **One category per comment**: the highest score wins, security wins ties, no match → `other`. Matched rule ids are returned.
8. **Storage**: `analyses` (snippet, comments, result) + `analysis_comments` (one row per comment, with category), in one transaction.
9. **Scope**: core first; bonus = JWT + Compose; batch upload dropped.
10. **Git**: branch per task, merged `--no-ff` after approval.
11. **Scaffold defaults**: Nest CLI 12 gives ESM, Vitest (upgraded to 5.x), oxlint and TypeScript 6. TS 6 stays because the CLI pins it. The `@nestjs/observe` SaaS telemetry it adds is removed.
12. **Compose ports**: the DB host port is `${DB_PORT:-5433}`, which `.env` can override, to avoid clashing with a local Postgres.
13. **Naming**: DB tables and columns are snake_case. TS keys are camelCase, mapped with explicit column names (e.g. `codeSnippet: text('code_snippet')`).
14. **Time cut (~20 min left)**: Tasks 4 and 5 are merged. Idempotency, Swagger, the API Dockerfile and JWT are deferred to Stretch in TASKS.md.
15. **Rules matching**: keywords match whole words, case-insensitively, and treat space, `-` and `_` the same. Optional raw regex patterns are also allowed. The rules file path comes from `RULES_FILE`.
16. **Idempotency scope**: `scope: false` (one shared key namespace) because there is no auth yet. Switch to `req.user.id` when JWT lands. The key is optional so existing clients keep working.
17. **Swagger**: request schemas are generated from the zod schemas (zod 4.6 Standard JSON Schema), with no converter or duplicate DTOs. Docs are not mounted in production. The `@scarf/scarf` analytics postinstall is denied in `pnpm-workspace.yaml`.
18. **Docker**: multi-stage `node:24-alpine` image that runs as the non-root `node` user with prod dependencies only. Migrations run in a one-shot `migrate` service (`dist/database/migrate.js`, using the Drizzle programmatic migrator) before `api` starts, so drizzle-kit isn't needed at runtime.
