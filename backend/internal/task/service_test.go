package task

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
)

// mockRepository implements Repository in-memory for fast unit tests.
type mockRepository struct {
	createFn       func(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error)
	getByIDFn      func(ctx context.Context, userID, id uuid.UUID) (Task, error)
	listFn         func(ctx context.Context, userID uuid.UUID, filter ListTasksFilter) ([]Task, error)
	updateFn       func(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error)
	updateStatusFn func(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error)
	deleteFn       func(ctx context.Context, userID, id uuid.UUID) error
}

func (m *mockRepository) Create(ctx context.Context, userID uuid.UUID, req CreateTaskRequest) (Task, error) {
	return m.createFn(ctx, userID, req)
}

func (m *mockRepository) GetByID(ctx context.Context, userID, id uuid.UUID) (Task, error) {
	return m.getByIDFn(ctx, userID, id)
}

func (m *mockRepository) List(ctx context.Context, userID uuid.UUID, filter ListTasksFilter) ([]Task, error) {
	return m.listFn(ctx, userID, filter)
}

func (m *mockRepository) Update(ctx context.Context, userID, id uuid.UUID, req UpdateTaskRequest) (Task, error) {
	return m.updateFn(ctx, userID, id, req)
}

func (m *mockRepository) UpdateStatus(ctx context.Context, userID, id uuid.UUID, status Status) (Task, error) {
	return m.updateStatusFn(ctx, userID, id, status)
}

func (m *mockRepository) Delete(ctx context.Context, userID, id uuid.UUID) error {
	return m.deleteFn(ctx, userID, id)
}

func TestCreateTask_AppliesDefaults(t *testing.T) {
	userID := uuid.New()
	var capturedReq CreateTaskRequest

	repo := &mockRepository{
		createFn: func(ctx context.Context, uid uuid.UUID, req CreateTaskRequest) (Task, error) {
			if uid != userID {
				t.Errorf("expected userID %s, got %s", userID, uid)
			}
			capturedReq = req
			return Task{
				ID:        uuid.New(),
				UserID:    uid,
				Title:     req.Title,
				Status:    req.Status,
				Priority:  req.Priority,
				CreatedAt: time.Now(),
				UpdatedAt: time.Now(),
			}, nil
		},
	}

	svc := NewService(repo)
	created, err := svc.CreateTask(context.Background(), userID, CreateTaskRequest{
		Title: "Write unit tests",
	})
	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}
	if capturedReq.Status != StatusTodo {
		t.Errorf("expected default status %s, got %s", StatusTodo, capturedReq.Status)
	}
	if capturedReq.Priority != PriorityMedium {
		t.Errorf("expected default priority %s, got %s", PriorityMedium, capturedReq.Priority)
	}
	if created.Title != "Write unit tests" {
		t.Errorf("unexpected title: %s", created.Title)
	}
}

func TestCreateTask_PreservesExplicitValuesAndErrors(t *testing.T) {
	userID := uuid.New()
	wantErr := errors.New("db failure")

	repo := &mockRepository{
		createFn: func(ctx context.Context, uid uuid.UUID, req CreateTaskRequest) (Task, error) {
			if req.Status != StatusReview {
				t.Errorf("expected status %s, got %s", StatusReview, req.Status)
			}
			if req.Priority != PriorityHigh {
				t.Errorf("expected priority %s, got %s", PriorityHigh, req.Priority)
			}
			return Task{}, wantErr
		},
	}

	svc := NewService(repo)
	_, err := svc.CreateTask(context.Background(), userID, CreateTaskRequest{
		Title:    "Explicit values",
		Status:   StatusReview,
		Priority: PriorityHigh,
	})
	if !errors.Is(err, wantErr) {
		t.Fatalf("expected error %v, got %v", wantErr, err)
	}
}

func TestGetTask(t *testing.T) {
	userID := uuid.New()
	taskID := uuid.New()

	t.Run("returns task", func(t *testing.T) {
		repo := &mockRepository{
			getByIDFn: func(ctx context.Context, uid, id uuid.UUID) (Task, error) {
				if uid != userID || id != taskID {
					t.Errorf("unexpected args uid=%s id=%s", uid, id)
				}
				return Task{ID: id, UserID: uid, Title: "Found"}, nil
			},
		}

		svc := NewService(repo)
		got, err := svc.GetTask(context.Background(), userID, taskID)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if got.ID != taskID || got.Title != "Found" {
			t.Errorf("unexpected task: %+v", got)
		}
	})

	t.Run("propagates not found error", func(t *testing.T) {
		repo := &mockRepository{
			getByIDFn: func(ctx context.Context, uid, id uuid.UUID) (Task, error) {
				return Task{}, ErrTaskNotFound
			},
		}

		svc := NewService(repo)
		_, err := svc.GetTask(context.Background(), userID, taskID)
		if !errors.Is(err, ErrTaskNotFound) {
			t.Fatalf("expected ErrTaskNotFound, got %v", err)
		}
	})
}

func TestListTasks_PaginationAndFilters(t *testing.T) {
	userID := uuid.New()
	sampleID := uuid.New()

	t.Run("applies pagination defaults", func(t *testing.T) {
		repo := &mockRepository{
			listFn: func(ctx context.Context, uid uuid.UUID, filter ListTasksFilter) ([]Task, error) {
				if uid != userID {
					t.Errorf("expected userID %s, got %s", userID, uid)
				}
				if filter.Page != 1 || filter.Limit != 20 {
					t.Errorf("expected default page=1, limit=20; got page=%d, limit=%d", filter.Page, filter.Limit)
				}
				return []Task{{ID: sampleID, UserID: uid, Title: "Sample"}}, nil
			},
		}

		svc := NewService(repo)
		tasks, err := svc.ListTasks(context.Background(), userID, ListTasksFilter{})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(tasks) != 1 || tasks[0].ID != sampleID {
			t.Errorf("unexpected tasks returned: %+v", tasks)
		}
	})

	t.Run("preserves explicit filters", func(t *testing.T) {
		want := ListTasksFilter{
			Status:   string(StatusInProgress),
			Priority: string(PriorityHigh),
			Search:   "api",
			SortBy:   "due_date_asc",
			Page:     2,
			Limit:    10,
		}
		repo := &mockRepository{
			listFn: func(ctx context.Context, uid uuid.UUID, filter ListTasksFilter) ([]Task, error) {
				if filter != want {
					t.Errorf("expected filter %+v, got %+v", want, filter)
				}
				return []Task{}, nil
			},
		}

		svc := NewService(repo)
		if _, err := svc.ListTasks(context.Background(), userID, want); err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})
}

func TestUpdateTask(t *testing.T) {
	userID := uuid.New()
	taskID := uuid.New()
	req := UpdateTaskRequest{
		Title:       "Updated title",
		Description: "Updated description",
		Status:      StatusDone,
		Priority:    PriorityLow,
	}

	t.Run("updates task", func(t *testing.T) {
		repo := &mockRepository{
			updateFn: func(ctx context.Context, uid, id uuid.UUID, gotReq UpdateTaskRequest) (Task, error) {
				if uid != userID || id != taskID {
					t.Errorf("unexpected args uid=%s id=%s", uid, id)
				}
				if gotReq.Title != req.Title || gotReq.Status != req.Status || gotReq.Priority != req.Priority {
					t.Errorf("unexpected request: %+v", gotReq)
				}
				return Task{ID: id, UserID: uid, Title: gotReq.Title, Status: gotReq.Status, Priority: gotReq.Priority}, nil
			},
		}

		svc := NewService(repo)
		updated, err := svc.UpdateTask(context.Background(), userID, taskID, req)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if updated.Title != req.Title || updated.Status != StatusDone {
			t.Errorf("unexpected task: %+v", updated)
		}
	})

	t.Run("propagates not found", func(t *testing.T) {
		repo := &mockRepository{
			updateFn: func(ctx context.Context, uid, id uuid.UUID, gotReq UpdateTaskRequest) (Task, error) {
				return Task{}, ErrTaskNotFound
			},
		}

		svc := NewService(repo)
		if _, err := svc.UpdateTask(context.Background(), userID, taskID, req); !errors.Is(err, ErrTaskNotFound) {
			t.Fatalf("expected ErrTaskNotFound, got %v", err)
		}
	})
}

func TestUpdateTaskStatus(t *testing.T) {
	userID := uuid.New()
	taskID := uuid.New()

	t.Run("updates status", func(t *testing.T) {
		repo := &mockRepository{
			updateStatusFn: func(ctx context.Context, uid, id uuid.UUID, status Status) (Task, error) {
				if uid != userID || id != taskID || status != StatusReview {
					t.Errorf("unexpected args uid=%s id=%s status=%s", uid, id, status)
				}
				return Task{ID: id, UserID: uid, Status: status}, nil
			},
		}

		svc := NewService(repo)
		updated, err := svc.UpdateTaskStatus(context.Background(), userID, taskID, StatusReview)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if updated.Status != StatusReview {
			t.Errorf("expected status %s, got %s", StatusReview, updated.Status)
		}
	})

	t.Run("propagates not found", func(t *testing.T) {
		repo := &mockRepository{
			updateStatusFn: func(ctx context.Context, uid, id uuid.UUID, status Status) (Task, error) {
				return Task{}, ErrTaskNotFound
			},
		}

		svc := NewService(repo)
		if _, err := svc.UpdateTaskStatus(context.Background(), userID, taskID, StatusDone); !errors.Is(err, ErrTaskNotFound) {
			t.Fatalf("expected ErrTaskNotFound, got %v", err)
		}
	})
}

func TestDeleteTask(t *testing.T) {
	userID := uuid.New()
	taskID := uuid.New()

	t.Run("deletes task", func(t *testing.T) {
		called := false
		repo := &mockRepository{
			deleteFn: func(ctx context.Context, uid, id uuid.UUID) error {
				called = true
				if uid != userID || id != taskID {
					t.Errorf("unexpected args uid=%s id=%s", uid, id)
				}
				return nil
			},
		}

		svc := NewService(repo)
		if err := svc.DeleteTask(context.Background(), userID, taskID); err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if !called {
			t.Error("expected repository Delete to be called")
		}
	})

	t.Run("propagates not found", func(t *testing.T) {
		repo := &mockRepository{
			deleteFn: func(ctx context.Context, uid, id uuid.UUID) error {
				return ErrTaskNotFound
			},
		}

		svc := NewService(repo)
		if err := svc.DeleteTask(context.Background(), userID, taskID); !errors.Is(err, ErrTaskNotFound) {
			t.Fatalf("expected ErrTaskNotFound, got %v", err)
		}
	})
}
