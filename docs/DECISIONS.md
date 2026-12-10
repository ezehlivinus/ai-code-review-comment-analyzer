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
