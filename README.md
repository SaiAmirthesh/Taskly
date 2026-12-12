# Taskly

Full-stack project management and Kanban platform built with a **Go + Gin + PostgreSQL** backend and a **Next.js + Tailwind CSS** frontend, featuring **HttpOnly `SameSite=Lax` JWT cookie** authentication and user-scoped Kanban workflows.

## Features

- **Landing Page (`/`):** Dark charcoal & neon lime-green showcase with workspace preview, team roles, workflow categories, and testimonials.
- **Authentication (`/login`, `/register`):** Split-screen auth pages backed by `bcrypt` password hashing and `HttpOnly`, `SameSite=Lax` JWT cookies (`taskly_token`) to protect tokens from XSS.
- **Kanban Dashboard (`/dashboard`):**
  - Four status columns (`To Do`, `In Progress`, `In Review`, `Completed`) with live completion tracking.
  - Drag-and-drop card transitions (`PATCH /api/v1/tasks/:id`) with optimistic updates.
  - Real-time search, priority filtering (`High`, `Medium`, `Low`), task creation modal, and dedicated task edit/delete page (`/dashboard/tasks/[id]`).
- **Type-Safe Persistence:** PostgreSQL 18 schema managed with `golang-migrate` and compiled to Go via `sqlc` + `pgx/v5`.

## Tech Stack

- **Backend:** Go, Gin, `pgx/v5`, `sqlc`, `golang-migrate`, `golang-jwt/jwt/v5`, `bcrypt`
- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Vitest + React Testing Library
- **Database & Tooling:** PostgreSQL 18 (Docker Compose), `air` (hot reload), Outerbase Studio, GitHub Actions CI

## Project Structure

```text
Taskly/
├── .github/workflows/ci.yml   # GitHub Actions CI (backend + frontend checks & tests)
├── backend/
│   ├── cmd/api/main.go        # API entrypoint
│   ├── internal/
│   │   ├── auth/              # JWT, register/login/logout/me handlers, service, tests
│   │   ├── config/            # Env configuration loader
│   │   ├── database/          # pgxpool setup & sqlc generated code
│   │   ├── middleware/        # HttpOnly cookie / Bearer JWT auth & CORS
│   │   ├── server/            # Gin router setup
│   │   └── task/              # User-scoped task CRUD handlers, service, repo, tests
│   ├── migrations/            # SQL up/down migrations
│   └── queries/               # sqlc SQL queries (users.sql, tasks.sql)
├── frontend/
│   ├── public/                # Static assets (auth-visual.jpg)
│   └── src/
│       ├── app/               # Next.js App Router (/, /login, /register, /dashboard, /api/health)
│       ├── components/        # KanbanBoard, CreateTaskModal, AuthForm + Vitest tests
│       ├── lib/               # Fetch API client (credentials: "include") + tests
│       └── types/             # Shared TypeScript interfaces
├── docs/                      # Postman testing guide & collection
├── docker-compose.yaml        # PostgreSQL 18 container
├── Makefile                   # Unified backend, frontend, DB, and migration commands
└── LICENSE                    # MIT License
```

## Prerequisites

- **Go** (`1.27+`)
- **Node.js** (`22+`) & **npm**
- **Docker & Docker Compose**
- **`make`** (GNU Make)
- **`migrate`** (`golang-migrate`) and **`sqlc`** (for migrations / SQL codegen)
- **`air`** (optional, for Go hot reload)

## Quick Start

1. **Configure backend environment** (`backend/.env`):
   ```env
   PORT=8080
   DATABASE_URL=postgres://taskly:taskly_secret@localhost:5432/taskly?sslmode=disable
   JWT_SECRET=your_secret_key
   ```

   *(Optional)* Configure frontend API URL (`frontend/.env.local`, defaults to `http://localhost:8080`):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8080
   ```

2. **Install dependencies, start PostgreSQL, and run migrations:**
   ```sh
   make setup-all
   ```
   *(Or run step-by-step: `make db-up`, `make migrate-up`, `make fe-install`.)*

3. **Start backend and frontend dev servers (in two terminals):**
   ```sh
   # Terminal 1 — Go API (http://localhost:8080)
   make dev

   # Terminal 2 — Next.js frontend (http://localhost:3000)
   make fe-dev
   ```

## Common Makefile Commands

### General & Full-Stack
```sh
make help          # Show all available targets
make setup-all     # Tidy Go modules, start DB, migrate, generate sqlc, install frontend deps
make check-all     # Run all backend & frontend checks and unit tests
make clean-all     # Remove backend & frontend build artifacts
```

### Backend & Database
```sh
make run           # Run Go API
make dev           # Run Go API with hot reload (air)
make test          # Run backend unit tests
make test-race     # Run backend tests with Go race detector
make check         # Run gofmt, go vet, sqlc vet, and backend tests
make sqlc          # Regenerate Go code from SQL queries
make db-up         # Start PostgreSQL container and wait until healthy
make db-down       # Stop PostgreSQL container
make db-studio     # Open Outerbase Studio on http://localhost:5000
make migrate-up    # Apply all pending migrations
make migrate-down  # Rollback the latest migration
```

### Frontend
```sh
make fe-install    # Install npm dependencies
make fe-dev        # Start Next.js dev server (http://localhost:3000)
make fe-build      # Build Next.js production bundle
make fe-lint       # Run ESLint
make fe-typecheck  # Run TypeScript compiler check
make fe-test       # Run Vitest unit & component tests
make fe-check      # Run typecheck, lint, and Vitest tests
```

## Testing & CI

- **Run all checks and tests locally:**
  ```sh
  make check-all
  ```
- **GitHub Actions CI** ([.github/workflows/ci.yml](./.github/workflows/ci.yml)) runs automatically on pushes and pull requests to `main`:
  - **Backend job:** `gofmt -l .`, `go vet ./...`, `sqlc vet`, `go test -race -v ./...`, `go build ./...`
  - **Frontend job:** `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`

## API Endpoints

- `GET /health` — Backend health check
- `POST /api/v1/auth/register` — Register user & set `taskly_token` cookie (`HttpOnly`, `SameSite=Lax`)
- `POST /api/v1/auth/login` — Authenticate user & set `taskly_token` cookie
- `POST /api/v1/auth/logout` — Clear `taskly_token` cookie
- `GET /api/v1/auth/me` — Get authenticated user profile
- `POST /api/v1/tasks` — Create a task
- `GET /api/v1/tasks` — List/filter/sort/paginate user tasks
- `GET /api/v1/tasks/:id` — Get task by UUID
- `PUT /api/v1/tasks/:id` — Update task
- `PATCH /api/v1/tasks/:id` — Update task status
- `DELETE /api/v1/tasks/:id` — Delete task

See [docs/API_TESTING.md](./docs/API_TESTING.md) and [docs/Taskly.postman_collection.json](./docs/Taskly.postman_collection.json) for Postman testing instructions.

## License

This project is licensed under the [MIT License](./LICENSE).
