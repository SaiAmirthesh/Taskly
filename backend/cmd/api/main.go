package main

import (
	"Taskly/internal/auth"
	"Taskly/internal/config"
	"Taskly/internal/database"
	"Taskly/internal/database/db"
	"Taskly/internal/server"
	"Taskly/internal/task"
	"log"
)

func main() {

	cfg := config.Load()

	pool, err := database.Connect(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}
	defer pool.Close()

	queries := db.New(pool)

	authService := auth.NewService(queries, cfg.JWTSecret)
	authHandler := auth.NewHandler(authService)

	taskRepo := task.NewRepository(queries)
	taskService := task.NewService(taskRepo)
	taskHandler := task.NewHandler(taskService)
	router := server.NewRouter(taskHandler, authHandler, cfg.JWTSecret)

	log.Printf("Taskly server running on http://localhost:%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
