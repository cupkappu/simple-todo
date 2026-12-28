<div align="center">

<img src="docs/_media/logo.png" alt="Simple Todo logo" width="128" height="128" />

# Simple Todo

**A pixel-art todo list that fits in a single Docker container.**

Write rich notes in Markdown, including GFM task lists (`- [ ]` / `- [x`]) that
toggle in place. Drag to reorder, filter, set priority & due date, install as a
PWA, and self-host behind your existing reverse-proxy SSO.

![preview](docs/_media/preview.png)

</div>

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-18-149eca?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker)](docker-compose.yml)

</div>

---

## Features

- **Markdown notes** — write `# headings`, `**bold**`, lists, code blocks, and
  `> quotes` in any todo. GFM task lists (`- [ ] sub-task`) render as
  interactive checkboxes that flip back into the source when you click them.
- **Drag to reorder**, priority stripes (low / medium / high), due dates with
  overdue & today indicators.
- **Three filters** — `all`, `todo`, `done` — with completion animation and
  particle effects.
- **Single-file SQLite** via `better-sqlite3`. Backup is a `cp` of one file.
- **PWA installable** — service worker, manifest, offline cache.
- **Per-user isolation** — every row is owned by a user; queries are
  scoped to the current owner so users on the same instance can't see each
  other's todos.
- **Trusted-header SSO** — auth via `Remote-User` (Authelia, Authentik,
  oauth2-proxy). Falls back to single-user dev mode when unset.
- **Single-container Docker** — `node:standalone` build, no sidecar
  database, no external services.

## Quick start

### Local development

```bash
npm install
npm run dev          # http://localhost:3001
```

No reverse proxy? The app falls back to single-user mode with username `dev`
(override with `DEV_USER`).

### Production (Docker)

```bash
docker compose up -d --build
# http://localhost:3001
```

The compose file maps host `3001` to container `3000` (host 3000 is often taken).
Database is persisted in the `todo-data` named volume, mounted at `/app/data`.

To deploy behind Authelia / Authentik, set `TRUST_PROXY_AUTH=1` and make sure
your reverse proxy forwards the `Remote-User` header (see [docs](docs/guide.md)).

## Configuration

All configuration is via environment variables. None are required for a basic
local run.

| Variable            | Required | Default          | Description                                                                  |
| ------------------- | -------- | ---------------- | ---------------------------------------------------------------------------- |
| `TRUST_PROXY_AUTH`  | prod     | —                | Set to `1` to trust the `Remote-User` header from your reverse proxy.        |
| `DEV_USER`          | no       | `dev`            | Username used in single-user (no-proxy) dev mode.                            |
| `DB_PATH`           | no       | `./data/todo.db` | SQLite file location. The directory is created if missing.                   |
| `LEGACY_OWNER`      | no       | —                | On first boot, assign any pre-migration rows (owner = `''`) to this user.   |
| `AGENT_TOKEN`       | no       | —                | Bearer token for agent/machine access; requests act as `AGENT_OWNER`.       |
| `AGENT_OWNER`       | no       | `cup`            | Owner assigned to bearer-token requests (falls back to `LEGACY_OWNER`).     |
| `PORT`              | no       | `3000`           | Override the listen port inside the container.                              |

## Tech stack

- **[Next.js 14](https://nextjs.org)** App Router + React 18 + TypeScript
- **[Tailwind CSS](https://tailwindcss.com)** with a custom pixel-art palette
- **[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)** — embedded
  SQLite, synchronous, single file
- **[react-markdown](https://github.com/remarkjs/react-markdown)** +
  **[remark-gfm](https://github.com/remarkjs/remark-gfm)** — Markdown rendering
  with GFM task lists
- **Pixel UI** — `Fusion Pixel Font` 12px proportional (SIL OFL 1.1)
- **Auth**: trusted-header SSO (`Remote-User`); dev fallback to single user

## Project structure

```
.
├── src/
│   ├── app/                Next.js App Router (pages + API routes)
│   │   ├── api/todos/      REST endpoints (list/create/update/delete/reorder)
│   │   └── page.tsx        Main UI
│   ├── components/         Client components (TodoItem, TodoInput, …)
│   └── lib/                db, todos, api, auth, types, validate
├── data/                   SQLite database (gitignored)
├── docs/                   Docsify documentation site
├── public/                 Static assets, PWA manifest, service worker
├── scripts/                Migration & backup helpers
├── docker-compose.yml
├── Dockerfile              Multi-stage standalone Next.js build
└── next.config.mjs
```

## Documentation

Full docs are served from `/docs/` when the app is running, and also published
at <https://cupkappu.github.io/simple-todo/>.

- [Quick start & deployment](docs/guide.md)
- [API reference](docs/api/overview.md)

## API at a glance

| Method | Path                  | Body                       | Returns           |
| ------ | --------------------- | -------------------------- | ----------------- |
| GET    | `/api/todos`          | —                          | `{ todos, stats }`|
| POST   | `/api/todos`          | `{ title, notes?, ... }`   | `Todo`            |
| GET    | `/api/todos/:id`      | —                          | `Todo`            |
| PATCH  | `/api/todos/:id`      | partial `Todo`             | updated `Todo`    |
| PUT    | `/api/todos/:id`      | alias of PATCH             | updated `Todo`    |
| DELETE | `/api/todos/:id`      | —                          | `{ ok: true }`    |
| POST   | `/api/todos/reorder`  | `{ ids: number[] }`        | `204`             |
| GET    | `/api/tokens`         | —                          | `{ tokens }`      |
| POST   | `/api/tokens`         | `{ name? }`                | token (shown once)|
| DELETE | `/api/tokens/:id`     | —                          | `{ ok: true }`    |

All endpoints scope results to the authenticated user. Cross-owner access
returns 404 (never 500, never leaks existence). `PATCH /api/todos/:id` only
changes fields present in the body (`title`, `notes`, `emoji`, `priority`,
`due_date`, `completed`, `tags`); unknown or immutable fields are rejected with
400. See the [API reference](docs/api/todos.md) for request/error examples.

A signed-in user can mint a personal API token via `POST /api/tokens` and then
send `Authorization: Bearer <token>`; that token acts as exactly its owner.
Token management is session-only (bearer requests get 403).

## Roadmap

- [x] Markdown notes with GFM task-list toggles
- [x] Drag-to-reorder + filter + completion animation
- [x] Trusted-header SSO with per-user isolation
- [x] Single-container Docker with persistent SQLite volume
- [ ] iCal export
- [ ] WebDAV sync (optional, opt-in)
- [ ] Optional Postgres adapter for multi-instance deploys

## Contributing

Issues and pull requests are welcome. For non-trivial changes, please open an
issue first to discuss what you'd like to change.

```bash
npm install
npm run dev       # http://localhost:3001 — hot reload
npm run build     # production build to .next/standalone
npm run lint
```

## License

Source-available under [MITNC-1.0 (MIT + NO CLAUDE)](LICENSE) — © 2026 cupkappu.
`MITNC-1.0` is not OSI Open Source or FSF Free Software: it grants MIT-style
permissions to everyone except Anthropic, PBC and its affiliates as defined in
Section 2 of [LICENSE](LICENSE). The canonical license text is from
[the-shop/mitnc](https://github.com/the-shop/mitnc/blob/main/LICENSE).

Third-party components remain under their original licenses: Fusion Pixel Font
under SIL OFL 1.1 (`public/fonts/fusion-pixel-font-OFL.txt`), Dotto Emoji under
CC BY-SA 4.0 (`public/emoji/dotto/LICENSE.md`), and npm dependencies as recorded
in `package-lock.json`.

## Acknowledgments

- [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font) by
  TakWolf — SIL OFL 1.1
- [Dotto Emoji](https://github.com/meritite-union/dotto-emoji) by Henry
  Chandler and the Meritite Union — CC BY-SA 4.0 (see
  `public/emoji/dotto/LICENSE.md` for the full text)
- [react-markdown](https://github.com/remarkjs/react-markdown) and
  [remark-gfm](https://github.com/remarkjs/remark-gfm) by the unified.js team
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) by Joshua Wise
