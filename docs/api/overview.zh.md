> [English](overview.md) | [中文](overview.zh.md)

# API 概览

Base URL：`http://<host>:<port>`（容器内 `http://localhost:3000`）

## 认证

所有 `/api/*` 端点都需要身份，来源二选一：

1. **Bearer token**：`Authorization: Bearer <token>`。请求一旦带 `Authorization`
   头就只按 token 判定：缺失或不匹配都返回 401。接受两类 token：
   - `AGENT_TOKEN` — agent／机器访问，固定映射到 `AGENT_OWNER`（回退
     `LEGACY_OWNER`、再回退 `cup`），永远不会以其他用户身份操作。
   - **个人 token** — 用户经 `POST /api/tokens` 生成，正好映射到该用户，
     所有查询都按其 owner 过滤。
2. **可信代理请求头（人类用户）**：由 Authelia 等 SSO 代理注入的
   `Remote-User`，行为不变：

   ```
   Remote-User: <username>
   ```

- 用户名规则：`/^[A-Za-z0-9_.\-@]{1,64}$/`
- **行级隔离**：每个用户只能看到/操作自己 `owner` 的 todo；token 请求归属
  token 的 owner
- 环境变量：
  - `TRUST_PROXY_AUTH=1` — 生产必需，启用 header 信任；未设置时回退单用户模式
  - `DEV_USER` — 单用户模式下的用户名（默认 `dev`）
  - `AGENT_TOKEN` — 设置后启用上述 agent bearer token
  - `AGENT_OWNER` — agent token 请求的归属用户（默认取 `LEGACY_OWNER`，再回退 `cup`）

### 个人 API token

人类用户管理自己的 token；明文只在创建时返回一次，数据库仅存 SHA-256 哈希。
管理操作只接受人类会话：bearer 请求（agent 或个人 token）返回
`403 token_auth_not_allowed`，因此 token 不能再生 token。

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/tokens` | 列出调用者的 token（`id`、`name`、时间戳，不含明文） |
| POST | `/api/tokens` | 创建 token（`{"name": "..."}` → 一次性返回 `token`） |
| DELETE | `/api/tokens/:id` | 撤销调用者的某个 token |

```bash
# 以登录用户身份（代理注入 Remote-User，或 dev 模式）：
curl -X POST http://localhost:3000/api/tokens \
  -H 'Remote-User: alice' -H 'content-type: application/json' \
  -d '{"name":"laptop"}'
# {"id":1,"name":"laptop","token":"todo_...","created_at":"...","last_used_at":null}

curl http://localhost:3000/api/todos -H 'Authorization: Bearer todo_...'
```

### 认证错误

| 场景 | HTTP | body |
|---|---|---|
| 缺少 `Remote-User`（且 `TRUST_PROXY_AUTH=1`，无合法 token） | 401 | `{"error":"unauthenticated"}` |
| 带 `Authorization` 但 token 缺失/不匹配 | 401 | `{"error":"unauthenticated"}` |
| 用 bearer token 调用 token 管理端点 | 403 | `{"error":"token_auth_not_allowed"}` |

## 数据模型

### Todo

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | number | 自增主键 |
| `owner` | string | 所属用户（由 `Remote-User` 决定，不可通过 API 修改） |
| `title` | string | 标题，必填，≤200 字符 |
| `notes` | string \| null | 备注，≤5000 字符，支持 Markdown 与 GFM 任务列表 |
| `emoji` | string \| null | 像素风 emoji（Dotto Emoji SVG 文件名，如 `winking_face.svg`） |
| `priority` | `"low"` \| `"medium"` \| `"high"` | 优先级，默认 `"medium"` |
| `due_date` | string \| null | 截止日期，格式 `YYYY-MM-DD` |
| `completed` | 0 \| 1 | 完成状态（API 接受 boolean，响应为 0/1） |
| `position` | number | 排序位置（reorder 用） |
| `created_at` | string | 创建时间（UTC, `YYYY-MM-DD HH:MM:SS`） |
| `updated_at` | string | 更新时间 |

### Stats

| 字段 | 类型 |
|---|---|
| `total` | number |
| `done` | number |
| `pending` | number |

## 通用错误格式

所有错误响应统一为：

```json
{ "error": "<机器可读的错误码>" }
```

| HTTP | error code | 说明 |
|---|---|---|
| 400 | `invalid_json` / `invalid_body` / `empty_body` / `invalid_id` / `invalid_ids` / `title_required` / `invalid_title` / `invalid_notes` / `invalid_emoji` / `invalid_priority` / `invalid_due_date` / `invalid_completed` / `invalid_tags` / `unknown_field` / `immutable_field` | 请求参数问题 |
| 401 | `unauthenticated` | 缺少/无效 `Remote-User` |
| 404 | `not_found` | 资源不存在或非本用户所有 |
| 415 | `unsupported_media_type` | 写请求的 `Content-Type` 不是 `application/json` |
| 500 | 内部错误信息 | 未捕获异常 |

> 越权访问其他用户的 todo 返回 **404** 而非 403（不泄露资源存在性）。

## 端点一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/todos` | 列出当前用户 todo + 统计 |
| POST | `/api/todos` | 创建 todo |
| GET | `/api/todos/:id` | 获取单个 todo |
| PATCH | `/api/todos/:id` | 部分更新（严格校验） |
| PUT | `/api/todos/:id` | PATCH 别名 |
| DELETE | `/api/todos/:id` | 删除 |
| POST | `/api/todos/reorder` | 批量重设排序 |

→ 详见 [Todos 端点](todos.zh.md) 和 [Reorder 端点](reorder.zh.md)
