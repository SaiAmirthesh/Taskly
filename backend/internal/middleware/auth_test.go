package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"Taskly/internal/auth"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func TestAuthRequired(t *testing.T) {
	gin.SetMode(gin.TestMode)
	secret := "middleware-test-secret"
	userID := uuid.New()

	validToken, err := auth.GenerateToken(userID, secret)
	if err != nil {
		t.Fatalf("unexpected token generation error: %v", err)
	}

	router := gin.New()
	router.GET("/protected", AuthRequired(secret), func(c *gin.Context) {
		id, ok := GetUserId(c)
		if !ok {
			c.Status(http.StatusInternalServerError)
			return
		}
		c.JSON(http.StatusOK, gin.H{"user_id": id.String()})
	})

	cases := []struct {
		name       string
		cookieVal  string
		authHeader string
		wantStatus int
	}{
		{name: "missing auth", wantStatus: http.StatusUnauthorized},
		{name: "non-bearer scheme", authHeader: "Basic abc123", wantStatus: http.StatusUnauthorized},
		{name: "invalid jwt header", authHeader: "Bearer invalid.jwt.token", wantStatus: http.StatusUnauthorized},
		{name: "invalid jwt cookie", cookieVal: "invalid.jwt.token", wantStatus: http.StatusUnauthorized},
		{name: "valid HttpOnly cookie", cookieVal: validToken, wantStatus: http.StatusOK},
		{name: "valid bearer header fallback", authHeader: "Bearer " + validToken, wantStatus: http.StatusOK},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/protected", nil)
			if tc.cookieVal != "" {
				req.AddCookie(&http.Cookie{Name: auth.AuthCookieName, Value: tc.cookieVal})
			}
			if tc.authHeader != "" {
				req.Header.Set("Authorization", tc.authHeader)
			}
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			if w.Code != tc.wantStatus {
				t.Errorf("expected status %d, got %d (%s)", tc.wantStatus, w.Code, w.Body.String())
			}
		})
	}
}
