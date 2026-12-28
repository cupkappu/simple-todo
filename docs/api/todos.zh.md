> [English](todos.md) | [中文](todos.zh.md)

# Todos 端点

## GET `/api/todos`

列出当前用户的全部 todo（按 `completed ASC, position ASC, id ASC` 排序）+ 统计。

**200 响应**:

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

创建 todo。

**请求体**（JSON）:

| 字段 | 必填 | 类型 | 说明 |
|---|---|---|---|
| `title` | ✓ | string | ≤200 字符，非空白 |
| `notes` | | string \| null | ≤5000 字符，支持 Markdown 与 GFM 任务列表 |
| `emoji` | | string \| null | 像素风 emoji 文件名（Dotto Emoji） |
| `priority` | | `"low"` \| `"medium"` \| `"high"` | 默认 `"medium"` |
| `due_date` | | string \| null | `YYYY-MM-DD` |

**201 响应**: 创建的完整 Todo 对象（含 `owner`、`position`、时间戳）。

**错误**:

| HTTP | body | 触发 |
|---|---|---|
| 400 | `{"error":"invalid_json"}` | JSON 解析失败 |
| 400 | `{"error":"invalid_body"}` | body 不是对象 |
| 400 | `{"error":"title_required"}` | title 缺失/空白 |
| 401 | `{"error":"unauthenticated"}` | 未认证 |

## GET `/api/todos/:id`

**200 响应**: 单个 Todo。
**错误**: `400 invalid_id`（id 非法）、`404 not_found`（不存在或**不属于当前用户**）、`401`。

## PATCH `/api/todos/:id`

部分更新：只更新请求体里出现的字段，未出现的字段保持原值。必须使用
`Content-Type: application/json`（允许 `application/json; charset=utf-8`
与 `application/*+json`）。

**请求体**（JSON 对象，至少一个字段）:

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | string | 去首尾空白后 1–200 字符，不可空白 |
| `notes` | string \| null | ≤5000 字符；传 `null` 清空 |
| `emoji` | string \| null | ≤100 字符，像素风 emoji 文件名；传 `null` 清除 |
| `priority` | `"low"` \| `"medium"` \| `"high"` | |
| `due_date` | string \| null | `YYYY-MM-DD`（真实存在的日期）；传 `null` 清空 |
| `completed` | boolean | 完成/取消完成 |
| `tags` | string[] \| string | ≤12 个标签，自动规范化去重；`[]` 清空 |

不可变字段（`id`、`owner`、`position`、`created_at`、`updated_at`）和未知字段
一律返回 400。校验失败时整个请求不生效，不会部分写入。

**示例**:

```bash
curl -X PATCH http://localhost:3000/api/todos/12 \
  -H 'Authorization: Bearer todo_...' \
  -H 'content-type: application/json' \
  -d '{"title":"買牛奶","notes":null,"priority":"high","due_date":"2026-08-01"}'
```

**200 响应**: 更新后的完整 Todo（结构与 GET/POST 相同）:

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

**错误**:

| HTTP | body | 触发 |
|---|---|---|
| 400 | `{"error":"invalid_json"}` | body 不是合法 JSON（含空 body） |
| 400 | `{"error":"invalid_body"}` | body 不是 JSON 对象 |
| 400 | `{"error":"empty_body"}` | 空对象，没有任何字段 |
| 400 | `{"error":"unknown_field","field":"foo"}` | 未知字段 |
| 400 | `{"error":"immutable_field","field":"owner"}` | 不可变字段 |
| 400 | `{"error":"title_required"}` | title 空白 |
| 400 | `{"error":"invalid_title"}` | title 非字符串或超过 200 字符 |
| 400 | `{"error":"invalid_notes"}` / `invalid_emoji` | 类型错误或超长 |
| 400 | `{"error":"invalid_priority"}` | 不是 `low`/`medium`/`high` |
| 400 | `{"error":"invalid_due_date"}` | 不是 `YYYY-MM-DD` 或日期不存在 |
| 400 | `{"error":"invalid_completed"}` | 不是 boolean |
| 400 | `{"error":"invalid_tags"}` | 标签非法、类型错误或超过 12 个 |
| 400 | `{"error":"invalid_id"}` | `:id` 不是正整数 |
| 401 | `{"error":"unauthenticated"}` | 未认证 |
| 404 | `{"error":"not_found"}` | 不存在或不属于当前用户 |
| 415 | `{"error":"unsupported_media_type"}` | `Content-Type` 不是 JSON |

> 越权访问其他用户的 todo 返回 **404** 而非 403（不泄露资源存在性）。

## PUT `/api/todos/:id`

`PATCH` 的别名：请求字段、校验、响应与错误完全一致。

## DELETE `/api/todos/:id`

**200 响应**: `{"ok":true}`
**错误**: `400 invalid_id`、`404 not_found`（不存在或非本用户）、`401`。
