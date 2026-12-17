package controllers_test

import (
	"bytes"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"

	"backend/database"
	"backend/models"
	"backend/routes"
	"backend/utils"
)

// request sends a request through the real routes, so missing middleware is caught too
func request(t *testing.T, method, path, token, body string) *httptest.ResponseRecorder {
	t.Helper()
	router := gin.New()
	routes.AuthRoutes(router)
	routes.UsersRoutes(router)
	routes.ProjectsRoutes(router)

	w := httptest.NewRecorder()
	req, err := http.NewRequest(method, path, bytes.NewBufferString(body))
	assert.NoError(t, err)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	router.ServeHTTP(w, req)
	return w
}

func createUser(t *testing.T, email string) (models.User, string) {
	t.Helper()
	user := models.User{Email: email, Password: "hash"}
	assert.NoError(t, database.DB.Create(&user).Error)
	assert.NoError(t, database.DB.Create(&models.UserProfile{UserID: user.ID}).Error)
	token, err := utils.GenerateJWT(user.ID, user.Email)
	assert.NoError(t, err)
	return user, token
}

const projectBody = `{"title": "%s", "visibility": "%s", "status": "open", "required_skills": ["Go"]}`

func TestIDsAreNotRunAsSQL(t *testing.T) {
	setupProjectsTest(t)
	_, token := createUser(t, "victim@example.com")
	request(t, "POST", "/projects", token, fmt.Sprintf(projectBody, "Secret", "public"))

	injection := url.PathEscape("0 OR 1=1")
	for _, path := range []string{"/users/" + injection + "/profile", "/projects/" + injection} {
		w := request(t, "GET", path, token, "")
		assert.Equal(t, http.StatusBadRequest, w.Code, path)
		assert.NotContains(t, w.Body.String(), "victim")
	}
}

func TestProfilesNeedLoginAndHideEmails(t *testing.T) {
	setupProjectsTest(t)
	user, token := createUser(t, "owner@example.com")
	_, otherToken := createUser(t, "other@example.com")
	path := fmt.Sprintf("/users/%d/profile", user.ID)

	assert.Equal(t, http.StatusUnauthorized, request(t, "GET", path, "", "").Code)
	assert.Contains(t, request(t, "GET", path, token, "").Body.String(), user.Email)

	w := request(t, "GET", path, otherToken, "")
	assert.Equal(t, http.StatusOK, w.Code)
	assert.NotContains(t, w.Body.String(), user.Email)
}

func TestRegistrationRejectsBadInput(t *testing.T) {
	setupProjectsTest(t)
	for _, body := range []string{
		`{"email": "not-an-email", "password": "long-enough"}`,
		`{"email": "someone@example.com", "password": "short"}`,
		`{"email": "someone@example.com"}`,
	} {
		assert.Equal(t, http.StatusBadRequest, request(t, "POST", "/auth/register", "", body).Code, body)
	}
	var count int64
	database.DB.Model(&models.User{}).Count(&count)
	assert.Equal(t, int64(0), count)
}

func TestEmailsIgnoreCaseAndLoginDoesNotRevealAccounts(t *testing.T) {
	setupProjectsTest(t)
	w := request(t, "POST", "/auth/register", "", `{"email": "Some.One@Example.com", "password": "long-enough"}`)
	assert.Equal(t, http.StatusCreated, w.Code)
	w = request(t, "POST", "/auth/register", "", `{"email": "some.one@example.com", "password": "long-enough"}`)
	assert.Equal(t, http.StatusConflict, w.Code)

	w = request(t, "POST", "/auth/login", "", `{"email": "SOME.ONE@example.com", "password": "long-enough"}`)
	assert.Equal(t, http.StatusOK, w.Code)

	wrongPassword := request(t, "POST", "/auth/login", "", `{"email": "some.one@example.com", "password": "wrong"}`)
	unknownEmail := request(t, "POST", "/auth/login", "", `{"email": "nobody@example.com", "password": "wrong"}`)
	assert.Equal(t, http.StatusUnauthorized, wrongPassword.Code)
	assert.Equal(t, wrongPassword.Code, unknownEmail.Code)
	assert.Equal(t, wrongPassword.Body.String(), unknownEmail.Body.String())
}

func TestPrivateProjectsAreHidden(t *testing.T) {
	setupProjectsTest(t)
	_, owner := createUser(t, "owner@example.com")
	_, stranger := createUser(t, "stranger@example.com")
	assert.Equal(t, http.StatusCreated, request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Hidden", "private")).Code)
	assert.Equal(t, http.StatusCreated, request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Open", "public")).Code)

	assert.Equal(t, http.StatusOK, request(t, "GET", "/projects/1", owner, "").Code)
	assert.Equal(t, http.StatusNotFound, request(t, "GET", "/projects/1", stranger, "").Code)
	assert.Equal(t, http.StatusNotFound, request(t, "GET", "/projects/1", "", "").Code)
	assert.Equal(t, http.StatusOK, request(t, "GET", "/projects/2", "", "").Code)

	list := request(t, "GET", "/projects", "", "").Body.String()
	assert.Contains(t, list, "Open")
	assert.NotContains(t, list, "Hidden")
}

func TestOnlyOwnersCanUpdateProjects(t *testing.T) {
	setupProjectsTest(t)
	_, owner := createUser(t, "owner@example.com")
	_, stranger := createUser(t, "stranger@example.com")
	request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Before", "public"))
	update := `{"title": "After", "visibility": "private", "status": "completed", "required_skills": []}`

	assert.Equal(t, http.StatusUnauthorized, request(t, "PUT", "/projects/1", "", update).Code)
	assert.Equal(t, http.StatusForbidden, request(t, "PUT", "/projects/1", stranger, update).Code)
	assert.Equal(t, http.StatusNotFound, request(t, "PUT", "/projects/99", owner, update).Code)
	assert.Equal(t, http.StatusBadRequest, request(t, "PUT", "/projects/1", owner, `{"title": " ", "visibility": "private", "status": "open"}`).Code)

	assert.Equal(t, http.StatusOK, request(t, "PUT", "/projects/1", owner, update).Code)
	body := request(t, "GET", "/projects/1", owner, "").Body.String()
	assert.Contains(t, body, `"title":"After"`)
	assert.Contains(t, body, `"status":"completed"`)
	assert.Contains(t, body, `"required_skills":[]`)
}

func TestInvitationsCanOnlyBeAnsweredOnce(t *testing.T) {
	setupProjectsTest(t)
	_, owner := createUser(t, "owner@example.com")
	guest, guestToken := createUser(t, "guest@example.com")
	_, stranger := createUser(t, "stranger@example.com")
	request(t, "POST", "/projects", owner, fmt.Sprintf(projectBody, "Team work", "private"))
	w := request(t, "POST", "/projects/1/collaborators", owner, `{"email": "Guest@Example.com", "role": "researcher"}`)
	assert.Equal(t, http.StatusCreated, w.Code)

	accept := "/projects/1/collaborators/invitations/1/accept"
	assert.Equal(t, http.StatusForbidden, request(t, "POST", accept, stranger, "").Code)
	assert.Equal(t, http.StatusOK, request(t, "POST", accept, guestToken, "").Code)
	assert.Equal(t, http.StatusConflict, request(t, "POST", accept, guestToken, "").Code)

	var count int64
	database.DB.Model(&models.Collaborator{}).Where("user_id = ?", guest.ID).Count(&count)
	assert.Equal(t, int64(1), count)

	// the project now has two collaborators but is still listed once for each of them
	for _, token := range []string{owner, guestToken} {
		body := request(t, "GET", "/projects/user", token, "").Body.String()
		assert.Equal(t, 1, bytes.Count([]byte(body), []byte("Team work")))
	}
}
