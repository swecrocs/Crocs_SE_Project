package routes

import (
	"backend/controllers"
	"backend/middleware"

	"github.com/gin-gonic/gin"
)

func ProjectsRoutes(router *gin.Engine) {
	projects := router.Group("/projects")
	{
		projects.GET("", controllers.ListProjects)
		projects.GET("/user", middleware.AuthRequired(), controllers.ListUserProjects)
		projects.POST("", middleware.AuthRequired(), controllers.CreateProject)
		projects.GET("/:id", middleware.OptionalAuth(), controllers.RetrieveProject)
		projects.PUT("/:id", middleware.AuthRequired(), controllers.UpdateProject)
		projects.POST("/:id/collaborators", middleware.AuthRequired(), controllers.InviteCollaborator)
		projects.GET("/requests", middleware.AuthRequired(), controllers.ListJoinRequests)
		projects.POST("/:id/requests", middleware.AuthRequired(), controllers.RequestToJoin)
		projects.POST("/:id/requests/:requestId/:action", middleware.AuthRequired(), controllers.RespondToJoinRequest)
		projects.GET("/invitations", middleware.AuthRequired(), controllers.GetProjectInvitations)
		projects.POST("/:id/collaborators/invitations/:invitationId/:action", middleware.AuthRequired(), controllers.RespondToProjectInvitation)
	}
}
