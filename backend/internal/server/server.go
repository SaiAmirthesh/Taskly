package server

import (
	"Taskly/internal/task"
	"net/http"

	"github.com/gin-gonic/gin"
)

func NewRouter(taskHandler *task.Handler) *gin.Engine {
	r := gin.Default()
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "OK"})
	})

	v1 := r.Group("/api/v1")
	task.RegisterRoutes(v1, taskHandler)
	return r
}
