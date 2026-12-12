package task

import "time"

type CreateTaskRequest struct {
	Title       string     `json:"title" binding:"required,min=1,max=255"`
	Description string     `json:"description"`
	Status      Status     `json:"status" binding:"omitempty,oneof=TODO IN_PROGRESS REVIEW DONE"`
	Priority    Priority   `json:"priority" binding:"omitempty,oneof=LOW MEDIUM HIGH"`
	DueDate     *time.Time `json:"due_date"`
}

type UpdateTaskRequest struct {
	Title       string     `json:"title" binding:"required,min=1,max=255"`
	Description string     `json:"description"`
	Status      Status     `json:"status" binding:"required,oneof=TODO IN_PROGRESS REVIEW DONE"`
	Priority    Priority   `json:"priority" binding:"required,oneof=LOW MEDIUM HIGH"`
	DueDate     *time.Time `json:"due_date"`
}

type UpdateStatusRequest struct {
	Status Status `json:"status" binding:"required,oneof=TODO IN_PROGRESS REVIEW DONE"`
}

type ListTasksFilter struct {
	Status   string `form:"status" binding:"omitempty,oneof=TODO IN_PROGRESS REVIEW DONE"`
	Priority string `form:"priority" binding:"omitempty,oneof=LOW MEDIUM HIGH"`
	Search   string `form:"search"`
	SortBy   string `form:"sort_by" binding:"omitempty,oneof=due_date_asc due_date_desc created_at_asc created_at_desc"`
	Page     int32  `form:"page,default=1" binding:"min=1"`
	Limit    int32  `form:"limit,default=20" binding:"min=1,max=100"`
}

type PaginationMeta struct {
	Page       int   `json:"page"`
	Limit      int   `json:"limit"`
	TotalItems int64 `json:"total_items"`
	TotalPages int   `json:"total_pages"`
}

type TaskListResponse struct {
	Data []Task         `json:"data"`
	Meta PaginationMeta `json:"meta"`
}
