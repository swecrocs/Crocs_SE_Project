package controllers

import (
	"backend/database"
	"backend/models"
	"backend/utils"
	"errors"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type UserRegistrationRequest struct {
	Email string `json:"email" binding:"required"`
	// bcrypt ignores everything past 72 bytes
	Password string `json:"password" binding:"required,min=8,max=72"`
}

type UserRegistrationResponse struct {
	Message string `json:"message" example:"Registration successful"`
	UserID  uint   `json:"user_id"`
}

type ErrorResponse struct {
	Error string `json:"error" example:"Invalid request"`
}

// RegisterUser godoc
// @Summary      Register a new user
// @Description  Create a new user account using user credentials. The provided password is hashed before storing to database. A blank user profile is created.
// @Tags         Authentication
// @Accept       json
// @Produce      json
// @Param        requestBody body UserRegistrationRequest true "User credentials"
// @Success      201 {object} UserRegistrationResponse
// @Failure      400 {object} ErrorResponse
// @Failure      409 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /auth/register [post]
func RegisterUser(c *gin.Context) {
	var requestBody UserRegistrationRequest

	// validate input request against expected schema
	if err := c.ShouldBindJSON(&requestBody); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Enter an email and a password of 8 to 72 characters"})
		return
	}

	// validate email formatting
	email := utils.NormalizeEmail(requestBody.Email)
	if !utils.IsEmailValid(email) {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid email format"})
		return
	}

	// hash password
	hashedPassword, err := utils.HashPassword(requestBody.Password)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to hash password"})
		return
	}

	// create the user together with a blank profile, or neither
	user := models.User{Email: email, Password: hashedPassword}
	err = database.DB.Transaction(func(tx *gorm.DB) error {
		// accounts made before emails were normalized may contain capitals
		var existing int64
		if err := tx.Model(&models.User{}).Where("LOWER(email) = ?", email).Count(&existing).Error; err != nil {
			return err
		}
		if existing > 0 {
			return gorm.ErrDuplicatedKey
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}
		return tx.Create(&models.UserProfile{UserID: user.ID}).Error
	})
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		c.JSON(http.StatusConflict, ErrorResponse{Error: "Email already registered"})
		return
	}
	if err != nil {
		log.Println("register user:", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to create account"})
		return
	}

	// respond upon successful registration
	c.JSON(
		http.StatusCreated,
		UserRegistrationResponse{Message: "Registration successful", UserID: user.ID},
	)
}

type UserLoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type UserLoginResponse struct {
	Message string `json:"message"`
	UserID  uint   `json:"user_id"`
	Token   string `json:"token"`
}

// LoginUser godoc
// @Summary      Login user
// @Description  Authenticate user login with email and password, returns JWT token on success.
// @Tags         Authentication
// @Accept       json
// @Produce      json
// @Param        requestBody body UserLoginRequest true "User credentials"
// @Success      200 {object} UserLoginResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /auth/login [post]
func LoginUser(c *gin.Context) {
	var requestBody UserLoginRequest

	// validate request body
	if err := c.ShouldBindJSON(&requestBody); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid request"})
		return
	}

	// find user by email
	var user models.User
	err := database.DB.Where("LOWER(email) = ?", utils.NormalizeEmail(requestBody.Email)).First(&user).Error
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		log.Println("login user:", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to log in"})
		return
	}

	// Check a password even for unknown emails and answer the same way, so neither the
	// message nor the response time reveals which emails have an account
	hashedPassword := user.Password
	if err != nil {
		hashedPassword = utils.DummyPasswordHash
	}
	if !utils.CheckPassword(hashedPassword, requestBody.Password) || err != nil {
		c.JSON(http.StatusUnauthorized, ErrorResponse{Error: "Invalid email or password"})
		return
	}

	// generate JWT token
	token, err := utils.GenerateJWT(user.ID, user.Email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to generate token"})
		return
	}

	// return success response with token
	c.JSON(http.StatusOK, UserLoginResponse{
		Message: "Login successful",
		UserID:  user.ID,
		Token:   token,
	})
}
