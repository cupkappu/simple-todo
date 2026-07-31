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

## PUT `/api/todos/:id`

Partial update. Only the fields present in the body are touched.

**Request body** (JSON, all fields optional):

| Field      | Type                                  | Description                                  |
| ---------- | ------------------------------------- | -------------------------------------------- |
| `title`    | string                                | ≤ 200 chars.                                 |
| `notes`    | string \| null                        | ≤ 5000 chars. `null` clears the field.       |
| `emoji`    | string \| null                        | Pixel-art emoji filename. `null` clears it.  |
| `priority` | `"low"` \| `"medium"` \| `"high"`     |                                              |
| `due_date` | string \| null                        | `YYYY-MM-DD`. `null` clears the field.       |
| `completed`| boolean                               | Mark complete or incomplete.                 |

**200 response**: the updated full Todo.
**Errors**: `400`, `404 not_found` (missing or not owned), `401`.

> Cross-owner access returns **404** rather than 403 (no existence leak).

## DELETE `/api/todos/:id`

**200 response**: `{"ok":true}`
**Errors**: `400 invalid_id`, `404 not_found` (missing or not owned), `401`.
