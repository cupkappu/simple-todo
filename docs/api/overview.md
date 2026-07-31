> [English](overview.md) | [中文](overview.zh.md)

# API Overview

Base URL: `http://<host>:<port>` (inside the container: `http://localhost:3000`)

## Authentication

All `/api/*` endpoints require authentication. Identity is read from the
`Remote-User` header injected by your trusted reverse proxy:

```
Remote-User: <username>
```

- Username rule: `/^[A-Za-z0-9_.\-@]{1,64}$/`
- **Per-user isolation**: each user can only see and operate their own todos.
- Environment variables:
  - `TRUST_PROXY_AUTH=1` — required in production; enables header trust. When
    unset, the app falls back to single-user dev mode.
  - `DEV_USER` — username in single-user mode (default `dev`).

### Auth errors

| Scenario                                                            | HTTP | Body                          |
| ------------------------------------------------------------------- | ---- | ----------------------------- |
| Missing `Remote-User` (and `TRUST_PROXY_AUTH=1`)                    | 401  | `{"error":"unauthenticated"}` |

## Data model

### Todo

| Field        | Type                                  | Description                                                                 |
| ------------ | ------------------------------------- | --------------------------------------------------------------------------- |
| `id`         | number                                | Auto-incrementing primary key.                                              |
| `owner`      | string                                | Owning user (derived from `Remote-User`; not settable via the API).         |
| `title`      | string                                | Title. Required, ≤ 200 chars.                                               |
| `notes`      | string \| null                        | Notes. ≤ 5000 chars. Supports Markdown with GFM task lists.                 |
| `emoji`      | string \| null                        | Pixel-art emoji (Dotto Emoji SVG filename, e.g. `winking_face.svg`).        |
| `priority`   | `"low"` \| `"medium"` \| `"high"`     | Priority. Default `"medium"`.                                               |
| `due_date`   | string \| null                        | Due date. `YYYY-MM-DD`.                                                     |
| `completed`  | 0 \| 1                                | Completion state (API accepts boolean, response uses 0/1).                  |
| `position`   | number                                | Sort position (used by reorder).                                            |
| `created_at` | string                                | Creation time (UTC, `YYYY-MM-DD HH:MM:SS`).                                 |
| `updated_at` | string                                | Last update time.                                                           |

### Stats

| Field     | Type   |
| --------- | ------ |
| `total`   | number |
| `done`    | number |
| `pending` | number |

## Error format

All error responses share this shape:

```json
{ "error": "<machine-readable code>" }
```

| HTTP | Error code                                                                  | Meaning                                |
| ---- | --------------------------------------------------------------------------- | -------------------------------------- |
| 400  | `invalid_json` / `invalid_body` / `invalid_id` / `invalid_ids` / `title_required` | Bad request parameters            |
| 401  | `unauthenticated`                                                           | Missing or invalid `Remote-User`       |
| 404  | `not_found`                                                                 | Resource does not exist or is not owned by the caller |
| 500  | internal error message                                                      | Uncaught exception                     |

> Cross-owner access returns **404** rather than 403 (no existence leak).

## Endpoint summary

| Method | Path                  | Description                  |
| ------ | --------------------- | ---------------------------- |
| GET    | `/api/todos`          | List current user's todos + stats |
| POST   | `/api/todos`          | Create a todo                |
| GET    | `/api/todos/:id`      | Get a single todo            |
| PUT    | `/api/todos/:id`      | Partial update               |
| DELETE | `/api/todos/:id`      | Delete                       |
| POST   | `/api/todos/reorder`  | Bulk update sort positions   |

→ See [Todos endpoint](todos.md) and [Reorder endpoint](reorder.md).
