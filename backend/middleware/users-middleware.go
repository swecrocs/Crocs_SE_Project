package middleware

import (
	"backend/utils"
	"net/http"

	"github.com/gin-gonic/gin"
)

// SameUserOnly ensures that the authenticated user can only access/modify their own resources
func SameUserOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get authenticated user ID from context
		authUserID := utils.InferUserID(c)
		if authUserID == 0 {
			c.JSON(http.StatusUnauthorized, AuthResponse{Error: "Authentication required"})
			c.Abort()
			return
		}

		// Get requested user ID from URL
		requestedUserID, ok := utils.ParseIDParam(c, "id")
		if !ok {
			c.JSON(http.StatusBadRequest, AuthResponse{Error: "Invalid user ID"})
			c.Abort()
			return
		}

		// Check if authenticated user is requesting their own resource
		if authUserID != requestedUserID {
			c.JSON(http.StatusForbidden, AuthResponse{Error: "You can only modify your own profile"})
			c.Abort()
			return
		}

		c.Next()
	}
}
