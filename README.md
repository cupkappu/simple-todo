# Simple Todo

极简像素风 Todo Web App：单一列表、优先级、截止日期、拖拽排序、过滤、PWA 可安装。

## 快速开始

```bash
npm install
npm run dev          # http://localhost:3001
```

Docker:
```bash
docker compose up -d --build
# http://localhost:3001
```

## 文档

完整文档站（Docsify）：`/docs/` — 本地运行 `npm run dev` 后访问 http://localhost:3001/docs/

- [快速开始](/docs/#/guide)
- [API 参考](/docs/#/api/overview)

## 技术栈

- Next.js 14 (App Router) + React 18 + Tailwind CSS
- better-sqlite3（单文件 DB，`./data/todo.db`）
- 认证：trusted-header SSO（`Remote-User`，如 Authelia）
- PWA + Docker 单容器部署

## 关键配置

| 变量 | 说明 |
|---|---|
| `TRUST_PROXY_AUTH=1` | 生产必需，信任 `Remote-User` 头 |
| `DEV_USER` | 单用户模式用户名（默认 `dev`） |
| `DB_PATH` | SQLite 路径（默认 `./data/todo.db`） |
| `LEGACY_OWNER` | 迁移时把旧数据归到指定用户 |
