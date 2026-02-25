# P07 — SQLite CRUD + Migrations (Widgets)

**Status:** Shipped ✅  
**Tag/Release:** `p07`  
**Stack:** Node.js • TypeScript • Express • SQLite (better-sqlite3) • Vitest • Supertest

## Goal

Persist the P06 **Widgets** CRUD API to SQLite with:

- SQLite-backed store (no in-memory persistence)
- Migrations that run reliably (schema_migrations table)
- Reliability PRAGMAs on connect (foreign keys, busy timeout, journal mode)
- Deterministic integration tests (fresh DB per test run)

---

## Resource

Base path: **`/widgets`**  
Same endpoints as P06.

Widget shape:

```json
{
  "id": "string",
  "name": "string",
  "createdAt": "ISO-8601 string",
  "updatedAt": "ISO-8601 string"
}
```

---

## Behavior Contract

### Error response shape (always)

```json
{ "error": "string" }
```

### Public error mapping

| Scenario                | Status | Body                                   |
| ----------------------- | -----: | -------------------------------------- |
| Validation failure      |    400 | `{ "error": "Bad Request" }`           |
| Unknown route           |    404 | `{ "error": "Not Found" }`             |
| Unknown widget id       |    404 | `{ "error": "Not Found" }`             |
| Unexpected server error |    500 | `{ "error": "Internal Server Error" }` |

No stack traces or internal messages are returned.

---

## Endpoints

### Create

**POST `/widgets`**

Request body:

```json
{ "name": "Widget name" }
```

Response:

- `201` → created widget

---

### List (pagination)

**GET `/widgets?limit=&offset=`**

Query params:

- `limit` (default 20, min 1, max 100)
- `offset` (default 0, min 0)

Response `200`:

```json
{
  "items": [],
  "total": 0,
  "limit": 20,
  "offset": 0
}
```

---

### Read

**GET `/widgets/:id`**

- `200` → widget
- `404` → `{ "error": "Not Found" }`

---

### Update (partial)

**PATCH `/widgets/:id`**

Request body:

```json
{ "name": "New name" }
```

- `200` → updated widget
- `400` → invalid body (including empty `{}`)
- `404` → unknown id

---

### Delete

**DELETE `/widgets/:id`**

- `204` → deleted (no body)
- `404` → unknown id

---

## SQLite Setup

### DB file location

- Dev: configured via `SQLITE_DB_FILE` (defaults to `dev.sqlite` if not set)
- Tests: use a fresh temporary DB file per test

### Reliability PRAGMAs (applied on connect)

- `foreign_keys = ON`
- `busy_timeout = 5000`
- `journal_mode = WAL` (file DB) / `MEMORY` (in-memory DB)
- `synchronous = NORMAL`
- `temp_store = MEMORY`

These are applied in `src/db/sqlite.ts`.

---

## Migrations

Migrations live in:

- `src/db/migrations/`

Example migration:

- `001_create_widgets.sql`

A lightweight migration runner applies `.sql` files in filename order and records them in:

- `schema_migrations(filename, applied_at)`

Runner:

- `src/db/migrate.ts`

---

## Project Structure

```
src/
  db/
    sqlite.ts                # open DB + PRAGMAs
    migrate.ts               # migration runner
    migrations/
      001_create_widgets.sql # widgets table
  widgets/
    widgets.types.ts
    widgets.schemas.ts
    widgets.store.sqlite.ts  # SQLite-backed store
    widgets.router.ts        # router wired to store instance
tests/
  widgets.int.test.ts        # CRUD integration tests (fresh DB per test)
```

---

## Running

Install:

```bash
npm install
```

Run tests:

```bash
npm test
```

Run locally (example):

```bash
SQLITE_DB_FILE=dev.sqlite npm run dev
```

(Use whatever dev script you already have in your package.)

---

## Notes / Standards

This project follows the shared standards:

- Errors always `{ "error": "string" }` (no stack leaks)
- Every endpoint has integration tests
- Tests are deterministic (no uncontrolled randomness/time)
- Git hygiene: feature branches, small commits, README required
- `x-request-id` header returned on responses (including errors)
