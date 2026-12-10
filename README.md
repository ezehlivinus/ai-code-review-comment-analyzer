# AI Code Review Comment Analyzer

A REST API that takes a code snippet and AI-generated review comments and groups each comment as `reliability`, `security` or `other`, using keyword/regex rules from YAML. Every analysis is stored in PostgreSQL and can be fetched by id.

**Stack:** NestJS 12 (ESM) · Drizzle ORM (`@nestjs/drizzle`) · CQRS (`@nestjs/cqrs`) · zod (Standard Schema validation) · Terminus · PostgreSQL 18 · Vitest

## Quick start
Requires Node 24, pnpm and Docker.
```bash
pnpm install
cp .env.example .env          # set DB_PORT (and DATABASE_URL) to a free host port if 5433 is taken
docker compose up -d db       # Postgres on localhost:${DB_PORT:-5433}
pnpm db:migrate               # apply drizzle/ migrations
pnpm start:dev                # http://localhost:3000
```

**Or run everything in Docker** (Postgres, migrations, API):
```bash
cp .env.example .env          # optional: API_PORT, DB_PORT, API_NODE_ENV=development to enable /docs
docker compose up -d --build  # db → migrate (one-shot) → api on localhost:${API_PORT:-3000}
```

Try it:
```bash
curl -X POST localhost:3000/analyze -H 'Content-Type: application/json' -d @samples/analyze.json
```

## API
Interactive docs are at **http://localhost:3000/docs** (OpenAPI JSON at `/docs-json`). They are generated from the zod schemas and are not served when `NODE_ENV=production`.

### `POST /analyze`
| Field | Type | Rules |
|---|---|---|
| `code_snippet` | string | required, trimmed, 1–100,000 chars |
| `comments` | string[] | 1–500 items, each trimmed, 1–5,000 chars |

Unknown fields are rejected. The JSON body is limited to 1 MB. A successful call returns **201**. Response (trimmed; full request in [samples/analyze.json](samples/analyze.json)):
```json
{
  "id": "cf232d4a-7743-4757-9917-d08b2c13f174",
  "created_at": "2026-12-10T17:58:08.349Z",
  "code_snippet": "async function transfer(req) { ... }",
  "comments": ["...", "..."],
  "summary": { "reliability": 3, "security": 3, "other": 2 },
  "reliability": [
    { "index": 0, "comment": "The balance check and the update are not atomic; two concurrent transfers can overdraw the account (race condition). ...", "matched_rules": ["race-condition", "concurrency", "transactions"] }
  ],
  "security": [
    { "index": 3, "comment": "The account id is interpolated into SQL — this is a SQL injection vulnerability. ...", "matched_rules": ["injection"] }
  ],
  "other": [
    { "index": 6, "comment": "Consider extracting the transfer logic into a service class for readability.", "matched_rules": [] }
  ]
}
```
`index` is the comment's position in the submitted array, and `matched_rules` explains why it was put in that group.

**Retries (optional `Idempotency-Key` header)** ([`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency), stored in Postgres):
- Repeating a request with the same key returns the stored response with `Idempotent-Replayed: true` and creates no new analysis.
- Reusing a key with a different body returns **422** `IDEMPOTENCY_KEY_REUSED`.
- Reusing a key while the first request is still running returns **409** `IDEMPOTENCY_KEY_IN_USE`.
- Keys are kept for 24h.
```bash
curl -X POST localhost:3000/analyze -H 'Content-Type: application/json' -H 'Idempotency-Key: 7d1f…' -d @samples/analyze.json
```

### `GET /analyses/{id}`
Returns the stored analysis in the same shape. Returns **404** if the id is unknown and **400** if it is not a UUID.

### Health
- `GET /health/live` returns 200 while the process is up.
- `GET /health/ready` returns 200 when the database is reachable and 503 when it isn't.

### Errors
```json
{ "statusCode": 400, "error": "Bad Request", "message": "Validation failed",
  "errors": [{ "path": "comments", "message": "Too small: expected array to have >=1 items" }] }
```
For unexpected errors the API returns a generic 500. Internal details and stack traces are never returned to the client.

## Classification rules
The rules live in [config/classification-rules.yaml](config/classification-rules.yaml). Set `RULES_FILE` to use a different file.
```yaml
version: 1
categories:
  reliability:
    - id: idempotency          # kebab-case, unique
      weight: 3                # 1–10
      keywords: [idempotent, idempotency key, double charge]
      patterns: []             # optional raw regex (case-insensitive)
  security:
    - id: injection
      weight: 3
      keywords: [sql injection, xss]
      patterns: ['string concatenation .* (query|sql)']
```
How comments are classified:
- Keywords are matched as whole words and case-insensitively. Spaces, `-` and `_` count as the same character, so "race condition" also matches "race-condition", and "block" does not match "lock".
- Each category's score is the sum of the weights of its matched rules. The highest score wins, security wins a tie, and a comment that matches nothing goes to `other`.
- The file is checked with zod when the app starts. Invalid YAML, an unknown field, a duplicate id or an invalid regex stops the app with a clear error.

## Database
The schema is defined in [src/database/schema.ts](src/database/schema.ts), and the migrations are in [drizzle/](drizzle).
- `analyses` stores `id`, `code_snippet`, `comments` (jsonb), `result` (jsonb, the grouped response) and `created_at`.
- `idempotency_keys` holds the records for the `Idempotency-Key` header.
- `analysis_comments` holds one row per comment: `analysis_id` (FK, cascade delete), `position`, `text`, `category` (enum `comment_category`) and `matched_rules`.

An analysis and all its comment rows are written in a single transaction.

## Architecture
The controller only dispatches. `POST /analyze` runs `AnalyzeCommentsCommand`, which classifies the comments, groups them and saves them in one transaction. `GET /analyses/{id}` runs `GetAnalysisQuery`. The classifier is a pure service (no I/O) built on the compiled rules. Decisions are logged in [docs/DECISIONS.md](docs/DECISIONS.md), and the original brief is in [docs/ASSESSMENT.md](docs/ASSESSMENT.md).

## Tests
```bash
pnpm lint && pnpm build
pnpm test:e2e   # integration/e2e against the Compose Postgres (reads .env)
pnpm test       # unit tests from the scaffold task
```

## Not yet implemented (planned, see [TASKS.md](TASKS.md))
- JWT authentication (bonus)
- Batch JSON upload (bonus)
