# TASKS

`[ ]` todo · `[~]` in progress · `[x]` merged. One branch and one commit per task.

| # | Status | Branch | Scope | Verify |
|---|---|---|---|---|
| 0 | [x] | `task/00-docs-setup` | git, docs, `.claude` agents/skills/settings | Review files |
| 1 | [x] | `task/01-scaffold` | Nest app, zod env config, global StandardSchema pipe + error filter, shutdown hooks, `/health/live`, Compose Postgres | `curl /health/live` → 200 |
| 2 | [x] | `task/02-database` | `@nestjs/drizzle`, schema (`analyses`, `analysis_comments`), migration, repository, `/health/ready` | `\d` in psql; ready → 200, then 503 with the DB stopped |
| 3 | [ ] | `task/03-classifier` | `config/classification-rules.yaml`, zod rules loader, pure classifier, unit tests | `pnpm test`; bad YAML fails boot |
| 4 | [ ] | `task/04-analyze` | `POST /analyze` (CQRS command, transactional persist), e2e tests | curl → grouped result + DB rows; bad input → 400 |
| 4b | [ ] | `task/04b-idempotency` | `@nestjs/idempotency` + Drizzle store on `POST /analyze` | same key twice → one row, replay header; different body → 422 |
| 5 | [ ] | `task/05-get-analysis` | `GET /analyses/:id` (CQRS query), e2e tests | known id → 200; unknown → 404; bad id → 400 |
| 6 | [ ] | `task/06-delivery` | Swagger `/docs`, Dockerfile, `api` service in Compose, README, `samples/` | clean `docker compose up --build` + README flow |
| 7 | [ ] | `task/07-jwt-auth` | Bonus: `POST /auth/token`, global guard, `@Public()` | 401 without a token, 2xx with one |

Out of scope: batch upload, `@nestjs/resilience`, `@nestjs/locks`.
