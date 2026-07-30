# Simple Todo

A minimal pixel-art todo web app. Single list, priorities, due dates, drag-to-reorder, filters, PWA installable.

## Stack
- Next.js 14 (App Router) + React 18
- better-sqlite3 (single file DB at `./data/todo.db`)
- Tailwind CSS
- PWA: `manifest.webmanifest` + service worker

## Run locally
```bash
npm install
npm run dev          # http://localhost:3001
```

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

## API
| method | path                | body                                |
|--------|---------------------|-------------------------------------|
| GET    | /api/todos          | —                                   |
| POST   | /api/todos          | `{title, notes?, priority?, due_date?}` |
| GET    | /api/todos/:id      | —                                   |
| PUT    | /api/todos/:id      | partial of `{title, notes, priority, due_date, completed}` |
| DELETE | /api/todos/:id      | —                                   |
| POST   | /api/todos/reorder  | `{ids: number[]}`                   |

Priority: `low` | `medium` | `high`. Date format: `YYYY-MM-DD`.
