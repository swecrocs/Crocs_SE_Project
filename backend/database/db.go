package database

import (
	"backend/models"
	"log"
	"os"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

// global database instance
var DB *gorm.DB

// initialize database connection
func InitDatabase() {
	path := os.Getenv("DB_PATH")
	if path == "" {
		path = "users.db"
	}

	var err error
	// TranslateError turns driver errors into gorm errors such as gorm.ErrDuplicatedKey
	DB, err = gorm.Open(sqlite.Open(path), &gorm.Config{TranslateError: true})
	if err != nil {
		log.Fatal("Failed to connect to users database: ", err)
	}

	err = DB.AutoMigrate(
		&models.User{},
		&models.UserProfile{},
		&models.Project{},
		&models.Collaborator{},
		&models.Invitation{},
	)
	if err != nil {
		log.Fatal("Failed to set up database tables: ", err)
	}
}
