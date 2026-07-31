> [English](reorder.md) | [中文](reorder.zh.md)

# Reorder endpoint

## POST `/api/todos/reorder`

Bulk reset the sort positions of the current user's todos.

**Request body**:

```json
{ "ids": [3, 1, 2] }
```

`ids` is the new order of all (typically pending) todos owned by the current
user. Each entry is assigned `position` 0..n-1 in array order.

**200 response**: `{"ok":true}`

**Errors**:

| HTTP | Body                       | Trigger                              |
| ---- | -------------------------- | ------------------------------------ |
| 400  | `{"error":"invalid_json"}` | Body is not valid JSON.              |
| 400  | `{"error":"invalid_body"}` | Body is not an object.               |
| 400  | `{"error":"invalid_ids"}`  | `ids` is not an array of integers.   |
| 401  | `{"error":"unauthenticated"}` | Not authenticated.               |
