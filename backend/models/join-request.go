package models

import "gorm.io/gorm"

// JoinRequest is a user asking to join a public project. It uses the same statuses as an
// Invitation, which goes the other way: the owner asking a user.
type JoinRequest struct {
	gorm.Model
	ProjectID uint             `gorm:"not null;index" json:"project_id"`
	Project   Project          `gorm:"foreignKey:ProjectID" json:"-"`
	UserID    uint             `gorm:"not null;index" json:"user_id"`
	User      User             `gorm:"foreignKey:UserID" json:"-"`
	Role      CollaboratorRole `gorm:"not null" json:"role"`
	Message   string           `json:"message"`
	Status    InvitationStatus `gorm:"not null" json:"status"`
}
