package database

import (
	"backend/models"
	"log"
	"os"

	"gorm.io/driver/postgres"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

// global database instance
var DB *gorm.DB

// initialize database connection
func InitDatabase() {
	var err error
	// TranslateError turns driver errors into gorm errors such as gorm.ErrDuplicatedKey
	DB, err = gorm.Open(dialector(), &gorm.Config{TranslateError: true})
	if err != nil {
		log.Fatal("Failed to connect to the database: ", err)
	}

	err = DB.AutoMigrate(
		&models.User{},
		&models.UserProfile{},
		&models.Project{},
		&models.Collaborator{},
		&models.Invitation{},
		&models.JoinRequest{},
	)
	if err != nil {
		log.Fatal("Failed to set up database tables: ", err)
	}
}

// dialector picks Postgres when DATABASE_URL is set, which hosts without permanent disks need.
// Otherwise the data goes to a local SQLite file.
func dialector() gorm.Dialector {
	if url := os.Getenv("DATABASE_URL"); url != "" {
		return postgres.Open(url)
	}
	path := os.Getenv("DB_PATH")
	if path == "" {
		path = "users.db"
	}
	return sqlite.Open(path)
}
