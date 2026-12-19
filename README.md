# Smart College Management System (MERN Stack)

A full-stack **MERN** web application (**MongoDB, Express.js, React.js, Node.js**) built for the **Frigga Cloud Labs Software Developer Internship Technical Assessment**.

---

## Problem Statement & Practical Goal

Colleges often track daily attendance, classroom discipline incidents, and campus gate violations across separate paper registers or disconnected spreadsheets. This leads to:

- Delayed visibility into daily attendance trends and low-attendance students (< 75%)
- Duplicate or inconsistent attendance entries across hours
- No centralized history linking gate security violations with student profiles
- Manual effort to generate department-wise analytics or export CSV reports

**Smart College Management System (JCE Portal)** solves this with a single role-based MERN platform uniting **Admin**, **Teacher**, **Security**, and **Student** workflows on top of **MongoDB**.

---

## Core Features

### Role-Based Access Control (RBAC)
- Session-based authentication (`express-session` with `httpOnly`, `sameSite: lax` cookies)
- Passwords hashed securely using `bcryptjs`
- Backend route protection enforcing role permissions (`401` unauthenticated, `403` unauthorized)

### Admin
- **Dashboard**: Live summary computed from MongoDB (total students, today's attendance %, present/absent breakdown, accurate today's vs all-time flag counts, recent discipline & gate flags)
- **Student Management (CRUD)**: Add, edit, delete (with cascade cleanup), search by name or register number, filter by department/year/section, view full student profile modal, and optionally create a student portal login account
- **Attendance Reports**: Filter by department, year, section, and date; live present/absent summary; formula-injection-safe **CSV export**
- **Department Analytics**: Powered by MongoDB aggregation pipelines (`$group`, `$lookup`, `$unwind`) rendered with Recharts bar charts

### Teacher
- **Mark Attendance**: Filter by department, year, section, hour, and date; pre-loads existing entries for that slot; quick *All Present* / *All Absent* actions; **idempotent upsert** (unique compound index on `{ regNo, date, hour }`) prevents duplicate records
- **Discipline Flags**: Search student by register number, see attendance % and today's existing flags, log dress code/grooming/ID card violations with notes, and view recent discipline logs

### Security
- **Gate Entry Logging**: Search student by register number or name (with live matching suggestions), inspect today's existing flags, log gate violations (`No ID Card`, `No Helmet`, `Late Entry`, `Improper Uniform`, `Unauthorized Entry`), and review recent gate logs

### Student
- **My Profile**: Personal details, attendance percentage progress bar with `< 75%` alert, recent hour-wise attendance table, and full discipline & gate flag history (strictly restricted to own record)

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB 8.x + Mongoose 8 (schemas, validation, indexes, aggregation pipelines) |
| **Backend** | Node.js 22, Express.js 4, `express-session`, `bcryptjs`, `cors`, `dotenv` |
| **Frontend** | React 18, Vite 5, React Router v6, Axios, Recharts |
| **Testing** | Node.js built-in test runner (`node:test`) + `assert/strict` integration tests |

---

## Application Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Frontend (client/)"]
    UI["Role-Based Pages\n(Admin / Teacher / Security / Student)"]
    CTX["AuthContext + useAuth"]
    API["Axios API Client\n(withCredentials)"]
    UI --> CTX --> API
  end

  subgraph Server["Node.js + Express API (server/)"]
    MW["Middleware\nCORS · Session · RBAC · Validation · Error Handler"]
    RT["REST Routes\nauth · students · attendance · discipline · dashboard · analytics"]
    MD["Mongoose Models\nUser · Student · Attendance · DisciplineFlag"]
    API -->|HTTP /api JSON + Cookie| MW --> RT --> MD
  end

  DB[("MongoDB\ncollege_mgmt")]
  MD -->|Mongoose ODM| DB
```

### Project Structure

```text
Clg-web/
├── README.md                          # Assessment documentation (this file)
└── college-mgmt/
    ├── client/                        # React.js frontend (Vite)
    │   ├── .env.example
    │   ├── vite.config.js             # Dev server + /api proxy to backend
    │   └── src/
    │       ├── api/client.js          # Configured Axios instance & error helper
    │       ├── context/AuthContext.jsx# Shared session auth state
    │       ├── hooks/useAuth.js       # Re-exports useAuth, api, getApiError
    │       ├── constants.js           # Shared departments/years/sections/violations
    │       ├── components/AppLayout.jsx
    │       └── pages/
    │           ├── Login.jsx
    │           ├── admin/             # Dashboard, Students, AttendanceReports, Analytics
    │           ├── teacher/           # TeacherAttendance, TeacherDiscipline
    │           ├── security/          # GateEntry
    │           └── student/           # StudentProfile
    └── server/                        # Node.js + Express + MongoDB backend
        ├── .env.example
        ├── app.js                     # Express app factory (used by index.js & tests)
        ├── index.js                   # Entry point (connect DB, auto-seed, listen)
        ├── seed.js                    # Idempotent database seeder
        ├── config/
        │   ├── constants.js           # Server-side enums
        │   └── db.js                  # Mongoose connection manager
        ├── models/
        │   ├── User.js                # Auth accounts (bcrypt hash, select: false)
        │   ├── Student.js             # Student records & validation rules
        │   ├── Attendance.js          # Unique { regNo, date, hour } index
        │   └── DisciplineFlag.js      # Discipline & gate violations
        ├── middleware/
        │   ├── auth.js                # requireAuth & requireRole RBAC middleware
        │   ├── validate.js            # Payload validation & CSV sanitization
        │   └── errorHandler.js        # asyncHandler, 404 & global error handler
        ├── routes/
        │   ├── auth.js
        │   ├── students.js
        │   ├── attendance.js
        │   ├── discipline.js
        │   ├── dashboard.js
        │   └── analytics.js
        └── tests/
            └── api.test.js            # Automated API & RBAC integration tests
```

---

## REST API Overview

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health check |
| `POST` | `/api/auth/login` | Public | Authenticate user (`username`, `password`, `role`) |
| `POST` | `/api/auth/logout` | Public | Destroy session & clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Get currently logged-in user |
| `GET` | `/api/dashboard` | Admin | Live daily stats & recent 5 flags |
| `GET` | `/api/analytics/departments` | Admin | MongoDB aggregation stats per department |
| `GET` | `/api/students` | Admin / Teacher / Security | Filter/search students (`department`, `year`, `section`, `search`) |
| `POST` | `/api/students` | Admin | Create student (optionally create student portal login) |
| `GET` | `/api/students/:regNo` | Staff / Own Student | Profile + attendance % + discipline/gate history |
| `PUT` | `/api/students/:regNo` | Admin | Update student details |
| `DELETE` | `/api/students/:regNo` | Admin | Delete student & cascade attendance/flags/login |
| `GET` | `/api/attendance` | Admin / Teacher | Filter attendance records |
| `GET` | `/api/attendance/summary` | Admin / Teacher | Daily attendance summary |
| `GET` | `/api/attendance/export` | Admin / Teacher | Export filtered attendance as CSV |
| `POST` | `/api/attendance` | Admin / Teacher | Bulk upsert attendance for a class slot |
| `GET` | `/api/discipline` | Admin / Teacher / Security | List discipline & gate flags (`category`, `date`, `regNo`) |
| `GET` | `/api/discipline/count` | Admin / Teacher / Security | Count flags (optionally filtered by `date`) |
| `POST` | `/api/discipline` | Admin / Teacher / Security | Log a discipline or gate violation |

---

## Installation & Execution Instructions

### Prerequisites
- **Node.js** 18+ (tested with Node 22)
- **MongoDB** 6+ running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection URI

### 1. Clone the repository

```bash
git clone https://github.com/KishorJJ11/Clg-web.git
cd Clg-web/college-mgmt
```

### 2. Configure & start the backend (`server/`)

```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
```

Edit `.env` with your MongoDB URI and session secret:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/college_mgmt
SESSION_SECRET=change-this-to-a-strong-secret
CLIENT_ORIGIN=http://localhost:5173
AUTO_SEED=true
```

(Optional) Run the idempotent seed script manually:

```bash
npm run seed
```

Start the backend server:

```bash
npm start
# or for auto-reload in development:
npm run dev
```

Verify health: open `http://localhost:5000/api/health` -> `{ "status": "ok", "database": "connected" }`.

### 3. Start the frontend (`client/`)

Open a second terminal:

```bash
cd college-mgmt/client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. In development, Vite automatically proxies `/api` requests to `http://localhost:5000`.

### Demo Credentials (created by `seed.js`)

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Teacher | `teacher1` | `teacher123` |
| Security | `security1` | `security123` |
| Student | `21CS001` | `student123` |

---

## Screenshots & Demonstration

> _Add screenshots or a short screen recording link before submitting._

Recommended captures to attach inside `docs/screenshots/`:
1. **Login Page** (role selector & authentication)
2. **Admin Dashboard & Analytics** (live KPIs + Recharts bar charts)
3. **Student Management CRUD** (modal + filters)
4. **Teacher Mark Attendance & Discipline Flags**
5. **Security Gate Entry** (lookup + recent logs)
6. **Student Profile** (attendance % bar + flag history)

---

## Testing & Verification

### Automated Backend Integration Tests

Ensure MongoDB is running locally, then run:

```bash
cd college-mgmt/server
npm test
```

The suite (`server/tests/api.test.js`, **11 passing tests**) verifies:
- Health check & MongoDB connectivity
- Unauthenticated `401` enforcement
- Login input validation (`400`) & wrong credential/role rejection (`401`)
- Admin Student CRUD (`400` validation including `MAX_NAME_LENGTH = 100`, `201` create, `409` duplicate, `200` update, `200` cascade delete, `404` repeated delete)
- Teacher attendance bulk upsert (accurate `total` count, conflicting duplicate `regNo` rejected with `400`, re-submitting same student/date/hour updates rather than duplicates) & CSV export
- Invalid `date` query parameter rejection (`400`) on `GET /api/attendance` (format and calendar validity)
- `GET /api/attendance/summary` accuracy cross-checked against actual attendance records
- Security gate violation logging (`400` invalid type, `404` missing student, `201` valid log)
- Strict RBAC (`teacher` gets `403` attempting `DELETE /api/students/:regNo`; `student` gets `403` on other students' profiles, `/api/dashboard`, and `/api/students`, and `200` on their own profile)

### Frontend Production Build Check

```bash
cd college-mgmt/client
npm run build
```

### Known Limitations
- **Session Store**: Uses `express-session`'s default in-memory store for local simplicity. For multi-instance production deployment, swap in `connect-mongo` so sessions persist across server restarts.
- **Password Reset / Email Notifications**: Not yet implemented; admins set initial passwords when creating student login accounts.
- **Pagination**: Student list and attendance report endpoints cap results (`limit` up to 1000); server-side cursor/page pagination would be needed for tens of thousands of records.
- **Live Hosting**: If deploying frontend (Vercel) and backend (Render/Railway) separately, configure `VITE_API_URL`, `CLIENT_ORIGIN`, `MONGO_URI` (Atlas), `SESSION_SECRET`, and `NODE_ENV=production`.

---

## Code0 AI Development Tool Usage Experience

I installed and used the **[CodeZero (`frigga.code0`) VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** connected to **OpenRouter** (OAuth PKCE) for code reviews, edge-case analysis, and test design across 4 specific development activities:

### Activity 1: Input Validation, Regex/NoSQL Injection & CSV Safety Review
- **Task / Prompt:** Asked Code0 to review `college-mgmt/server/middleware/validate.js` and `college-mgmt/server/routes/students.js` for input validation gaps, regex/NoSQL injection risks, and CSV formula injection edge cases.
- **How Code0 helped:** Confirmed `escapeRegex`, `typeof` guards, and `sanitizeCsvCell` prevented active injection bugs, and surfaced real validation consistency gaps: missing `MAX_NAME_LENGTH = 100` in middleware (present only on the Mongoose model), loose `Boolean(req.body.createLogin)` coercion, and inline password validation in the route handler.
- **What I independently verified:**
  - Verified Code0's claim that an empty `{}` body on `PUT /api/students/:regNo` would be a silent `200` no-op was a **false positive** — `validateStudentPayload({}, { isUpdate: true })` already rejects missing `name`, `department`, `year`, and `section` with `400`.
  - Caught that Code0's suggested diff omitted the `!isUpdate` guard on `createLogin`/`password` validation and mixed those auth fields into `data` passed to `Student.create`. I kept them separated in a dedicated `login` return object.
  - Also noticed an initial `Auto (free)` edit attempt stalled in reasoning without modifying files, so I switched to concise review prompts in a fresh chat and applied verified edits directly.
- **Final outcome:** Added `MAX_NAME_LENGTH = 100`, strict `body.createLogin === true`, and `!isUpdate`-guarded password validation inside `validate.js`, simplified `routes/students.js`, and added a test for names exceeding 100 characters. All backend tests pass.

### Activity 2: Designing Edge-Case API Integration Tests
- **Task / Prompt:** Asked Code0 to review `college-mgmt/server/tests/api.test.js` and propose snippets for missing edge-case tests: teacher `DELETE /api/students/:regNo` (`403`), malformed/invalid calendar dates on `GET /api/attendance` (`400`), and `GET /api/attendance/summary` accuracy.
- **How Code0 helped:** Cross-referenced `routes/students.js`, `routes/attendance.js`, `middleware/auth.js`, and `seed.js`, and generated ready-to-adapt `node:test` cases matching the existing `request` helper and login pattern (including both `"not-a-date"` and `"2026-13-45"`).
- **What I independently verified:**
  - Caught a **subtle logic mismatch** in Code0's summary test snippet: it used `list.data.find((r) => r.regNo === reg).status === "present"`, which only checks the first record per student. In `routes/attendance.js`, a student is counted present if *any* record on that date is `"present"` (via `Set`), so I replaced `.find(...)` with `.some((r) => r.regNo === reg && r.status === "present")` and added `limit=1000` plus `login.status === 200` checks.
- **Final outcome:** Added all 3 edge-case tests (expanding the suite to **11/11 passing** integration tests against MongoDB 8.0).

### Activity 3: Modal Keyboard Navigation & Accessibility Review
- **Task / Prompt:** Asked Code0 to review `StudentModal` and `ProfileModal` in `college-mgmt/client/src/pages/admin/Students.jsx` for keyboard handling, accessibility, and UX issues.
- **How Code0 helped:** Identified missing `Escape`-to-close, backdrop click dismissal, dialog semantics (`role="dialog"`, `aria-modal`, `aria-labelledby`), close button `aria-label`, focus restoration, `htmlFor`/`id` label pairing, `role="alert"` on errors, `role="status"` on loading states, `AbortController` cleanup for `ProfileModal` fetches, and `role="progressbar"` attributes on the attendance bar — and recommended extracting a shared `<Modal>` wrapper.
- **What I independently verified:**
  - Refined backdrop closing from `onClick` to `onMouseDown` (checking `e.target === e.currentTarget`) so dragging text out of an input onto the overlay does not accidentally dismiss the modal.
  - Used React's `useId()` for unique `aria-labelledby` IDs and kept a ref to `onClose` so the `keydown` listener does not re-subscribe on every render.
  - Rebuilt the frontend with `npm run build` to confirm zero compile/bundle errors.
- **Final outcome:** Extracted a reusable accessible `<Modal>` component in `Students.jsx`, applied all verified ARIA/focus/cleanup fixes, and verified clean Vite production build.

### Activity 4: Auditing `bulkWrite` Upsert & Unique Index Edge Cases
- **Task / Prompt:** Asked Code0 to review `college-mgmt/server/models/Attendance.js` and `college-mgmt/server/routes/attendance.js` for edge cases with `bulkWrite` upsert and the unique `{ regNo, date, hour }` index, and to suggest a MongoDB aggregation pipeline for students below 75% attendance.
- **How Code0 helped:** Caught two real issues: (1) `totalAffected` in `POST /api/attendance` double-counted modified records by summing `upsertedCount + modifiedCount + matchedCount` (since `modifiedCount` is a subset of `matchedCount`), and (2) duplicate `regNo` entries within a single batch were only deduplicated for the existence check, allowing silent last-write-wins overwrites. It also provided a `$group`/`$project`/`$lookup` aggregation pipeline to query low-attendance students.
- **What I independently verified:**
  - Checked Code0's claim that concurrent `E11000` errors would return a generic `500` — confirmed it was **already handled** by the global `errorHandler` in `middleware/errorHandler.js` (returns `409 Conflict`).
  - Verified Mongoose index creation and MongoDB `bulkWrite` return fields, then fixed `totalAffected = upsertedCount + modifiedCount` and added in-batch duplicate/conflicting status detection in `validateAttendancePayload` (returning `400` on conflicts).
- **Final outcome:** Applied both verified fixes in `routes/attendance.js` and `middleware/validate.js`, added regression assertions to `api.test.js`, and confirmed **11/11 tests pass** against MongoDB 8.0.
