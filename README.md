# Taskly

A simple task management REST API built with Go, Gin, PostgreSQL, `sqlc`, and JWT authentication.

## Tech Stack

- **Backend:** Go, Gin, pgx/v5, `sqlc`, `golang-migrate`
- **Database:** PostgreSQL 18 (Docker Compose)
- **Auth:** JWT (`golang-jwt/jwt/v5`) + `bcrypt`

## Prerequisites

- Go
- Docker & Docker Compose
- `migrate` (`golang-migrate`) and `sqlc` (for migrations / query generation)
- `air` (optional, for hot reload)

## Quick Start

1. **Configure environment** (`backend/.env`):
   ```env
   PORT=8080
   DATABASE_URL=postgres://taskly:taskly_secret@localhost:5432/taskly?sslmode=disable
   JWT_SECRET=your_secret_key
   ```

2. **Start PostgreSQL and apply migrations:**
   ```sh
   make db-up
   make migrate-up
   ```

3. **Run the API:**
   ```sh
   make run
   # or with hot reload:
   make dev
   ```

   Server starts at `http://localhost:8080`.

## Common Commands

```sh
make help         # List all available commands
make db-up        # Start PostgreSQL container
make db-down      # Stop PostgreSQL container
make db-studio    # Open Outerbase Studio on http://localhost:5000
make migrate-up   # Apply database migrations
make sqlc         # Regenerate Go code from SQL queries
make test         # Run unit tests
make check        # Run fmt, vet, sqlc-vet, and tests
```

## API Endpoints

- `GET /health` — Health check
- `POST /api/v1/auth/register` — Register a new user
- `POST /api/v1/auth/login` — Log in and receive a JWT
- `GET /api/v1/auth/me` — Get current user profile (requires Bearer token)
- `POST /api/v1/tasks` — Create a task (requires Bearer token)
- `GET /api/v1/tasks` — List/filter/sort/paginate user tasks (requires Bearer token)
- `GET /api/v1/tasks/:id` — Get a task by ID (requires Bearer token)
- `PUT /api/v1/tasks/:id` — Update a task (requires Bearer token)
- `PATCH /api/v1/tasks/:id` — Update task status (requires Bearer token)
- `DELETE /api/v1/tasks/:id` — Delete a task (requires Bearer token)

See [docs/API_TESTING.md](./docs/API_TESTING.md) and [docs/Taskly.postman_collection.json](./docs/Taskly.postman_collection.json) for Postman testing instructions.

## License

This project is licensed under the [MIT License](./LICENSE).
