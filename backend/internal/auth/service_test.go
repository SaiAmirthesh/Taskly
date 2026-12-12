package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"Taskly/internal/database/db"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"golang.org/x/crypto/bcrypt"
)

type mockRow struct {
	scanFn func(dest ...any) error
}

func (r mockRow) Scan(dest ...any) error {
	return r.scanFn(dest...)
}

type mockDBTX struct {
	queryRowFn func(ctx context.Context, sql string, args ...any) pgx.Row
}

func (m *mockDBTX) Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error) {
	return pgconn.CommandTag{}, nil
}

func (m *mockDBTX) Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error) {
	return nil, nil
}

func (m *mockDBTX) QueryRow(ctx context.Context, sql string, args ...any) pgx.Row {
	return m.queryRowFn(ctx, sql, args...)
}

func TestService_Register(t *testing.T) {
	secret := "test-jwt-secret"
	userID := uuid.New()
	now := time.Now().UTC().Truncate(time.Second)

	t.Run("normalizes input, hashes password, and returns JWT", func(t *testing.T) {
		var capturedName, capturedEmail, capturedHash string

		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				capturedName = args[0].(string)
				capturedEmail = args[1].(string)
				capturedHash = args[2].(string)
				return mockRow{
					scanFn: func(dest ...any) error {
						*(dest[0].(*uuid.UUID)) = userID
						*(dest[1].(*string)) = capturedName
						*(dest[2].(*string)) = capturedEmail
						*(dest[3].(*pgtype.Timestamptz)) = pgtype.Timestamptz{Time: now, Valid: true}
						return nil
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		res, err := svc.Register(context.Background(), RegisterRequest{
			Name:     "  Sai  ",
			Email:    "  SAI@Example.COM ",
			Password: "password123",
		})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if capturedName != "Sai" {
			t.Errorf("expected trimmed name 'Sai', got %q", capturedName)
		}
		if capturedEmail != "sai@example.com" {
			t.Errorf("expected normalized email 'sai@example.com', got %q", capturedEmail)
		}
		if err := bcrypt.CompareHashAndPassword([]byte(capturedHash), []byte("password123")); err != nil {
			t.Errorf("expected valid bcrypt hash, got %v", err)
		}
		if res.User.ID != userID || res.User.Email != "sai@example.com" {
			t.Errorf("unexpected user response: %+v", res.User)
		}
		gotID, err := ValidateTokens(res.Token, secret)
		if err != nil || gotID != userID {
			t.Errorf("expected valid JWT for %s, got id=%s err=%v", userID, gotID, err)
		}
	})

	t.Run("returns ErrEmailTaken on unique constraint violation", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				return mockRow{
					scanFn: func(dest ...any) error {
						return &pgconn.PgError{Code: "23505"}
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		_, err := svc.Register(context.Background(), RegisterRequest{
			Name:     "Sai",
			Email:    "sai@example.com",
			Password: "password123",
		})
		if !errors.Is(err, ErrEmailTaken) {
			t.Fatalf("expected ErrEmailTaken, got %v", err)
		}
	})
}

func TestService_Login(t *testing.T) {
	secret := "test-jwt-secret"
	userID := uuid.New()
	now := time.Now().UTC().Truncate(time.Second)

	hashed, err := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.MinCost)
	if err != nil {
		t.Fatalf("unexpected bcrypt error: %v", err)
	}

	t.Run("authenticates valid credentials", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				if args[0].(string) != "sai@example.com" {
					t.Errorf("expected normalized email query arg, got %v", args[0])
				}
				return mockRow{
					scanFn: func(dest ...any) error {
						*(dest[0].(*uuid.UUID)) = userID
						*(dest[1].(*string)) = "Sai"
						*(dest[2].(*string)) = "sai@example.com"
						*(dest[3].(*string)) = string(hashed)
						*(dest[4].(*pgtype.Timestamptz)) = pgtype.Timestamptz{Time: now, Valid: true}
						return nil
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		res, err := svc.Login(context.Background(), LoginRequest{
			Email:    "  SAI@Example.COM ",
			Password: "password123",
		})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if res.User.ID != userID {
			t.Errorf("expected user ID %s, got %s", userID, res.User.ID)
		}
		if gotID, err := ValidateTokens(res.Token, secret); err != nil || gotID != userID {
			t.Errorf("expected valid JWT for %s, got id=%s err=%v", userID, gotID, err)
		}
	})

	t.Run("returns ErrInvalidCredentials when user does not exist", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				return mockRow{
					scanFn: func(dest ...any) error {
						return pgx.ErrNoRows
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		_, err := svc.Login(context.Background(), LoginRequest{
			Email:    "missing@example.com",
			Password: "password123",
		})
		if !errors.Is(err, ErrInvalidCredentials) {
			t.Fatalf("expected ErrInvalidCredentials, got %v", err)
		}
	})

	t.Run("returns ErrInvalidCredentials on wrong password", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				return mockRow{
					scanFn: func(dest ...any) error {
						*(dest[0].(*uuid.UUID)) = userID
						*(dest[1].(*string)) = "Sai"
						*(dest[2].(*string)) = "sai@example.com"
						*(dest[3].(*string)) = string(hashed)
						*(dest[4].(*pgtype.Timestamptz)) = pgtype.Timestamptz{Time: now, Valid: true}
						return nil
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		_, err := svc.Login(context.Background(), LoginRequest{
			Email:    "sai@example.com",
			Password: "wrong-password",
		})
		if !errors.Is(err, ErrInvalidCredentials) {
			t.Fatalf("expected ErrInvalidCredentials, got %v", err)
		}
	})
}

func TestService_GetProfile(t *testing.T) {
	secret := "test-jwt-secret"
	userID := uuid.New()
	now := time.Now().UTC().Truncate(time.Second)

	t.Run("returns user profile", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				if args[0].(uuid.UUID) != userID {
					t.Errorf("expected userID %s, got %v", userID, args[0])
				}
				return mockRow{
					scanFn: func(dest ...any) error {
						*(dest[0].(*uuid.UUID)) = userID
						*(dest[1].(*string)) = "Sai"
						*(dest[2].(*string)) = "sai@example.com"
						*(dest[3].(*string)) = "hash"
						*(dest[4].(*pgtype.Timestamptz)) = pgtype.Timestamptz{Time: now, Valid: true}
						return nil
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		profile, err := svc.GetProfile(context.Background(), userID)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if profile.ID != userID || profile.Email != "sai@example.com" || profile.Name != "Sai" {
			t.Errorf("unexpected profile: %+v", profile)
		}
	})

	t.Run("returns ErrUserNotFound on pgx.ErrNoRows", func(t *testing.T) {
		mockDB := &mockDBTX{
			queryRowFn: func(ctx context.Context, sql string, args ...any) pgx.Row {
				return mockRow{
					scanFn: func(dest ...any) error {
						return pgx.ErrNoRows
					},
				}
			},
		}

		svc := NewService(db.New(mockDB), secret)
		_, err := svc.GetProfile(context.Background(), userID)
		if !errors.Is(err, ErrUserNotFound) {
			t.Fatalf("expected ErrUserNotFound, got %v", err)
		}
	})
}
