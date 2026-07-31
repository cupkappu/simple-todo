# Simple Todo

A minimal pixel-art todo web app. Single list, priorities, due dates, drag-to-reorder, filters, PWA installable.

## Stack
- Next.js 14 (App Router) + React 18
- better-sqlite3 (single file DB at `./data/todo.db`)
- Tailwind CSS
- PWA: `manifest.webmanifest` + service worker
- Auth: trusted-header SSO (`Remote-User`), e.g. Authelia

## Run locally
```bash
npm install
npm run dev          # http://localhost:3001
```

Without a reverse proxy, auth falls back to a single user (`dev`, or `DEV_USER` env).

## Run production build
```bash
npm run build        # writes .next/standalone
node .next/standalone/server.js
# override port: PORT=3001 node .next/standalone/server.js
```

## Docker
```bash
docker compose up -d --build
# http://localhost:3001
```

The compose file maps host `3001 -> container 3000` because port 3000 is taken on this machine. Edit `docker-compose.yml` if you want a different host port.

DB persists in the `todo-data` named volume mounted at `/app/data`.

---

# API 文檔

Base URL: `http://<host>:<port>`（容器內 `http://localhost:3000`）

## 認證

所有 `/api/*` 端點都需要身份。身份從可信代理注入的 `Remote-User` 請求頭讀取：

```
Remote-User: <username>
```

- 用戶名規則：`/^[A-Za-z0-9_.\-@]{1,64}$/`
- **行級隔離**：每個用戶只能看到/操作自己 `owner` 的 todo
- 環境變量：
  - `TRUST_PROXY_AUTH=1` — 生產必需，啟用 header 信任；未設置時回退單用戶模式
  - `DEV_USER` — 單用戶模式下的用戶名（默認 `dev`）

### 認證錯誤

| 場景 | HTTP | body |
|---|---|---|
| 缺少 `Remote-User`（且 `TRUST_PROXY_AUTH=1`） | 401 | `{"error":"unauthenticated"}` |

## 數據模型

### Todo

| 欄位 | 類型 | 說明 |
|---|---|---|
| `id` | number | 自增主鍵 |
| `owner` | string | 所屬用戶（由 `Remote-User` 決定，不可通過 API 修改） |
| `title` | string | 標題，必填，≤200 字符 |
| `notes` | string \| null | 備註，≤5000 字符 |
| `priority` | `"low"` \| `"medium"` \| `"high"` | 優先級，默認 `"medium"` |
| `due_date` | string \| null | 截止日期，格式 `YYYY-MM-DD` |
| `completed` | 0 \| 1 | 完成狀態（API 接受 boolean，響應為 0/1） |
| `position` | number | 排序位置（reorder 用） |
| `created_at` | string | 創建時間（UTC, `YYYY-MM-DD HH:MM:SS`） |
| `updated_at` | string | 更新時間 |

### Stats

| 欄位 | 類型 |
|---|---|
| `total` | number |
| `done` | number |
| `pending` | number |

## 端點

### GET `/api/todos`

列出當前用戶的全部 todo（按 `completed ASC, position ASC, id ASC` 排序）+ 統計。

**200 響應**:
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

### POST `/api/todos`

創建 todo。

**請求體**（JSON）:
| 欄位 | 必填 | 類型 | 說明 |
|---|---|---|---|
| `title` | ✓ | string | ≤200 字符，非空白 |
| `notes` | | string \| null | ≤5000 字符 |
| `priority` | | `"low"` \| `"medium"` \| `"high"` | 默認 `"medium"` |
| `due_date` | | string \| null | `YYYY-MM-DD` |

**201 響應**: 創建的完整 Todo 對象（含 `owner`、`position`、時間戳）。

**錯誤**:
| HTTP | body | 觸發 |
|---|---|---|
| 400 | `{"error":"invalid_json"}` | JSON 解析失敗 |
| 400 | `{"error":"invalid_body"}` | body 不是對象 |
| 400 | `{"error":"title_required"}` | title 缺失/空白 |
| 401 | `{"error":"unauthenticated"}` | 未認證 |

### GET `/api/todos/:id`

**200 響應**: 單個 Todo。
**錯誤**: `400 invalid_id`（id 非法）、`404 not_found`（不存在或**不屬於當前用戶**）、`401`。

### PUT `/api/todos/:id`

部分更新（只更新請求中包含的欄位）。

**請求體**（JSON，全部可選）:
| 欄位 | 類型 | 說明 |
|---|---|---|
| `title` | string | ≤200 字符 |
| `notes` | string \| null | ≤5000 字符；傳 `null` 清空 |
| `priority` | `"low"` \| `"medium"` \| `"high"` | |
| `due_date` | string \| null | `YYYY-MM-DD`；傳 `null` 清空 |
| `completed` | boolean | 完成/取消完成 |

**200 響應**: 更新後的完整 Todo。
**錯誤**: `400`、`404 not_found`（不存在或非本用戶）、`401`。

> 越權訪問其他用戶的 todo 返回 **404** 而非 403（不洩露資源存在性）。

### DELETE `/api/todos/:id`

**200 響應**: `{"ok":true}`
**錯誤**: `400 invalid_id`、`404 not_found`（不存在或非本用戶）、`401`。

### POST `/api/todos/reorder`

批量重設排序位置（僅限當前用戶的 todo）。

**請求體**:
```json
{ "ids": [3, 1, 2] }
```
`ids` 為當前用戶全部（未完成）todo 的新順序，按陣列順序賦予 `position` 0..n-1。

**200 響應**: `{"ok":true}`
**錯誤**: `400 invalid_ids`（非整數陣列）、`401`。

## 通用錯誤格式

所有錯誤響應統一為：
```json
{ "error": "<機器可讀的錯誤碼>" }
```

| HTTP | error code | 說明 |
|---|---|---|
| 400 | `invalid_json` / `invalid_body` / `invalid_id` / `invalid_ids` / `title_required` | 請求參數問題 |
| 401 | `unauthenticated` | 缺少/無效 `Remote-User` |
| 404 | `not_found` | 資源不存在或非本用戶所有 |
| 500 | 內部錯誤訊息 | 未捕獲異常 |
