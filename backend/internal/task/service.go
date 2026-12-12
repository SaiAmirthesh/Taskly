package task

import (
	"context"

	"github.com/google/uuid"
)

type Service interface {
	CreateTask(ctx context.Context, req CreateTaskRequest) (Task, error)
	GetTask(ctx context.Context, id uuid.UUID) (Task, error)
	ListTasks(ctx context.Context, filter ListTasksFilter) ([]Task, error)
	UpdateTask(ctx context.Context, id uuid.UUID, req UpdateTaskRequest) (Task, error)
	UpdateTaskStatus(ctx context.Context, id uuid.UUID, status Status) (Task, error)
	DeleteTask(ctx context.Context, id uuid.UUID) error
}

type service struct {
	repo Repository
}

func NewSerice(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) CreateTask(ctx context.Context, req CreateTaskRequest) (Task, error) {
	if req.Status == "" {
		req.Status = StatusTodo
	}
	if req.Priority == "" {
		req.Priority = PriorityMedium
	}
	return s.repo.Create(ctx, req)
}

func (s *service) GetTask(ctx context.Context, id uuid.UUID) (Task, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *service) ListTasks(ctx context.Context, filter ListTasksFilter) ([]Task, error) {
	return s.repo.List(ctx, filter)
}

func (s *service) UpdateTask(ctx context.Context, id uuid.UUID, req UpdateTaskRequest) (Task, error) {
	return s.repo.Update(ctx, id, req)
}

func (s *service) UpdateTaskStatus(ctx context.Context, id uuid.UUID, status Status) (Task, error) {
	return s.repo.UpdateStatus(ctx, id, status)
}

func (s *service) DeleteTask(ctx context.Context, id uuid.UUID) error {
	return s.repo.Delete(ctx, id)
}
