package controllers_test

import (
	"fmt"
	"net/http"
	"testing"

	"github.com/stretchr/testify/assert"

	"backend/database"
	"backend/models"
)

const joinBody = `{"role": "programmer", "message": "I can help"}`

func TestJoiningAPublicProject(t *testing.T) {
	setupProjectsTest(t)
	ownerUser, owner := createUser(t, "owner@example.com")
	database.DB.Model(&models.UserProfile{}).Where("user_id = ?", ownerUser.ID).Update("full_name", "Olive Owner")
	_, guest := createUser(t, "guest@example.com")
	request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Team work", "public"))

	// anyone can see who runs the project, but not their email
	for _, path := range []string{"/projects", "/projects/1"} {
		body := request(t, "GET", path, "", "").Body.String()
		assert.Contains(t, body, `"owner_name":"Olive Owner"`)
		assert.NotContains(t, body, "owner@example.com")
	}

	assert.Equal(t, http.StatusUnauthorized, request(t, "POST", "/projects/1/requests", "", joinBody).Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", "/projects/1/requests", owner, joinBody).Code)
	assert.Equal(t, http.StatusBadRequest, request(t, "POST", "/projects/1/requests", guest, `{"role": "owner"}`).Code)
	assert.Equal(t, http.StatusCreated, request(t, "POST", "/projects/1/requests", guest, joinBody).Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", "/projects/1/requests", guest, joinBody).Code)
	assert.Contains(t, request(t, "GET", "/projects/1", guest, "").Body.String(), `"membership":"requested"`)

	// only the owner sees and answers the request
	assert.Contains(t, request(t, "GET", "/projects/requests", owner, "").Body.String(), "I can help")
	assert.NotContains(t, request(t, "GET", "/projects/requests", guest, "").Body.String(), "I can help")
	accept := "/projects/1/requests/1/accept"
	assert.Equal(t, http.StatusForbidden, request(t, "POST", accept, guest, "").Code)
	assert.Equal(t, http.StatusOK, request(t, "POST", accept, owner, "").Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", accept, owner, "").Code)

	body := request(t, "GET", "/projects/1", guest, "").Body.String()
	assert.Contains(t, body, `"membership":"collaborator"`)
	assert.Contains(t, body, `"role":"programmer"`)
}

func TestPrivateAndCompletedProjectsCannotBeJoined(t *testing.T) {
	setupProjectsTest(t)
	_, owner := createUser(t, "owner@example.com")
	_, guest := createUser(t, "guest@example.com")
	request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Hidden", "private"))
	request(t, "POST", "/projects", owner, `{"title": "Done", "visibility": "public", "status": "completed"}`)

	assert.Equal(t, http.StatusNotFound, request(t, "POST", "/projects/1/requests", guest, joinBody).Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", "/projects/2/requests", guest, joinBody).Code)
}

func TestInvitationAndRequestAddAUserOnce(t *testing.T) {
	setupProjectsTest(t)
	_, owner := createUser(t, "owner@example.com")
	guestUser, guest := createUser(t, "guest@example.com")
	request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Both", "public"))
	request(t, "POST", "/projects/1/requests", guest, joinBody)
	request(t, "POST", "/projects/1/collaborators", owner, `{"email": "guest@example.com", "role": "editor"}`)

	assert.Equal(t, http.StatusOK, request(t, "POST", "/projects/1/collaborators/invitations/1/accept", guest, "").Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", "/projects/1/requests/1/accept", owner, "").Code)

	var count int64
	database.DB.Model(&models.Collaborator{}).Where("user_id = ?", guestUser.ID).Count(&count)
	assert.Equal(t, int64(1), count)
}
