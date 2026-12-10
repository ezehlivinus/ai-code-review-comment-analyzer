# Backend Engineering Problem: AI Code Review Comment Analyzer

> Verbatim transcription of the assessment brief (originally provided as screenshots).
> This file is the source of truth for requirements. Do not edit the brief text; put interpretations in [DECISIONS.md](DECISIONS.md).

---

## Background

As engineering teams increasingly use AI-generated code, issues may slip through code reviews—especially around concurrency, reliability, and permission boundaries. To assist human code reviewers, build a backend system that takes as input a code snippet (from a pull request) and a set of AI-generated review comments. The system will analyze the comments and automatically highlight those that are related to critical reliability and security topics (e.g., race conditions, concurrent access, data isolation, role-based access control, idempotency).

---

## Requirements

### Stack:

- Develop a backend REST API using Python (FastAPI) or TypeScript (NestJS), with PostgreSQL for data storage.
- You may use simple keyword-based heuristics, regex, or integrate with an open-source LLM API (such as OpenAI or HuggingFace) for comment classification if you wish.

---

## Core Features

### 1. REST API Endpoints:

- **POST /analyze**: Accepts a JSON payload containing:
  - `code_snippet` (string): The code under review.
  - `comments` (array of strings): AI-generated review comments for the code.
- Returns a response grouping comments into:
  - `reliability`: Comments about concurrency, idempotency, retries, distributed locking, etc.
  - `security`: Comments about access control, data isolation, customer data leakage, encryption, etc.
  - `other`: All remaining comments.

### 2. Persistence of Results:

- Store each analysis submitted, including the original code, comments, and result, in a PostgreSQL table.
- **GET /analyses/{id}**: Fetch a specific analysis and its grouped comments by ID.

### 3. Reliability & Security Focus:

- Develop a concise mapping or ruleset (preferably as configuration, e.g., a YAML or JSON file) defining keywords or patterns that classify a comment into reliability or security.

---

## Bonus (Optional, if time permits):

- Add basic JWT-based authentication to endpoints.
- Allow uploading sample code review sessions as a JSON file and process them in batch.

---

## Deliverables

1. **Source Code:**
   - Python (FastAPI) or TypeScript (NestJS) backend, with clear setup/README instructions.
2. **Database Model:**
   - PostgreSQL schema/tables for persisting analyses and their groupings.
3. **Rule Configuration:**
   - The mapping or config file (JSON/YAML/etc.) containing reliability/security keyword rules.
4. **API Documentation:**
   - Brief documentation (in README) describing endpoints, expected payloads, and sample responses.
5. **(Bonus) Authentication & Batch Processing.**

---

## Success Criteria

- The system correctly classifies comments into the required categories on reasonable inputs.
- Analyses are stored and can be retrieved by ID.
- API and code should be clear, maintainable, and easy to run locally (Docker Compose optional but welcome).
- Documentation is concise and covers setup and usage.

**Clarify any requirements before starting. Focus on clean, modular code and robust handling of input.**
