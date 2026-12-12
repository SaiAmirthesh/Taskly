package task

import (
	"context"
	"errors"
	"time"

	"Taskly/internal/database/db"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
)

var ErrTaskNotFound = errors.New("task not found")

type Repository interface {
	Create(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error)
	GetByID(ctx context.Context, userID, id uuid.UUID) (Task, error)
	List(ctx context.Context, userID uuid.UUID, f ListTasksFilter) ([]Task, error)
	Update(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error)
	UpdateStatus(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error)
	Delete(ctx context.Context, userID, id uuid.UUID) error
}

type postgresRepository struct {
	queries *db.Queries
}

func NewRepository(queries *db.Queries) Repository {
	return &postgresRepository{queries: queries}
}

func (r *postgresRepository) Create(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error) {
	status := req.Status
	if status == "" {
		status = StatusTodo
	}
	priority := req.Priority
	if priority == "" {
		priority = PriorityMedium
	}

	row, err := r.queries.CreateTask(ctx, db.CreateTaskParams{
		UserID:      userID,
		Title:       req.Title,
		Description: req.Description,
		Status:      string(status),
		Priority:    string(priority),
		DueDate:     toPgTimestamptz(req.DueDate),
	})
	if err != nil {
		return Task{}, err
	}
	return mapDBTask(row), nil
}

func (r *postgresRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (Task, error) {
	row, err := r.queries.GetTaskById(ctx, db.GetTaskByIdParams{
		ID:     id,
		UserID: userID,
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Task{}, ErrTaskNotFound
		}
		return Task{}, err
	}
	return mapDBTask(row), nil
}

func (r *postgresRepository) List(ctx context.Context, userID uuid.UUID, f ListTasksFilter) ([]Task, error) {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 20
	}

	rows, err := r.queries.ListTasks(ctx, db.ListTasksParams{
		UserID:  userID,
		Column2: f.Status,
		Column3: f.Priority,
		Column4: f.Search,
		Column5: f.SortBy,
		Limit:   f.Limit,
		Offset:  (f.Page - 1) * f.Limit,
	})
	if err != nil {
		return nil, err
	}
	tasks := make([]Task, 0, len(rows))
	for _, row := range rows {
		tasks = append(tasks, mapDBTask(row))
	}
	return tasks, nil
}

func (r *postgresRepository) Update(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error) {
	row, err := r.queries.UpdateTasks(ctx, db.UpdateTasksParams{
		ID:          id,
		UserID:      userID,
		Title:       req.Title,
		Description: req.Description,
		Status:      string(req.Status),
		Priority:    string(req.Priority),
		DueDate:     toPgTimestamptz(req.DueDate),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Task{}, ErrTaskNotFound
		}
		return Task{}, err
	}
	return mapDBTask(row), nil
}

func (r *postgresRepository) UpdateStatus(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error) {
	row, err := r.queries.UpdateTasksStatus(ctx, db.UpdateTasksStatusParams{
		ID:     id,
		UserID: userID,
		Status: string(status),
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Task{}, ErrTaskNotFound
		}
		return Task{}, err
	}
	return mapDBTask(row), nil
}

func (r *postgresRepository) Delete(ctx context.Context, userID, id uuid.UUID) error {
	// Verify existence first so DELETE returns 404 on unknown IDs
	if _, err := r.GetByID(ctx, userID, id); err != nil {
		return err
	}
	return r.queries.DeleteTasks(ctx, db.DeleteTasksParams{
		ID:     id,
		UserID: userID,
	})
}

func toPgTimestamptz(t *time.Time) pgtype.Timestamptz {
	if t == nil {
		return pgtype.Timestamptz{Valid: false}
	}
	return pgtype.Timestamptz{Time: *t, Valid: true}
}

func mapDBTask(row db.Task) Task {
	var dueDate *time.Time
	if row.DueDate.Valid {
		t := row.DueDate.Time
		dueDate = &t
	}

	return Task{
		ID:          row.ID,
		UserID:      row.UserID,
		Title:       row.Title,
		Description: row.Description,
		Status:      Status(row.Status),
		Priority:    Priority(row.Priority),
		DueDate:     dueDate,
		CreatedAt:   row.CreatedAt.Time,
		UpdatedAt:   row.UpdatedAt.Time,
	}
}
