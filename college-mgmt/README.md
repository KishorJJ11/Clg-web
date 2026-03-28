# Smart College Management System

A full-stack React.js + Node.js web application for college attendance and discipline management.

## Project Structure

```
college-mgmt/
├── client/          ← React.js frontend (JSX)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── admin/         (Dashboard, Students, AttendanceReports, Analytics)
│   │   │   ├── teacher/       (TeacherAttendance, TeacherDiscipline)
│   │   │   ├── security/      (GateEntry)
│   │   │   └── student/       (StudentProfile)
│   │   ├── components/
│   │   │   └── AppLayout.jsx
│   │   ├── hooks/
│   │   │   └── useAuth.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── server/          ← Node.js backend (Express)
    ├── routes/
    │   ├── auth.js
    │   ├── students.js
    │   ├── attendance.js
    │   ├── discipline.js
    │   ├── dashboard.js
    │   └── analytics.js
    ├── db.js
    ├── index.js
    └── package.json
```

## Prerequisites

- Node.js 18+
- PostgreSQL (running locally or remote)

## Setup & Run

### 1. Set up the Database

Make sure PostgreSQL is running. Create a database:

```sql
CREATE DATABASE college_mgmt;
```

### 2. Start the Backend Server

```bash
cd server
npm install
DATABASE_URL=postgresql://postgres:password@localhost:5432/college_mgmt node index.js
```

The server will auto-create tables and seed sample data on first run.

Set `DATABASE_URL` to match your PostgreSQL credentials.

### 3. Start the Frontend (separate terminal)

```bash
cd client
npm install
npm start
```

Open http://localhost:5173 in your browser.

## Login Credentials

| Role     | Username   | Password    |
|----------|------------|-------------|
| Admin    | admin      | admin123    |
| Teacher  | teacher1   | teacher123  |
| Security | security1  | security123 |
| Student  | 21CS001    | student123  |

## Features

### Admin
- Dashboard with live stats
- Student CRUD (Add / Edit / Delete)
- Attendance reports with filters
- CSV export
- Department analytics with charts

### Teacher
- Mark class attendance (by dept/year/section/hour)
- Timestamped submission
- Raise discipline flags (Dress Code, Grooming)

### Security
- Gate entry logging (No ID Card, No Helmet, Late Entry)
- Quick-scan view of today's flags per student

### Student
- View own attendance percentage
- View discipline history

## Tech Stack

- **Frontend**: React 18, React Router v6, Recharts, Axios
- **Backend**: Node.js, Express, express-session, pg (PostgreSQL)
- **Database**: PostgreSQL
