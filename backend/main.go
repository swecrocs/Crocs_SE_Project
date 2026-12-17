package main

import (
	"backend/database"
	_ "backend/docs"
	"backend/routes"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

// @title    The Grid Backend API
// @version  0.0
// @host     localhost:8080
// @BasePath /
// @securityDefinitions.apikey BearerAuth
// @in       header
// @name     Authorization
func main() {
	// initialize database
	database.InitDatabase()
	// initialize router
	router := gin.Default()
	// use the connection's own address, not headers a client can fake
	if err := router.SetTrustedProxies(nil); err != nil {
		log.Fatal(err)
	}
	// enable CORS
	router.Use(cors.New(cors.Config{
		AllowOrigins:     strings.Split(envOr("ALLOWED_ORIGINS", "http://localhost:4200"), ","), // where the frontend is hosted
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))
	// register routes
	routes.AuthRoutes(router)
	routes.UsersRoutes(router)
	routes.ProjectsRoutes(router)
	// lets the host check that the server is up
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
	// swagger endpoint
	router.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))
	// start server
	server := &http.Server{
		Addr:              ":" + envOr("PORT", "8080"),
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Println("Listening on", server.Addr)
	log.Fatal(server.ListenAndServe())
}

func envOr(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}
