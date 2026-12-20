# Assignment 1 — Songs JSON API (Pure Node.js)

REST-style JSON API built with **pure Node.js** (no Express or runtime dependencies), storing records asynchronously in `data/songs.json`.

## Student Information
- **Full Name:** Nurmuhammadjon Abdurahmonov
- **Group:** SE-2531
- **Course:** Web Technologies 2 (Back End), 2nd year, trimester 5
- **Last Digit of Student ID:** `7`
- **Variant:** **7 — Songs** (`/api/songs`)
- **Module System:** CommonJS (`require` / `module.exports`)
- **Built-in Modules Used:** `http`, `fs/promises`, `path`, `url`, `crypto`

---

## Record Schema

### Client Fields
| Field | Type | Required | Rules |
| :--- | :--- | :--- | :--- |
| `title` | `string` | **Yes** | Non-empty string (trimmed) |
| `artist` | `string` | **Yes** | Non-empty string (trimmed) |
| `genre` | `string` | No | If provided, must be a non-empty string (trimmed) |
| `durationSec` | `integer` | No | If provided, must be an integer `> 0` |

Fields not listed above are ignored and not saved.

### Server-Managed Fields
Values sent by the client for these fields are ignored:
- `id`: unique UUID generated with `crypto.randomUUID()`
- `createdAt`: ISO 8601 date-time string set on creation
- `updatedAt`: ISO 8601 date-time string set on creation and refreshed on `PUT`/`PATCH`

---

## Project Structure

```text
assignment1-abdurahmonov/
├── src/
│   ├── server.js      # HTTP server, PORT config, request logger, top-level error boundary
│   ├── router.js      # URL parsing, method + path matching, 404 & 405 (Allow header)
│   ├── handlers.js    # One async handler function per endpoint (7 endpoints)
│   ├── storage.js     # Async readAll() / writeAll() using fs/promises (auto-creates [])
│   ├── validate.js    # Field validation & sanitization for Variant 7 (Songs)
│   └── utils.js       # HttpError, sendJson(), sendError(), sendNoContent(), parseBody()
├── data/
│   └── songs.json     # Persistent JSON storage (6 sample records)
├── postman/
│   └── assignment1.postman_collection.json   # Postman Collection v2.1
├── package.json       # start/dev scripts, zero runtime dependencies
├── .gitignore         # node_modules, .env
└── README.md
```

---

## How to Install and Run

**Prerequisite:** Node.js LTS **v22 or newer** with npm.

1. Install (verifies project config; no runtime dependencies are downloaded):
   ```bash
   npm install
   ```

2. Run the server:
   ```bash
   npm start
   ```

3. Run in watch/development mode (auto-restarts on file changes using Node's built-in `--watch`):
   ```bash
   npm run dev
   ```

4. Custom port (defaults to `3000` if `PORT` is not set):
   - **PowerShell:**
     ```powershell
     $env:PORT=4000; npm start
     ```
   - **Bash / macOS / Linux:**
     ```bash
     PORT=4000 npm start
     ```

The server listens on `http://localhost:3000` (or the configured `PORT`).

---

## API Endpoints

All responses use `Content-Type: application/json; charset=utf-8` (except `204 No Content`, which returns an empty body).

- **Single record:** `{ "data": { ... } }`
- **List:** `{ "count": 2, "data": [ ... ] }`
- **Error:** `{ "error": { "status": 400, "message": "Validation failed", "details": [ ... ] } }` (`details` is included only for validation errors)

| Method | Path | Status Codes | Description | `curl` Example |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `200` | API info (student, group, variant, resource, endpoints) | `curl http://localhost:3000/` |
| `GET` | `/api/songs` | `200` | List all songs; supports `?artist=<value>` (case-insensitive exact match) | `curl "http://localhost:3000/api/songs?artist=queen"` |
| `GET` | `/api/songs/:id` | `200`, `404` | Get a single song by ID | `curl http://localhost:3000/api/songs/a73f8948-7033-4b48-a9d0-9099fea9a433` |
| `POST` | `/api/songs` | `201` (`Location`), `400` | Create a new song | `curl -X POST http://localhost:3000/api/songs -H "Content-Type: application/json" -d '{"title":"Starboy","artist":"The Weeknd","genre":"R&B","durationSec":230}'` |
| `PUT` | `/api/songs/:id` | `200`, `400`, `404` | Replace a song (checks `404` first, then `400`; all required fields must be sent) | `curl -X PUT http://localhost:3000/api/songs/a73f8948-7033-4b48-a9d0-9099fea9a433 -H "Content-Type: application/json" -d '{"title":"Bohemian Rhapsody","artist":"Queen","genre":"Classic Rock","durationSec":355}'` |
| `PATCH` | `/api/songs/:id` | `200`, `400`, `404` | Partially update a song (checks `404` first, then validates only sent fields; refreshes `updatedAt`) | `curl -X PATCH http://localhost:3000/api/songs/a73f8948-7033-4b48-a9d0-9099fea9a433 -H "Content-Type: application/json" -d '{"genre":"Progressive Rock"}'` |
| `DELETE` | `/api/songs/:id` | `204`, `404` | Delete a song (empty body on `204`) | `curl -i -X DELETE http://localhost:3000/api/songs/a73f8948-7033-4b48-a9d0-9099fea9a433` |

### Error Handling Behavior
- **Invalid JSON / non-object body** → `400 Bad Request` (no `details` array)
- **Validation failure** → `400 Bad Request` with `details` listing **all** errors found
- **Unknown path** → `404 Not Found`
- **Known path with unsupported method** → `405 Method Not Allowed` with `Allow` header
- **Unexpected server error** → `500 Internal Server Error` with a generic message (no stack trace leaked to the client; server keeps running)

### Request Logging Format
Every request is logged on `res.on('finish')`:
```text
[2026-12-20T18:00:00.000Z] POST /api/songs 201 - 12ms
```

---

## Testing with Postman

Import `postman/assignment1.postman_collection.json` (Postman Collection **v2.1**) into Postman. It contains:
- 7 endpoint requests (`GET /`, `GET /api/songs`, `GET /api/songs/:id`, `POST`, `PUT`, `PATCH`, `DELETE`) plus a filter example (`?artist=queen`).
- 4 error cases: Invalid JSON (`400`), Validation Error (`400`), Record Not Found (`404`), and Unsupported Method (`405`).
- Collection variables: `baseUrl` (`http://localhost:3000`), `songId` (existing sample record), and `createdSongId` (auto-saved by the `POST` test script).

---

## Request Lifecycle (Quick Defense Reference)

1. Client sends HTTP request → `src/server.js` records `startTime` and attaches `res.on('finish', ...)` logger.
2. `src/router.js` parses `req.url` using `new URL(...)`, matches the pathname and HTTP method, or returns `404` / `405` (with `Allow`).
3. The matched async handler in `src/handlers.js` executes:
   - Reads/writes `data/songs.json` via `src/storage.js` (`fs/promises`, `async/await`).
   - Reads JSON body from the request stream using `parseBody()` in `src/utils.js` (checking size, JSON syntax, and object type).
   - Validates and strips unknown/server-only fields using `validateSong()` in `src/validate.js`.
4. Response is returned via `sendJson()`, `sendError()`, or `sendNoContent()`.
5. When `res` finishes sending, the `finish` event logs `[timestamp] METHOD URL STATUS - Xms`.
6. Any thrown error is caught in `server.js`: `HttpError` returns its status/message; unexpected errors log internally and return generic `500`.

---

## AI Usage Statement

I used an AI coding assistant (Antigravity / Gemini) to help scaffold the modular pure Node.js project structure, generate sample song records and the Postman Collection v2.1 file, and review requirements compliance against the assignment PDF (HTTP routing, stream-based body parsing, validation rules, error handling, and README documentation). All code has been reviewed for clarity and follows the assignment constraints (no frameworks, no runtime dependencies, async `fs/promises` only).
