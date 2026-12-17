# 🎓 The Grid: A Research Collaboration Platform

## 🚀 Project Overview

This project is a research collaboration platform designed to help **graduate students, postdocs, and faculty** connect across universities.

## 📌 Key Features

- **Project Collaboration**: Users can create, join, and manage collaborative research projects.
- **Search & Discovery**: Find collaborators and projects based on expertise and research interests.
- and more...

## Development Setup

#### 1. Prerequisites

Ensure you have the following installed:

- **Git**
- **Node.js 22.22.3+ or 24.15+ & npm** (for frontend)
- **Go 1.26+** (for backend)

#### 2. Clone the repository

```bash
git clone https://github.com/swecrocs/Crocs_SE_Project.git
cd Crocs_SE_Project
```

#### 3. Frontend Setup

- Navigate to the frontend folder
  ```bash
  cd frontend/SE_Project
  ```
- Install dependencies
  ```bash
  npm install   # or `npm ci` if you want a clean, lockfile‑exact install
  ```
- Run the dev server
  ```bash
  npm start     # should invoke `ng serve --open` and open http://localhost:4200
  ```
- After that you should see your app live at http://localhost:4200.

#### 4. Backend Setup

- Navigate to the `backend` directory
  ```bash
  cd backend
  ```
- Install dependencies
  ```bash
  go mod tidy
  ```
- Run the backend server
  ```bash
  go run main.go
  ```
- Set a `JWT_SECRET` environment variable to a long random string wherever the backend is deployed. Without it, the server
  generates a random key on each start and everyone has to log in again after a restart.
- These environment variables are optional:

  | Variable          | Default                 | What it sets                                           |
  | ----------------- | ----------------------- | ------------------------------------------------------ |
  | `ALLOWED_ORIGINS` | `http://localhost:4200` | Sites that may call the API, separated by commas       |
  | `PORT`            | `8080`                  | The port the server listens on                         |
  | `DB_PATH`         | `users.db`              | The SQLite database file                               |
  | `DATABASE_URL`    | not set                 | A Postgres database to use instead of SQLite           |

- Need access to the backend API docs? Visit
  ```
  http://localhost:8080/swagger/index.html#/
  ```

#### 5. Deployment

`netlify.toml` and `render.yaml` set up the frontend on [Netlify](https://netlify.com) and the backend on
[Render](https://render.com).

- Create a Postgres database and give Render its address as `DATABASE_URL`. Files on Render's free plan are lost on every
  restart, so SQLite can't be used there.
- Put the backend's address in `src/environments/environment.production.ts`, and the frontend's in `ALLOWED_ORIGINS`.

## Team Members and Roles

| Name                     | Role      |
| ------------------------ | --------- |
| Gianfranco Cortes-Arroyo | Back-end  |
| Sri Vaishnavi Borusu     | Back-end  |
| Bo-Hao Wang              | Front-end |
| Sanket Jadhao            | Front-end |
