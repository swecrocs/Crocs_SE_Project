package utils

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v4"
)

// JWT secret key from environment variable, or a random one when it is not set
var jwtKey = []byte(getJWTKey())

// Claims structure for JWT
type Claims struct {
	UserID uint   `json:"user_id"`
	Email  string `json:"email"`
	jwt.RegisteredClaims
}

// GetJWTKey returns the JWT signing key
func GetJWTKey() []byte {
	return jwtKey
}

// getJWTKey retrieves JWT key from environment. Without one it generates a random key,
// so tokens can never be forged with a key published in the source code.
func getJWTKey() string {
	if key := os.Getenv("JWT_SECRET"); key != "" {
		return key
	}
	random := make([]byte, 32)
	if _, err := rand.Read(random); err != nil {
		log.Fatalf("could not generate a JWT key: %v", err)
	}
	log.Println("JWT_SECRET is not set: using a random key, so users must log in again after a restart")
	return hex.EncodeToString(random)
}

// GenerateJWT creates a new JWT token for a user
func GenerateJWT(userID uint, email string) (string, error) {
	if userID == 0 || email == "" {
		return "", fmt.Errorf("invalid input: userID and email are required")
	}

	claims := Claims{
		UserID: userID,
		Email:  email,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)), // 1 day expiration
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtKey)
}

// ParseJWT parses and validates a JWT token string
func ParseJWT(tokenString string) (*Claims, error) {
	claims := &Claims{}

	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		// Validate the algorithm
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return jwtKey, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	return claims, nil
}
