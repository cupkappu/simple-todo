> [English](guide.md) | [中文](guide.zh.md)

# 快速开始

## 本地开发

```bash
npm install
npm run dev          # http://localhost:3001
```

无反向代理时，认证回退到单用户模式：用户名为 `dev`（可用 `DEV_USER` 环境变量覆盖）。

## 生产构建

```bash
npm run build        # 产出 .next/standalone
node .next/standalone/server.js
# 覆盖端口：PORT=3001 node .next/standalone/server.js
```

## Docker 部署

```bash
docker compose up -d --build
# http://localhost:3001
```

compose 文件将 host `3001` 映射到容器 `3000`（本机 3000 被占用）。改端口编辑 `docker-compose.yml`。

数据库持久化在 `todo-data` named volume，挂载到 `/app/data`。

### 环境变量

| 变量 | 必填 | 默认 | 说明 |
|---|---|---|---|
| `TRUST_PROXY_AUTH` | 生产必填 | — | 设为 `1` 才信任 `Remote-User` 请求头 |
| `DEV_USER` | 否 | `dev` | 单用户模式下的用户名 |
| `DB_PATH` | 否 | `./data/todo.db` | SQLite 文件路径 |
| `LEGACY_OWNER` | 否 | — | 首次迁移时把旧数据（owner 为空）归到指定用户 |
| `AGENT_TOKEN` | 否 | — | agent／机器访问用的 bearer token，请求归属 `AGENT_OWNER` |
| `AGENT_OWNER` | 否 | `cup` | token 请求的归属用户（回退 `LEGACY_OWNER`） |
| `PORT` | 否 | `3000` | 覆盖容器内监听端口 |

## 反向代理配置（Authelia）

后端信任代理注入的 `Remote-User` 请求头，nginx 需原样转发：

```nginx
proxy_set_header Remote-User $remote_user;
```

Authelia 默认注入该头。未登录用户会被重定向到登录页。
