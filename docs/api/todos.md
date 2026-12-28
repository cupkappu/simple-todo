> [English](todos.md) | [中文](todos.zh.md)

# Todos endpoint

## GET `/api/todos`

List all of the current user's todos (sorted `completed ASC, position ASC, id ASC`)
plus aggregate stats.

**200 response**:

```json
{
  "todos": [
    {
      "id": 1,
      "owner": "alice",
      "title": "buy milk",
      "notes": null,
      "priority": "high",
      "due_date": "2026-08-01",
      "completed": 0,
      "position": 1,
      "created_at": "2026-07-30 08:38:21",
      "updated_at": "2026-07-30 08:38:21"
    }
  ],
  "stats": { "total": 1, "done": 0, "pending": 1 }
}
```

## POST `/api/todos`

Create a todo.

**Request body** (JSON):

| Field      | Required | Type                                  | Description                                  |
| ---------- | -------- | ------------------------------------- | -------------------------------------------- |
| `title`    | ✓        | string                                | ≤ 200 chars, non-whitespace.                 |
| `notes`    |          | string \| null                        | ≤ 5000 chars. Markdown with GFM task lists.  |
| `emoji`    |          | string \| null                        | Pixel-art emoji filename (Dotto Emoji).       |
| `priority` |          | `"low"` \| `"medium"` \| `"high"`     | Default `"medium"`.                          |
| `due_date` |          | string \| null                        | `YYYY-MM-DD`.                                |

**201 response**: the full Todo object (including `owner`, `position`, and
timestamps).

**Errors**:

| HTTP | Body                       | Trigger                              |
| ---- | -------------------------- | ------------------------------------ |
| 400  | `{"error":"invalid_json"}` | Body is not valid JSON.              |
| 400  | `{"error":"invalid_body"}` | Body is not an object.               |
| 400  | `{"error":"title_required"}` | `title` missing or blank.          |
| 401  | `{"error":"unauthenticated"}` | Not authenticated.               |

## GET `/api/todos/:id`

**200 response**: a single Todo.
**Errors**: `400 invalid_id` (bad id), `404 not_found` (missing or **not owned
by the caller**), `401`.

## PATCH `/api/todos/:id`

Partial update. Only fields present in the body are changed; omitted fields keep
their current value. The request must use `Content-Type: application/json`
(including `application/json; charset=utf-8` and `application/*+json`).

**Request body** (JSON object, at least one field):

| Field      | Type                                  | Description                                             |
| ---------- | ------------------------------------- | ------------------------------------------------------- |
| `title`    | string                                | 1–200 chars after trimming; blank is rejected.          |
| `notes`    | string \| null                        | ≤ 5000 chars. `null` clears the field.                  |
| `emoji`    | string \| null                        | ≤ 100 chars, pixel-art emoji filename. `null` clears.   |
| `priority` | `"low"` \| `"medium"` \| `"high"`     |                                                         |
| `due_date` | string \| null                        | `YYYY-MM-DD` (valid calendar date). `null` clears it.   |
| `completed`| boolean                               | Mark complete or incomplete.                            |
| `tags`     | string[] \| string                    | ≤ 12 tags, normalized and deduped. `[]` clears tags.    |

Immutable fields (`id`, `owner`, `position`, `created_at`, `updated_at`) and
unknown fields are rejected with 400. Validation is all-or-nothing: a rejected
request changes nothing.

**Example**:

```bash
curl -X PATCH http://localhost:3000/api/todos/12 \
  -H 'Authorization: Bearer todo_...' \
  -H 'content-type: application/json' \
  -d '{"title":"買牛奶","notes":null,"priority":"high","due_date":"2026-08-01"}'
```

**200 response**: the updated full Todo (same shape as GET/POST):

```json
{
  "id": 12,
  "owner": "alice",
  "title": "買牛奶",
  "notes": null,
  "emoji": null,
  "tags": ["home"],
  "priority": "high",
  "due_date": "2026-08-01",
  "completed": 0,
  "position": 1,
  "created_at": "2026-07-30 08:38:21",
  "updated_at": "2026-08-01 09:12:00"
}
```

**Errors**:

| HTTP | Body                                            | Trigger                                      |
| ---- | ----------------------------------------------- | -------------------------------------------- |
| 400  | `{"error":"invalid_json"}`                      | Body is not valid JSON (including empty).    |
| 400  | `{"error":"invalid_body"}`                      | Body is not a JSON object.                   |
| 400  | `{"error":"empty_body"}`                        | Body object has no fields.                   |
| 400  | `{"error":"unknown_field","field":"foo"}`       | Field is not editable.                       |
| 400  | `{"error":"immutable_field","field":"owner"}`   | Field is immutable.                          |
| 400  | `{"error":"title_required"}`                    | `title` is blank.                            |
| 400  | `{"error":"invalid_title"}`                     | `title` is not a string or is over 200 chars.|
| 400  | `{"error":"invalid_notes"}` / `invalid_emoji`   | Wrong type or too long.                      |
| 400  | `{"error":"invalid_priority"}`                  | Not `low`, `medium`, or `high`.              |
| 400  | `{"error":"invalid_due_date"}`                  | Not `YYYY-MM-DD` or not a real date.         |
| 400  | `{"error":"invalid_completed"}`                 | Not a boolean.                               |
| 400  | `{"error":"invalid_tags"}`                      | Invalid tag, wrong type, or > 12 tags.       |
| 400  | `{"error":"invalid_id"}`                        | `:id` is not a positive integer.             |
| 401  | `{"error":"unauthenticated"}`                   | Not authenticated.                           |
| 404  | `{"error":"not_found"}`                         | Missing todo or not owned by the caller.     |
| 415  | `{"error":"unsupported_media_type"}`            | `Content-Type` is not JSON.                  |

> Cross-owner access returns **404** rather than 403 (no existence leak).

## PUT `/api/todos/:id`

Alias of `PATCH`: same request fields, validation, response, and errors.

## DELETE `/api/todos/:id`

**200 response**: `{"ok":true}`
**Errors**: `400 invalid_id`, `404 not_found` (missing or not owned), `401`.
