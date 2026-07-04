# Blue LMS

Blue LMS is the first scaffold for a Blue Academy learning management system. Version 1 focuses on the workflow from the shared project notes:

- Manage levels.
- Manage classes tied to a level.
- Store lessons with PDF links and learning objectives.
- Assign lessons to classes.
- Display a modern teacher/admin dashboard.

## Project Structure

```text
backend/   Spring Boot API with H2 seed data
frontend/  React + TypeScript + Vite dashboard
```

## Backend

Requirements:

- Java 21 or newer
- No global Maven install required. Use the included Maven wrapper.

Run:

```bash
cd backend
./mvnw spring-boot:run
```

API endpoints:

- `GET /api/levels`
- `POST /api/levels`
- `GET /api/classes`
- `POST /api/classes`
- `GET /api/lessons`
- `POST /api/lessons` with multipart form data, including a PDF file
- `GET /api/lesson-tasks`
- `POST /api/lesson-tasks`
- `GET /api/assignments`
- `POST /api/assignments`

The backend runs on `http://localhost:8080`.

Uploaded lesson PDFs are stored locally under `backend/uploads/lessons` while running in development.

## Frontend

Run:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

## Next Step

The next practical milestone is to add real admin forms for creating levels, classes, lessons, and assignments from the dashboard.
