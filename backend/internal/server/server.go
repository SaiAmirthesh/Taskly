package server

import (
	"net/http"

	"Taskly/internal/auth"
	"Taskly/internal/middleware"
	"Taskly/internal/task"

	"github.com/gin-gonic/gin"
)

func NewRouter(taskHandler *task.Handler, authHandler *auth.Handler, jwtSecret string) *gin.Engine {
	r := gin.Default()

	r.Use(middleware.CORS([]string{"http://localhost:3000", "http://localhost:5173"}))

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	authMiddleware := middleware.AuthRequired(jwtSecret)

	v1 := r.Group("/api/v1")
	auth.RegisterRoutes(v1, authHandler, authMiddleware)
	task.RegisterRoutes(v1, taskHandler, authMiddleware)

	return r
}
