package controllers

import (
	"backend/models"

	"gorm.io/gorm"
)

// How the user looking at a project is involved in it
const (
	membershipNone         = "none"
	membershipRequested    = "requested"
	membershipCollaborator = "collaborator"
	membershipOwner        = "owner"
)

func findMembership(db *gorm.DB, project models.Project, userID uint) (string, error) {
	if userID == 0 {
		return membershipNone, nil
	}
	if project.OwnerID == userID {
		return membershipOwner, nil
	}

	member, err := isCollaborator(db, project.ID, userID)
	if err != nil {
		return "", err
	}
	if member {
		return membershipCollaborator, nil
	}

	var count int64
	err = db.Model(&models.JoinRequest{}).
		Where("project_id = ? AND user_id = ? AND status = ?", project.ID, userID, models.InvitationStatusPending).
		Count(&count).Error
	if err != nil {
		return "", err
	}
	if count > 0 {
		return membershipRequested, nil
	}
	return membershipNone, nil
}

// parseAnswer turns the action in a URL into the status it leads to
func parseAnswer(action string) (models.InvitationStatus, bool) {
	switch action {
	case "accept":
		return models.InvitationStatusAccepted, true
	case "reject":
		return models.InvitationStatusRejected, true
	default:
		return "", false
	}
}

// addCollaborator adds a user to a project once, however they got there. A user can have both
// an invitation and a request waiting, so this also settles whichever one is left.
func addCollaborator(tx *gorm.DB, projectID, userID uint, role models.CollaboratorRole) error {
	err := tx.Model(&models.JoinRequest{}).
		Where("project_id = ? AND user_id = ? AND status = ?", projectID, userID, models.InvitationStatusPending).
		Update("status", models.InvitationStatusAccepted).Error
	if err != nil {
		return err
	}
	err = tx.Model(&models.Invitation{}).
		Where("project_id = ? AND status = ? AND LOWER(email) IN (SELECT LOWER(email) FROM users WHERE id = ?)",
			projectID, models.InvitationStatusPending, userID).
		Update("status", models.InvitationStatusAccepted).Error
	if err != nil {
		return err
	}

	member, err := isCollaborator(tx, projectID, userID)
	if err != nil || member {
		return err
	}
	return tx.Create(&models.Collaborator{
		ProjectID: projectID,
		UserID:    userID,
		Role:      string(role),
	}).Error
}
