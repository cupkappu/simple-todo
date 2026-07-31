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

## PUT `/api/todos/:id`

部分更新（只更新请求中包含的字段）。

**请求体**（JSON，全部可选）:

| 字段 | 类型 | 说明 |
|---|---|---|
| `title` | string | ≤200 字符 |
| `notes` | string \| null | ≤5000 字符；传 `null` 清空 |
| `emoji` | string \| null | 像素风 emoji 文件名；传 `null` 清除 |
| `priority` | `"low"` \| `"medium"` \| `"high"` | |
| `due_date` | string \| null | `YYYY-MM-DD`；传 `null` 清空 |
| `completed` | boolean | 完成/取消完成 |

**200 响应**: 更新后的完整 Todo。
**错误**: `400`、`404 not_found`（不存在或非本用户）、`401`。

> 越权访问其他用户的 todo 返回 **404** 而非 403（不泄露资源存在性）。

## DELETE `/api/todos/:id`

**200 响应**: `{"ok":true}`
**错误**: `400 invalid_id`、`404 not_found`（不存在或非本用户）、`401`。
