# Student Assignment Manager

A full-stack MERN web application for managing academic assignments, student submissions, and grading, with file storage handled by a private Supabase Storage bucket.

## Tech Stack

- **Frontend (`client/`)**: React, Vite, React Router, plain CSS
- **Backend (`server/`)**: Node.js, Express, Mongoose (MongoDB Atlas)
- **Authentication**: `bcryptjs` password hashing + JWT (`Authorization: Bearer <token>`)
- **File Storage**: Supabase Storage (private bucket `submissions`, server-side only via `multer` memory storage and 60-second signed URLs)

## Folder Structure

```text
assign/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, ProtectedRoute, admin & teacher views
│   │   ├── context/         # AuthContext (token & session restore)
│   │   ├── pages/           # Login, Register, Student/Teacher/Admin dashboards
│   │   └── utils/           # apiRequest fetch wrapper
│   └── .env.example
├── server/                  # Express + Mongoose backend
│   ├── config/db.js         # MongoDB Atlas connection
│   ├── middleware/auth.js   # verifyToken & requireRole(...roles)
│   ├── models/              # User, Class, Subject, Assignment, Submission
│   ├── routes/              # authRoutes, adminRoutes, teacherRoutes, studentRoutes
│   ├── utils/storage.js     # Supabase Storage wrapper (upload, delete, getSignedUrl)
│   ├── seed.js              # Seeds the initial Admin user from server/.env
│   ├── index.js             # Express entry point
│   └── .env.example
└── README.md
```

## Roles & Features

- **Admin** (seeded via `server/seed.js`):
  - Create, edit, and delete Classes, Subjects, Teachers, and Students
- **Teacher** (created by Admin):
  - Create, edit, and delete Assignments
  - View submitted and pending students per assignment
  - Download student submissions and enter/update marks (`0` to `maxMarks`) and feedback
- **Student** (self-registers and selects one Class):
  - View assignments for their class with status (`Pending`, `Submitted`, `Graded`, `Overdue`)
  - Upload or replace a file (`PDF`, `DOCX`, `ZIP`, max `10 MB`) before the deadline
  - Download their own submitted file and view marks/feedback

## Setup Instructions

### 1. Prerequisites
- Node.js (v18+ recommended)
- A **MongoDB Atlas** database and connection string (`MONGO_URI`)
- A **Supabase** project with a **private** Storage bucket named `submissions`

### 2. Configure Environment Variables

#### Server (`server/.env`)
Copy `server/.env.example` to `server/.env` and update the values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/assignment_manager?retryWrites=true&w=majority
JWT_SECRET=your_long_random_jwt_secret
CLIENT_URL=http://localhost:5173

SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_BUCKET=submissions

ADMIN_NAME=Admin User
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=Admin@123
```

> **Note:** If port `5000` is already in use on your machine, set `PORT=5001` in `server/.env` and update `VITE_API_URL=http://localhost:5001/api` in `client/.env`.

#### Client (`client/.env`)
Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 4. Seed the Admin User

From the `server/` directory, run:

```bash
npm run seed
```

This creates the admin account using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `server/.env` (safe to re-run; it skips creation if the admin already exists).

### 5. Run the Application

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 (Backend)
cd server
npm run dev
```

```bash
# Terminal 2 (Frontend)
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Overview

- **Auth (`/api/auth`)**: `GET /classes`, `POST /register`, `POST /login`, `GET /me`
- **Admin (`/api/admin`)**: CRUD for `/classes`, `/subjects`, `/teachers`, `/students`
- **Teacher (`/api/teacher`)**: `GET /options`, CRUD `/assignments`, `GET /assignments/:id/submissions`, `PUT /submissions/:submissionId/grade`, `GET /submissions/:submissionId/download`
- **Student (`/api/student`)**: `GET /assignments`, `POST /assignments/:assignmentId/submit`, `GET /submissions/:submissionId/download`
