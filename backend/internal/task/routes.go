package task

import "github.com/gin-gonic/gin"

func RegisterRoutes(rg *gin.RouterGroup, h *Handler, authMiddleware gin.HandlerFunc) {
	tasks := rg.Group("/tasks")
	tasks.Use(authMiddleware)
	{
		tasks.POST("", h.Create)
		tasks.GET("", h.GetAll)
		tasks.GET("/:id", h.GetByID)
		tasks.PUT("/:id", h.Update)
		tasks.PATCH("/:id", h.UpdateStatus)
		tasks.DELETE("/:id", h.Delete)
	}
}
