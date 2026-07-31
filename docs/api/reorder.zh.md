> [English](reorder.md) | [中文](reorder.zh.md)

# Reorder 端点

## POST `/api/todos/reorder`

批量重设排序位置（仅限当前用户的 todo）。

**请求体**:

```json
{ "ids": [3, 1, 2] }
```

`ids` 为当前用户全部（未完成）todo 的新顺序，按数组顺序赋予 `position` 0..n-1。

**200 响应**: `{"ok":true}`

**错误**:

| HTTP | body | 触发 |
|---|---|---|
| 400 | `{"error":"invalid_json"}` | JSON 解析失败 |
| 400 | `{"error":"invalid_body"}` | body 不是对象 |
| 400 | `{"error":"invalid_ids"}` | `ids` 不是整数数组 |
| 401 | `{"error":"unauthenticated"}` | 未认证 |
