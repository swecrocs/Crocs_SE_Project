package controllers

import (
	"errors"
	"log"
	"net/http"
	"strings"
	"time"

	"backend/database"
	"backend/models"
	"backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ProjectRetrievalResponse struct {
	ID             uint     `json:"id"`
	Title          string   `json:"title"`
	Description    string   `json:"description"`
	RequiredSkills []string `json:"required_skills"`
	Visibility     string   `json:"visibility"`
	Status         string   `json:"status"`
	OwnerID        uint     `json:"owner_id"`
}

type ProjectListResponse struct {
	Projects []ProjectRetrievalResponse `json:"projects"`
}

type MessageResponse struct {
	Message string `json:"message"`
}

func newProjectResponse(project models.Project) ProjectRetrievalResponse {
	return ProjectRetrievalResponse{
		ID:             project.ID,
		Title:          project.Title,
		Description:    project.Description,
		RequiredSkills: project.GetRequiredSkills(),
		Visibility:     project.Visibility,
		Status:         project.Status,
		OwnerID:        project.OwnerID,
	}
}

func newProjectListResponse(projects []models.Project) ProjectListResponse {
	response := make([]ProjectRetrievalResponse, len(projects))
	for i, project := range projects {
		response[i] = newProjectResponse(project)
	}
	return ProjectListResponse{Projects: response}
}

// apiError is an error that is safe to show to the user, with its HTTP status
type apiError struct {
	status  int
	message string
}

func (e apiError) Error() string { return e.message }

// respondWithError sends apiErrors as they are. Anything else is logged and hidden, since
// database errors can reveal how the system is built.
func respondWithError(c *gin.Context, err error, fallback string) {
	var known apiError
	if errors.As(err, &known) {
		c.JSON(known.status, ErrorResponse{Error: known.message})
		return
	}
	log.Printf("%s: %v", fallback, err)
	c.JSON(http.StatusInternalServerError, ErrorResponse{Error: fallback})
}

func findProject(db *gorm.DB, id uint) (models.Project, error) {
	var project models.Project
	err := db.First(&project, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return project, apiError{http.StatusNotFound, "Project not found"}
	}
	return project, err
}

func isCollaborator(db *gorm.DB, projectID, userID uint) (bool, error) {
	var count int64
	err := db.Model(&models.Collaborator{}).
		Where("project_id = ? AND user_id = ?", projectID, userID).
		Count(&count).Error
	return count > 0, err
}

// GetProject godoc
// @Summary      Get research project details
// @Description  Retrieves details of a specific research project by ID. Private projects are only visible to their members.
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Param        id path int true "Project ID"
// @Success      200 {object} ProjectRetrievalResponse
// @Failure      400 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id} [get]
func RetrieveProject(c *gin.Context) {
	projectID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project ID"})
		return
	}

	project, err := findProject(database.DB, projectID)
	if err != nil {
		respondWithError(c, err, "Failed to fetch project")
		return
	}

	// Private projects look missing to everyone but their members
	userID := utils.InferUserID(c)
	if project.Visibility != models.VisibilityPublic && project.OwnerID != userID {
		member, err := isCollaborator(database.DB, project.ID, userID)
		if err != nil {
			respondWithError(c, err, "Failed to fetch project")
			return
		}
		if !member {
			c.JSON(http.StatusNotFound, ErrorResponse{Error: "Project not found"})
			return
		}
	}

	c.JSON(http.StatusOK, newProjectResponse(project))
}

// ListProjects godoc
// @Summary      List public research projects
// @Description  Retrieves a list of all public research projects
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Success      200 {object} ProjectListResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects [get]
func ListProjects(c *gin.Context) {
	var projects []models.Project

	err := database.DB.Where("visibility = ?", models.VisibilityPublic).Find(&projects).Error
	if err != nil {
		respondWithError(c, err, "Failed to fetch projects")
		return
	}

	c.JSON(http.StatusOK, newProjectListResponse(projects))
}

// ProjectRequest holds the fields for both creating and updating a project
type ProjectRequest struct {
	Title          string   `json:"title" binding:"required,max=200"`
	Description    string   `json:"description" binding:"max=5000"`
	RequiredSkills []string `json:"required_skills" binding:"max=50,dive,max=100"`
	Visibility     string   `json:"visibility" binding:"oneof=private public"`
	Status         string   `json:"status" binding:"oneof=open in-progress completed"`
}

func bindProjectRequest(c *gin.Context) (ProjectRequest, bool) {
	var request ProjectRequest
	err := c.ShouldBindJSON(&request)
	request.Title = strings.TrimSpace(request.Title)
	if err != nil || request.Title == "" {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Check the project's title, status and visibility"})
		return request, false
	}
	return request, true
}

type ProjectCreationResponse struct {
	Message string `json:"message" example:"Project successfully created"`
	ID      uint   `json:"id"`
}

// CreateProject godoc
// @Summary      Create research project
// @Description  Creates a new research project and assigns the creator as an owner
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body ProjectRequest true "Project attributes"
// @Success      201 {object} ProjectCreationResponse
// @Failure      400 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects [post]
func CreateProject(c *gin.Context) {
	request, ok := bindProjectRequest(c)
	if !ok {
		return
	}

	userID := utils.InferUserID(c)
	project := models.Project{
		Title:       request.Title,
		Description: request.Description,
		OwnerID:     userID,
		Visibility:  request.Visibility,
		Status:      request.Status,
	}
	project.SetRequiredSkills(request.RequiredSkills)

	// save the project together with its creator as the first collaborator
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&project).Error; err != nil {
			return err
		}
		return tx.Create(&models.Collaborator{
			ProjectID: project.ID,
			UserID:    userID,
			Role:      string(models.CollaboratorRoleOwner),
		}).Error
	})
	if err != nil {
		respondWithError(c, err, "Failed to create project")
		return
	}

	c.JSON(http.StatusCreated, ProjectCreationResponse{
		Message: "Project successfully created",
		ID:      project.ID,
	})
}

// UpdateProject godoc
// @Summary      Update research project
// @Description  Updates a research project. Only its owner can do this.
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Project ID"
// @Param        request body ProjectRequest true "Project attributes"
// @Success      200 {object} ProjectRetrievalResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse
// @Failure      403 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id} [put]
func UpdateProject(c *gin.Context) {
	projectID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project ID"})
		return
	}
	request, ok := bindProjectRequest(c)
	if !ok {
		return
	}

	project, err := findProject(database.DB, projectID)
	if err != nil {
		respondWithError(c, err, "Failed to update project")
		return
	}
	if project.OwnerID != utils.InferUserID(c) {
		c.JSON(http.StatusForbidden, ErrorResponse{Error: "Only project owners can edit a project"})
		return
	}

	project.Title = request.Title
	project.Description = request.Description
	project.Visibility = request.Visibility
	project.Status = request.Status
	project.SetRequiredSkills(request.RequiredSkills)
	if err := database.DB.Save(&project).Error; err != nil {
		respondWithError(c, err, "Failed to update project")
		return
	}

	c.JSON(http.StatusOK, newProjectResponse(project))
}

type CollabInvitationRequest struct {
	Email string `json:"email" binding:"required,email"`
	Role  string `json:"role" binding:"required,oneof=programmer editor researcher"`
}

type CollabInvitationResponse struct {
	Message string `json:"message"`
}

// InviteCollaborator godoc
// @Summary      Invite a collaborator to a project
// @Description  Sends an invitation to a user to collaborate on a project
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Project ID"
// @Param        request body CollabInvitationRequest true "Invitation details"
// @Success      201 {object} CollabInvitationResponse
// @Failure      400 {object} ErrorResponse
// @Failure      403 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      409 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id}/collaborators [post]
func InviteCollaborator(c *gin.Context) {
	projectID, ok := utils.ParseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project ID"})
		return
	}

	var request CollabInvitationRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Enter a valid email and role"})
		return
	}
	email := utils.NormalizeEmail(request.Email)
	userID := utils.InferUserID(c)

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		project, err := findProject(tx, projectID)
		if err != nil {
			return err
		}
		if project.OwnerID != userID {
			return apiError{http.StatusForbidden, "Only project owners can invite collaborators"}
		}

		var count int64
		err = tx.Model(&models.Collaborator{}).
			Where("project_id = ? AND user_id IN (SELECT id FROM users WHERE LOWER(email) = ?)", projectID, email).
			Count(&count).Error
		if err != nil {
			return err
		}
		if count > 0 {
			return apiError{http.StatusConflict, "User is already a collaborator"}
		}

		err = tx.Model(&models.Invitation{}).
			Where("project_id = ? AND LOWER(email) = ? AND status = ?", projectID, email, models.InvitationStatusPending).
			Count(&count).Error
		if err != nil {
			return err
		}
		if count > 0 {
			return apiError{http.StatusConflict, "An invitation is already pending"}
		}

		return tx.Create(&models.Invitation{
			ProjectID: projectID,
			InviterID: userID,
			Email:     email,
			Role:      models.CollaboratorRole(request.Role),
			Status:    models.InvitationStatusPending,
		}).Error
	})
	if err != nil {
		respondWithError(c, err, "Failed to create invitation")
		return
	}

	c.JSON(http.StatusCreated, CollabInvitationResponse{
		Message: "Invitation sent successfully",
	})
}

type InvitationListResponse struct {
	Invitations []InvitationDetail `json:"invitations"`
}

type InvitationDetail struct {
	ID           uint      `json:"id"`
	ProjectID    uint      `json:"project_id"`
	ProjectTitle string    `json:"project_title"`
	InviterName  string    `json:"inviter_name"`
	Email        string    `json:"email"`
	Role         string    `json:"role"`
	Status       string    `json:"status"`
	CreatedAt    time.Time `json:"created_at"`
}

// GetProjectInvitations godoc
// @Summary      List pending invitations for the authenticated user
// @Description  Retrieves all pending invitations for the authenticated user
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} InvitationListResponse
// @Failure      401 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/invitations [get]
func GetProjectInvitations(c *gin.Context) {
	// Get user's email
	var user models.User
	if err := database.DB.First(&user, utils.InferUserID(c)).Error; err != nil {
		respondWithError(c, err, "Failed to fetch user")
		return
	}

	// Get all pending invitations for this user's email
	var invitations []models.Invitation
	err := database.DB.Preload("Inviter.Profile").
		Preload("Project").
		Where("LOWER(email) = ? AND status = ?", utils.NormalizeEmail(user.Email), models.InvitationStatusPending).
		Find(&invitations).Error
	if err != nil {
		respondWithError(c, err, "Failed to fetch invitations")
		return
	}

	response := make([]InvitationDetail, len(invitations))
	for i, inv := range invitations {
		inviterName := inv.Inviter.Profile.FullName
		if inviterName == "" {
			inviterName = inv.Inviter.Email
		}
		response[i] = InvitationDetail{
			ID:           inv.ID,
			ProjectID:    inv.ProjectID,
			ProjectTitle: inv.Project.Title,
			InviterName:  inviterName,
			Email:        inv.Email,
			Role:         string(inv.Role),
			Status:       string(inv.Status),
			CreatedAt:    inv.CreatedAt,
		}
	}

	c.JSON(http.StatusOK, InvitationListResponse{Invitations: response})
}

// RespondToProjectInvitation godoc
// @Summary      Accept or reject a project invitation
// @Description  Allows a user to accept or reject a collaboration invitation
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Project ID"
// @Param        invitationId path int true "Invitation ID"
// @Param        action path string true "Action (accept/reject)"
// @Success      200 {object} MessageResponse
// @Failure      400 {object} ErrorResponse
// @Failure      401 {object} ErrorResponse
// @Failure      403 {object} ErrorResponse
// @Failure      404 {object} ErrorResponse
// @Failure      409 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/{id}/collaborators/invitations/{invitationId}/{action} [post]
func RespondToProjectInvitation(c *gin.Context) {
	projectID, validProject := utils.ParseIDParam(c, "id")
	invitationID, validInvitation := utils.ParseIDParam(c, "invitationId")
	if !validProject || !validInvitation {
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid project or invitation ID"})
		return
	}

	var newStatus models.InvitationStatus
	switch c.Param("action") {
	case "accept":
		newStatus = models.InvitationStatusAccepted
	case "reject":
		newStatus = models.InvitationStatusRejected
	default:
		c.JSON(http.StatusBadRequest, ErrorResponse{Error: "Invalid action"})
		return
	}
	userID := utils.InferUserID(c)

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if _, err := findProject(tx, projectID); err != nil {
			return err
		}

		// Verify invitation exists and belongs to this project
		var invitation models.Invitation
		err := tx.Where("id = ? AND project_id = ?", invitationID, projectID).First(&invitation).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return apiError{http.StatusNotFound, "Invitation not found"}
		}
		if err != nil {
			return err
		}

		// Verify the invitation belongs to this user
		var user models.User
		if err := tx.First(&user, userID).Error; err != nil {
			return err
		}
		if utils.NormalizeEmail(invitation.Email) != utils.NormalizeEmail(user.Email) {
			return apiError{http.StatusForbidden, "Not authorized to respond to this invitation"}
		}

		// Only the first answer counts, even when two requests arrive together
		update := tx.Model(&models.Invitation{}).
			Where("id = ? AND status = ?", invitation.ID, models.InvitationStatusPending).
			Updates(map[string]any{"status": newStatus, "response_date": time.Now()})
		if update.Error != nil {
			return update.Error
		}
		if update.RowsAffected == 0 {
			return apiError{http.StatusConflict, "This invitation was already answered"}
		}

		if newStatus == models.InvitationStatusRejected {
			return nil
		}
		return tx.Create(&models.Collaborator{
			ProjectID: projectID,
			UserID:    userID,
			Role:      string(invitation.Role),
		}).Error
	})
	if err != nil {
		respondWithError(c, err, "Failed to answer invitation")
		return
	}

	c.JSON(http.StatusOK, MessageResponse{Message: "Invitation " + string(newStatus) + " successfully"})
}

// ListUserProjects godoc
// @Summary      List projects the authenticated user is involved in
// @Description  Retrieves a list of all projects where the user is either the owner or a collaborator
// @Tags         Projects
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} ProjectListResponse
// @Failure      401 {object} ErrorResponse
// @Failure      500 {object} ErrorResponse
// @Router       /projects/user [get]
func ListUserProjects(c *gin.Context) {
	userID := utils.InferUserID(c)

	// Find projects where user is owner or collaborator. A subquery rather than a join, which
	// would list a project once for each of its collaborators.
	memberships := database.DB.Model(&models.Collaborator{}).Select("project_id").Where("user_id = ?", userID)
	var projects []models.Project
	err := database.DB.
		Where("owner_id = ? OR id IN (?)", userID, memberships).
		Order("updated_at DESC").
		Find(&projects).Error
	if err != nil {
		respondWithError(c, err, "Failed to fetch projects")
		return
	}

	c.JSON(http.StatusOK, newProjectListResponse(projects))
}
