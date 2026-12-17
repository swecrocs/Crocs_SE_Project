package utils

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

// ParseIDParam reads a numeric ID from the URL. Always use it before querying: GORM runs a
// non-numeric string passed as a primary key as raw SQL, which allows SQL injection.
func ParseIDParam(c *gin.Context, name string) (uint, bool) {
	id, err := strconv.ParseUint(c.Param(name), 10, 32)
	if err != nil || id == 0 {
		return 0, false
	}
	return uint(id), true
}

// NormalizeEmail makes addresses comparable, so "User@Example.com" and "user@example.com"
// are the same account
func NormalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}
