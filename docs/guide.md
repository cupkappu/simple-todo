> [English](guide.md) | [中文](guide.zh.md)

# Quick Start

## Local development

```bash
npm install
npm run dev          # http://localhost:3001
```

Without a reverse proxy, authentication falls back to single-user mode with
username `dev` (override via the `DEV_USER` environment variable).

## Production build

```bash
npm run build        # outputs to .next/standalone
node .next/standalone/server.js
# Override the port:  PORT=3001 node .next/standalone/server.js
```

## Docker deployment

```bash
docker compose up -d --build
# http://localhost:3001
```

The compose file maps host `3001` to container `3000` (host 3000 is often
taken). Edit `docker-compose.yml` to change the port.

The database is persisted in the `todo-data` named volume, mounted at
`/app/data` inside the container.

### Environment variables

| Variable          | Required | Default          | Description                                                                                       |
| ----------------- | -------- | ---------------- | ------------------------------------------------------------------------------------------------- |
| `TRUST_PROXY_AUTH`| prod     | —                | Set to `1` to trust the `Remote-User` header from your reverse proxy.                             |
| `DEV_USER`        | no       | `dev`            | Username used in single-user (no-proxy) dev mode.                                                 |
| `DB_PATH`         | no       | `./data/todo.db` | SQLite file path. The parent directory is created if missing.                                     |
| `LEGACY_OWNER`    | no       | —                | On first boot, assign any pre-migration rows (owner = `''`) to this user.                       |
| `AGENT_TOKEN`     | no       | —                | Bearer token for agent/machine access; requests act as `AGENT_OWNER`.                            |
| `AGENT_OWNER`     | no       | `cup`            | Owner assigned to bearer-token requests (falls back to `LEGACY_OWNER`).                          |
| `PORT`            | no       | `3000`           | Override the listen port inside the container.                                                    |

## Reverse proxy (Authelia)

The backend trusts the `Remote-User` header injected by your proxy. Forward it
verbatim in nginx:

```nginx
proxy_set_header Remote-User $remote_user;
```

Authelia injects this header by default. Unauthenticated users are redirected
to the login page.
