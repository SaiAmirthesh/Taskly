# Taskly Makefile

SHELL := /bin/sh
.DEFAULT_GOAL := help

# Project paths & configuration
BACKEND_DIR    := backend
FRONTEND_DIR   := frontend
MIGRATIONS_DIR := $(BACKEND_DIR)/migrations
COMPOSE_FILE   := docker-compose.yaml
MAIN_PKG       := ./cmd/api
APP_NAME       := taskly-api

# Database configuration (matches docker-compose.yaml & backend/.env)
DB_SERVICE   := postgres
DB_CONTAINER := taskly-db
DB_USER      := taskly
DB_NAME      := taskly
STUDIO_PORT  ?= 5000
DATABASE_URL ?= postgres://taskly:taskly_secret@localhost:5432/taskly?sslmode=disable

# Binary extension on Windows
ifeq ($(OS),Windows_NT)
	BIN_EXT := .exe
	NPX     := npx.cmd
	NPM     := npm.cmd
else
	BIN_EXT :=
	NPX     := npx
	NPM     := npm
endif
BINARY := bin/$(APP_NAME)$(BIN_EXT)

.PHONY: help setup setup-all up dev-all check-all clean-all \
	run dev build test test-race test-cover tidy fmt vet lint check clean \
	fe-install fe-ci fe-dev fe-build fe-start fe-lint fe-typecheck fe-test fe-check fe-clean \
	sqlc sqlc-vet \
	db-up db-down db-stop db-restart db-logs db-status db-shell db-reset db-studio \
	migrate-create migrate-up migrate-down migrate-down-all migrate-version migrate-force

##@ General

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*##"; printf "\nUsage:\n  make \033[36m<target>\033[0m\n"} /^[a-zA-Z0-9_-]+:.*?##/ { printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2 } /^##@/ { printf "\n\033[1m%s\033[0m\n", substr($$0, 5) }' $(MAKEFILE_LIST)

setup: tidy db-up migrate-up sqlc ## Initial setup: tidy deps, start DB, migrate, generate sqlc

setup-all: setup fe-install ## Full setup: backend + DB + frontend dependencies

up: db-up run ## Start database and run backend API

dev-all: db-up dev ## Start database and run backend with hot reload (air)

check-all: check fe-check ## Run all backend and frontend checks

clean-all: clean fe-clean ## Clean all backend and frontend build artifacts

##@ Backend (Go)

run: ## Run the backend API
	cd $(BACKEND_DIR) && go run $(MAIN_PKG)

dev: ## Run backend with hot reload using air
	@command -v air >/dev/null 2>&1 || { echo "air not found. Install: go install github.com/air-verse/air@latest"; exit 1; }
	cd $(BACKEND_DIR) && air -build.cmd "go build -o ./tmp/main$(BIN_EXT) $(MAIN_PKG)" -build.entrypoint "./tmp/main$(BIN_EXT)"

build: ## Build the backend binary
	cd $(BACKEND_DIR) && go build -o $(BINARY) $(MAIN_PKG)

test: ## Run backend tests
	cd $(BACKEND_DIR) && go test -v ./...

test-race: ## Run backend tests with race detector
	cd $(BACKEND_DIR) && go test -race -v ./...

test-cover: ## Run backend tests with coverage summary
	cd $(BACKEND_DIR) && go test -coverprofile=coverage.out ./... && go tool cover -func=coverage.out

tidy: ## Tidy and verify Go module dependencies
	cd $(BACKEND_DIR) && go mod tidy && go mod verify

fmt: ## Format Go source files
	cd $(BACKEND_DIR) && go fmt ./...

vet: ## Run go vet static analysis
	cd $(BACKEND_DIR) && go vet ./...

lint: ## Run golangci-lint (if installed)
	@command -v golangci-lint >/dev/null 2>&1 || { echo "golangci-lint not found. Install: https://golangci-lint.run/welcome/install/"; exit 1; }
	cd $(BACKEND_DIR) && golangci-lint run ./...

check: fmt vet sqlc-vet test ## Run formatting, vet, sqlc check, and tests

clean: ## Remove build artifacts and temporary files
	rm -rf $(BACKEND_DIR)/bin $(BACKEND_DIR)/tmp $(BACKEND_DIR)/coverage.out $(BACKEND_DIR)/coverage.html

##@ Frontend (Next.js)

fe-install: ## Install frontend dependencies (npm install)
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) install

fe-ci: ## Clean-install frontend dependencies from lockfile
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) ci

fe-dev: ## Run Next.js frontend dev server
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) run dev

fe-build: ## Build Next.js frontend for production
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) run build

fe-start: ## Start Next.js production server
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) run start

fe-lint: ## Run ESLint on frontend
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) run lint

fe-typecheck: ## Run TypeScript type check on frontend
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPX) tsc --noEmit

fe-test: ## Run frontend unit tests (Vitest)
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js first."; exit 1; }
	cd $(FRONTEND_DIR) && $(NPM) test

fe-check: fe-typecheck fe-lint fe-test ## Run frontend typecheck, lint, and tests

fe-clean: ## Remove Next.js build artifacts
	rm -rf $(FRONTEND_DIR)/.next $(FRONTEND_DIR)/out

##@ SQLC

sqlc: ## Generate Go database code from SQL queries
	@command -v sqlc >/dev/null 2>&1 || { echo "sqlc not found. Install: go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest"; exit 1; }
	cd $(BACKEND_DIR) && sqlc generate

sqlc-vet: ## Validate SQL queries against migrations
	@command -v sqlc >/dev/null 2>&1 || { echo "sqlc not found. Install: go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest"; exit 1; }
	cd $(BACKEND_DIR) && sqlc vet

##@ Docker & Database

db-up: ## Start PostgreSQL container and wait until healthy
	docker compose -f $(COMPOSE_FILE) up -d --wait

db-down: ## Stop and remove database containers (keeps volume)
	docker compose -f $(COMPOSE_FILE) down

db-stop: ## Stop database container without removing it
	docker compose -f $(COMPOSE_FILE) stop

db-restart: ## Restart database container
	docker compose -f $(COMPOSE_FILE) restart

db-logs: ## Tail PostgreSQL container logs
	docker compose -f $(COMPOSE_FILE) logs -f $(DB_SERVICE)

db-status: ## Show database container status
	docker compose -f $(COMPOSE_FILE) ps

db-shell: ## Open interactive psql shell inside database container
	docker compose -f $(COMPOSE_FILE) exec $(DB_SERVICE) psql -U $(DB_USER) -d $(DB_NAME)

db-reset: ## Wipe database volume and recreate a fresh database
	docker compose -f $(COMPOSE_FILE) down -v
	docker compose -f $(COMPOSE_FILE) up -d --wait

db-studio: ## Open Outerbase Studio web UI for the database (http://localhost:5000)
	@command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js to use Outerbase Studio."; exit 1; }
	@mkdir -p $(BACKEND_DIR)/tmp
	@DATABASE_URL="$(DATABASE_URL)" node -e 'const fs=require("fs"),u=new URL(process.env.DATABASE_URL);fs.writeFileSync("$(BACKEND_DIR)/tmp/outerbase.json",JSON.stringify({driver:"postgres",connection:{host:u.hostname,port:Number(u.port||5432),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:u.pathname.replace(/^\//,"")}},null,2));'
	$(NPX) --yes @outerbase/studio --config $(BACKEND_DIR)/tmp/outerbase.json --port $(STUDIO_PORT)

##@ Migrations (golang-migrate)

migrate-create: ## Create new migration (usage: make migrate-create name=create_tasks)
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	@test -n "$(name)" || { echo "Error: name is required. Usage: make migrate-create name=create_tasks"; exit 1; }
	migrate create -ext sql -dir $(MIGRATIONS_DIR) -seq $(name)

migrate-up: ## Apply all pending up migrations
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	migrate -path $(MIGRATIONS_DIR) -database "$(DATABASE_URL)" up

migrate-down: ## Rollback the most recent migration
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	migrate -path $(MIGRATIONS_DIR) -database "$(DATABASE_URL)" down 1

migrate-down-all: ## Rollback all migrations
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	migrate -path $(MIGRATIONS_DIR) -database "$(DATABASE_URL)" down -all

migrate-version: ## Show current migration version
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	migrate -path $(MIGRATIONS_DIR) -database "$(DATABASE_URL)" version

migrate-force: ## Force migration version (usage: make migrate-force version=1)
	@command -v migrate >/dev/null 2>&1 || { echo "migrate not found. Install: go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest"; exit 1; }
	@test -n "$(version)" || { echo "Error: version is required. Usage: make migrate-force version=1"; exit 1; }
	migrate -path $(MIGRATIONS_DIR) -database "$(DATABASE_URL)" force $(version)
