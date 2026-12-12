package task

import (
	"context"

	"github.com/google/uuid"
)

type Service interface {
	CreateTask(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error)
	GetTask(ctx context.Context, userID, id uuid.UUID) (Task, error)
	ListTasks(ctx context.Context, userID uuid.UUID, filter ListTasksFilter) ([]Task, error)
	UpdateTask(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error)
	UpdateTaskStatus(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error)
	DeleteTask(ctx context.Context, userID, id uuid.UUID) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) CreateTask(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error) {
	if req.Status == "" {
		req.Status = StatusTodo
	}
	if req.Priority == "" {
		req.Priority = PriorityMedium
	}
	return s.repo.Create(ctx, userID, req)
}

func (s *service) GetTask(ctx context.Context, userID, id uuid.UUID) (Task, error) {
	return s.repo.GetByID(ctx, userID, id)
}

func (s *service) ListTasks(ctx context.Context, userID uuid.UUID, filter ListTasksFilter) ([]Task, error) {
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.Limit < 1 {
		filter.Limit = 20
	}
	return s.repo.List(ctx, userID, filter)
}

func (s *service) UpdateTask(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error) {
	return s.repo.Update(ctx, userID, id, req)
}

func (s *service) UpdateTaskStatus(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error) {
	return s.repo.UpdateStatus(ctx, userID, id, status)
}

func (s *service) DeleteTask(ctx context.Context, userID, id uuid.UUID) error {
	return s.repo.Delete(ctx, userID, id)
}
