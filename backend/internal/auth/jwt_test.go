package auth

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

func TestGenerateAndValidateTokens(t *testing.T) {
	secret := "super-secret-test-key"
	userID := uuid.New()

	token, err := GenerateToken(userID, secret)
	if err != nil {
		t.Fatalf("expected no error generating token, got %v", err)
	}

	gotID, err := ValidateTokens(token, secret)
	if err != nil {
		t.Fatalf("expected valid token, got %v", err)
	}
	if gotID != userID {
		t.Errorf("expected userID %s, got %s", userID, gotID)
	}
}

func TestValidateTokens_InvalidCases(t *testing.T) {
	secret := "super-secret-test-key"
	userID := uuid.New()

	validToken, err := GenerateToken(userID, secret)
	if err != nil {
		t.Fatalf("unexpected error generating token: %v", err)
	}

	expiredClaims := Claims{
		UserId: userID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(-1 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now().Add(-2 * time.Hour)),
		},
	}
	expiredToken, err := jwt.NewWithClaims(jwt.SigningMethodHS256, expiredClaims).SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("unexpected error signing expired token: %v", err)
	}

	nilUserToken, err := GenerateToken(uuid.Nil, secret)
	if err != nil {
		t.Fatalf("unexpected error signing nil-user token: %v", err)
	}

	cases := []struct {
		name   string
		token  string
		secret string
	}{
		{name: "wrong secret", token: validToken, secret: "wrong-secret"},
		{name: "malformed token", token: "not-a-jwt", secret: secret},
		{name: "expired token", token: expiredToken, secret: secret},
		{name: "nil user id claim", token: nilUserToken, secret: secret},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if _, err := ValidateTokens(tc.token, tc.secret); err == nil {
				t.Errorf("expected error for %s, got nil", tc.name)
			}
		})
	}
}
