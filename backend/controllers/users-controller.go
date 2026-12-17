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

type ProfileRetrievalResponse struct {
	UserID      uint   `json:"user_id"`
	Email       string `json:"email,omitempty"`
	FullName    string `json:"full_name"`
	Bio         string `json:"bio"`
	Affiliation string `json:"affiliation"`
	Skills      string `json:"skills"`
	Role        string `json:"role"`
	Projects    string `json:"projects"`
	Location    string `json:"location"`
	GitHub      string `json:"github"`
}

// RetrieveUserProfile godoc
// @Summary      Get user profile
// @Description  Retrieve user profile information by user ID. The email is only included for your own profile.
// @Tags         Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User ID"
// @Success      200  {object}  ProfileRetrievalResponse
// @Failure      400  {object}  ErrorResponse
// @Failure      401  {object}  ErrorResponse
// @Failure      404  {object}  ErrorResponse
// @Failure      500  {object}  ErrorResponse
// @Router       /users/{id}/profile [get]
func RetrieveUserProfile(c *gin.Context) {
	userID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid user ID"})
		return
	}

	// get user and user profile
	var user models.User
	err := database.DB.Preload("Profile").First(&user, userID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		c.JSON(http.StatusNotFound, ErrorResponse{Error: "User not found"})
		return
	}
	if err != nil {
		log.Println("retrieve profile:", err)
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to fetch profile"})
		return
	}

	// create response with new fields
	response := ProfileRetrievalResponse{
		UserID:      user.ID,
		FullName:    user.Profile.FullName,
		Bio:         user.Profile.Bio,
		Affiliation: user.Profile.Affiliation,
		Skills:      user.Profile.Skills,
		Role:        user.Profile.Role,
		Projects:    user.Profile.Projects,
		Location:    user.Profile.Location,
		GitHub:      user.Profile.GitHub,
	}

	// email addresses are only shown to their owner
	if utils.InferUserID(c) == user.ID {
		response.Email = user.Email
	}

	// respond on success
	c.JSON(http.StatusOK, response)
}

type ProfileEditRequest struct {
	FullName    string `json:"full_name"`
	Bio         string `json:"bio"`
	Affiliation string `json:"affiliation"`
	Skills      string `json:"skills"`
	Role        string `json:"role"`
	Projects    string `json:"projects"`
	Location    string `json:"location"`
	GitHub      string `json:"github"`
}

type ProfileEditResponse struct {
	Message string `json:"message"`
}

// EditUserProfile godoc
// @Summary      Edit user profile
// @Description  Update an existing user profile with new information.
// @Tags         Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User ID"
// @Param        request body ProfileEditRequest true "Profile information"
// @Success      200 {object} ProfileEditResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse "Unauthorized - Missing or invalid JWT token"
// @Failure      403 {object} ErrorResponse "Forbidden - Cannot modify another user's profile"
// @Failure      404 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /users/{id}/profile [put]
func EditUserProfile(c *gin.Context) {
	userID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid user ID"})
		return
	}

	// bind request JSON to ProfileEditRequest struct
	var request ProfileEditRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid request"})
		return
	}

	// find or create the profile linked to this user
	var profile models.UserProfile
	result := database.DB.Where("user_id = ?", userID).FirstOrCreate(&profile, models.UserProfile{UserID: userID})
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to find/create profile"})
		return
	}

	// update profile fields with new fields
	profile.FullName = request.FullName
	profile.Bio = request.Bio
	profile.Affiliation = request.Affiliation
	profile.Skills = request.Skills
	profile.Role = request.Role
	profile.Projects = request.Projects
	profile.Location = request.Location
	profile.GitHub = request.GitHub

	// save changes to database
	if err := database.DB.Save(&profile).Error; err != nil {
		c.JSON(http.StatusInternalServerError, ErrorResponse{Error: "Failed to update profile"})
		return
	}

	// send success response
	c.JSON(http.StatusOK, ProfileEditResponse{Message: "Profile updated successfully"})
}
