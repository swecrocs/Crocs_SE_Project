package controllers

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"backend/database"
	"backend/models"
	"backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type JoinProjectRequest struct {
	Role    string `json:"role" binding:"required,oneof=programmer editor researcher"`
	Message string `json:"message" binding:"max=1000"`
}

// RequestToJoin godoc
// @Summary      Ask to join a project
// @Description  Asks the owner of a public project to add the authenticated user as a collaborator
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Project ID"
// @Param        request body JoinProjectRequest true "Role and message"
// @Success      201 {object} MessageResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      409 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id}/requests [post]
func RequestToJoin(c *gin.Context) {
	projectID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project ID"})
		return
	}
	var request JoinProjectRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Choose a role and keep the message under 1,000 characters"})
		return
	}
	userID := utils.InferUserID(c)

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		project, err := findProject(tx, projectID)
		if err != nil {
			return err
		}
		membership, err := findMembership(tx, project, userID)
		if err != nil {
			return err
		}
		switch {
		case membership == membershipOwner || membership == membershipCollaborator:
			return apiError{http.StatusConflict, "You are already part of this project"}
		case project.Visibility != models.VisibilityPublic:
			// the same answer as for a project that doesn't exist
			return apiError{http.StatusNotFound, "Project not found"}
		case membership == membershipRequested:
			return apiError{http.StatusConflict, "You already asked to join this project"}
		case project.Status == models.ProjectStatusCompleted:
			return apiError{http.StatusConflict, "This project is completed"}
		}

		return tx.Create(&models.JoinRequest{
			ProjectID: projectID,
			UserID:    userID,
			Role:      models.CollaboratorRole(request.Role),
			Message:   strings.TrimSpace(request.Message),
			Status:    models.InvitationStatusPending,
		}).Error
	})
	if err != nil {
		respondWithError(c, err, "Failed to send request")
		return
	}

	c.JSON(http.StatusCreated, MessageResponse{Message: "Request sent successfully"})
}

type JoinRequestDetail struct {
	ID           uint      `json:"id"`
	ProjectID    uint      `json:"project_id"`
	ProjectTitle string    `json:"project_title"`
	Name         string    `json:"name"`
	Email        string    `json:"email"`
	Affiliation  string    `json:"affiliation"`
	Skills       string    `json:"skills"`
	Role         string    `json:"role"`
	Message      string    `json:"message"`
	CreatedAt    time.Time `json:"created_at"`
}

type JoinRequestListResponse struct {
	Requests []JoinRequestDetail `json:"requests"`
}

// ListJoinRequests godoc
// @Summary      List pending requests to join the authenticated user's projects
// @Description  Retrieves the pending requests for every project the authenticated user owns
// @Tags         Projects
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} JoinRequestListResponse
// @Failure      401 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/requests [get]
func ListJoinRequests(c *gin.Context) {
	owned := database.DB.Model(&models.Project{}).Select("id").Where("owner_id = ?", utils.InferUserID(c))
	var requests []models.JoinRequest
	err := database.DB.Preload("Project").
		Preload("User.Profile").
		Where("project_id IN (?) AND status = ?", owned, models.InvitationStatusPending).
		Order("created_at").
		Find(&requests).Error
	if err != nil {
		respondWithError(c, err, "Failed to fetch requests")
		return
	}

	response := make([]JoinRequestDetail, len(requests))
	for i, request := range requests {
		response[i] = JoinRequestDetail{
			ID:           request.ID,
			ProjectID:    request.ProjectID,
			ProjectTitle: request.Project.Title,
			Name:         request.User.Profile.FullName,
			Email:        request.User.Email,
			Affiliation:  request.User.Profile.Affiliation,
			Skills:       request.User.Profile.Skills,
			Role:         string(request.Role),
			Message:      request.Message,
			CreatedAt:    request.CreatedAt,
		}
	}
	c.JSON(http.StatusOK, JoinRequestListResponse{Requests: response})
}

// RespondToJoinRequest godoc
// @Summary      Accept or reject a request to join a project
// @Description  Allows a project's owner to accept or reject a request to join it
// @Tags         Projects
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Project ID"
// @Param        requestId path int true "Request ID"
// @Param        action path string true "Action (accept/reject)"
// @Success      200 {object} MessageResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse
// @Failure      403 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      409 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id}/requests/{requestId}/{action} [post]
func RespondToJoinRequest(c *gin.Context) {
	projectID, validProject := utils.ParseIDParam(c, "id")
	requestID, validRequest := utils.ParseIDParam(c, "requestId")
	if !validProject || !validRequest {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project or request ID"})
		return
	}
	newStatus, ok := parseAnswer(c.Param("action"))
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid action"})
		return
	}

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		project, err := findProject(tx, projectID)
		if err != nil {
			return err
		}
		if project.OwnerID != utils.InferUserID(c) {
			return apiError{http.StatusForbidden, "Only project owners can answer requests"}
		}

		var request models.JoinRequest
		err = tx.Where("id = ? AND project_id = ?", requestID, projectID).First(&request).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return apiError{http.StatusNotFound, "Request not found"}
		}
		if err != nil {
			return err
		}

		// Only the first answer counts, even when two arrive together
		update := tx.Model(&models.JoinRequest{}).
			Where("id = ? AND status = ?", request.ID, models.InvitationStatusPending).
			Update("status", newStatus)
		if update.Error != nil {
			return update.Error
		}
		if update.RowsAffected == 0 {
			return apiError{http.StatusConflict, "This request was already answered"}
		}

		if newStatus == models.InvitationStatusRejected {
			return nil
		}
		return addCollaborator(tx, projectID, request.UserID, request.Role)
	})
	if err != nil {
		respondWithError(c, err, "Failed to answer request")
		return
	}

	c.JSON(http.StatusOK, MessageResponse{Message: "Request " + string(newStatus) + " successfully"})
}
