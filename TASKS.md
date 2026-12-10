# TASKS

`[ ]` todo · `[~]` in progress · `[x]` merged. One branch and one commit per task.

| # | Status | Branch | Scope | Verify |
|---|---|---|---|---|
| 0 | [x] | `task/00-docs-setup` | git, docs, `.claude` agents/skills/settings | Review files |
| 1 | [x] | `task/01-scaffold` | Nest app, zod env config, global StandardSchema pipe + error filter, shutdown hooks, `/health/live`, Compose Postgres | `curl /health/live` → 200 |
| 2 | [x] | `task/02-database` | `@nestjs/drizzle`, schema (`analyses`, `analysis_comments`), migration, repository, `/health/ready` | `\d` in psql; ready → 200, then 503 with the DB stopped |
| 3 | [x] | `task/03-classifier` | `config/classification-rules.yaml`, zod rules loader, pure classifier, integration tests | `pnpm test:e2e`; bad rules file fails boot |
| 4 | [x] | `task/04-analyze` | `POST /analyze` + `GET /analyses/:id` (CQRS command + query), e2e tests | curl → grouped result + DB rows; GET by id; bad input → 400; unknown id → 404 |
| 6 | [x] | `task/06-readme` | README: setup, endpoints, samples, rule format | README flow works |

## Stretch (if time remains, in order)
1. [x] Idempotency-Key on `POST /analyze` (`@nestjs/idempotency` + Drizzle store), `task/07-idempotency`
2. [x] Swagger `/docs`, `task/08-swagger`
3. [x] API Dockerfile + `api` service in Compose, `task/09-docker`
4. JWT auth (`POST /auth/token`, global guard)

Out of scope: batch upload, `@nestjs/resilience`, `@nestjs/locks`.
