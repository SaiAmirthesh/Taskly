package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type mockAuthService struct {
	registerFn   func(ctx context.Context, req RegisterRequest) (AuthResponse, error)
	loginFn      func(ctx context.Context, req LoginRequest) (AuthResponse, error)
	getProfileFn func(ctx context.Context, userID uuid.UUID) (UserResponse, error)
}

func (m *mockAuthService) Register(ctx context.Context, req RegisterRequest) (AuthResponse, error) {
	return m.registerFn(ctx, req)
}

func (m *mockAuthService) Login(ctx context.Context, req LoginRequest) (AuthResponse, error) {
	return m.loginFn(ctx, req)
}

func (m *mockAuthService) GetProfile(ctx context.Context, userID uuid.UUID) (UserResponse, error) {
	return m.getProfileFn(ctx, userID)
}

func TestHandler_Register(t *testing.T) {
	gin.SetMode(gin.TestMode)
	userID := uuid.New()

	t.Run("returns 201 on valid registration", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			registerFn: func(ctx context.Context, req RegisterRequest) (AuthResponse, error) {
				return AuthResponse{
					Token: "jwt-token",
					User:  UserResponse{ID: userID, Name: req.Name, Email: req.Email, CreatedAt: time.Now()},
				}, nil
			},
		})

		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"Sai","email":"sai@example.com","password":"password123"}`))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusCreated {
			t.Fatalf("expected 201, got %d (%s)", w.Code, w.Body.String())
		}
	})

	t.Run("returns 400 without calling service on invalid payload", func(t *testing.T) {
		called := false
		h := NewHandler(&mockAuthService{
			registerFn: func(ctx context.Context, req RegisterRequest) (AuthResponse, error) {
				called = true
				return AuthResponse{}, nil
			},
		})

		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"S","email":"bad","password":"short"}`))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", w.Code)
		}
		if called {
			t.Error("expected service Register not to be called on invalid payload")
		}
	})

	t.Run("returns 409 when email already exists", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			registerFn: func(ctx context.Context, req RegisterRequest) (AuthResponse, error) {
				return AuthResponse{}, ErrEmailTaken
			},
		})

		r := gin.New()
		r.POST("/register", h.Register)

		req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(`{"name":"Sai","email":"sai@example.com","password":"password123"}`))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusConflict {
			t.Fatalf("expected 409, got %d", w.Code)
		}
	})
}

func TestHandler_Login(t *testing.T) {
	gin.SetMode(gin.TestMode)

	t.Run("returns 200 on valid credentials", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			loginFn: func(ctx context.Context, req LoginRequest) (AuthResponse, error) {
				return AuthResponse{Token: "jwt-token", User: UserResponse{Email: req.Email}}, nil
			},
		})

		r := gin.New()
		r.POST("/login", h.Login)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{"email":"sai@example.com","password":"password123"}`))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", w.Code)
		}
	})

	t.Run("returns 401 on invalid credentials", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			loginFn: func(ctx context.Context, req LoginRequest) (AuthResponse, error) {
				return AuthResponse{}, ErrInvalidCredentials
			},
		})

		r := gin.New()
		r.POST("/login", h.Login)

		req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(`{"email":"sai@example.com","password":"wrong"}`))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", w.Code)
		}
	})
}

func TestHandler_Me(t *testing.T) {
	gin.SetMode(gin.TestMode)
	userID := uuid.New()

	t.Run("returns 200 for authenticated user", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			getProfileFn: func(ctx context.Context, id uuid.UUID) (UserResponse, error) {
				return UserResponse{ID: id, Name: "Sai", Email: "sai@example.com"}, nil
			},
		})

		r := gin.New()
		r.GET("/me", func(c *gin.Context) {
			c.Set("userID", userID)
			h.Me(c)
		})

		req := httptest.NewRequest(http.MethodGet, "/me", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", w.Code)
		}
		var body UserResponse
		if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
			t.Fatalf("failed to unmarshal response: %v", err)
		}
		if body.ID != userID {
			t.Errorf("expected user ID %s, got %s", userID, body.ID)
		}
	})

	t.Run("returns 401 when userID missing from context", func(t *testing.T) {
		h := NewHandler(&mockAuthService{})

		r := gin.New()
		r.GET("/me", h.Me)

		req := httptest.NewRequest(http.MethodGet, "/me", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("expected 401, got %d", w.Code)
		}
	})

	t.Run("returns 404 when user not found", func(t *testing.T) {
		h := NewHandler(&mockAuthService{
			getProfileFn: func(ctx context.Context, id uuid.UUID) (UserResponse, error) {
				return UserResponse{}, ErrUserNotFound
			},
		})

		r := gin.New()
		r.GET("/me", func(c *gin.Context) {
			c.Set("userID", userID)
			h.Me(c)
		})

		req := httptest.NewRequest(http.MethodGet, "/me", nil)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusNotFound {
			t.Fatalf("expected 404, got %d", w.Code)
		}
	})
}
