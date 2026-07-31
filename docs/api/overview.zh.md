> [English](overview.md) | [中文](overview.zh.md)

# API 概览

Base URL：`http://<host>:<port>`（容器内 `http://localhost:3000`）

## 认证

所有 `/api/*` 端点都需要身份。身份从可信代理注入的 `Remote-User` 请求头读取：

```
Remote-User: <username>
```

- 用户名规则：`/^[A-Za-z0-9_.\-@]{1,64}$/`
- **行级隔离**：每个用户只能看到/操作自己 `owner` 的 todo
- 环境变量：
  - `TRUST_PROXY_AUTH=1` — 生产必需，启用 header 信任；未设置时回退单用户模式
  - `DEV_USER` — 单用户模式下的用户名（默认 `dev`）

### 认证错误

| 场景 | HTTP | body |
|---|---|---|
| 缺少 `Remote-User`（且 `TRUST_PROXY_AUTH=1`） | 401 | `{"error":"unauthenticated"}` |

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
| 400 | `invalid_json` / `invalid_body` / `invalid_id` / `invalid_ids` / `title_required` | 请求参数问题 |
| 401 | `unauthenticated` | 缺少/无效 `Remote-User` |
| 404 | `not_found` | 资源不存在或非本用户所有 |
| 500 | 内部错误信息 | 未捕获异常 |

> 越权访问其他用户的 todo 返回 **404** 而非 403（不泄露资源存在性）。

## 端点一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/todos` | 列出当前用户 todo + 统计 |
| POST | `/api/todos` | 创建 todo |
| GET | `/api/todos/:id` | 获取单个 todo |
| PUT | `/api/todos/:id` | 部分更新 |
| DELETE | `/api/todos/:id` | 删除 |
| POST | `/api/todos/reorder` | 批量重设排序 |

→ 详见 [Todos 端点](todos.zh.md) 和 [Reorder 端点](reorder.zh.md)
