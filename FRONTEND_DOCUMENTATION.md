# Frontend Codebase Documentation

This document explains every source file in `frontend/src/`, including its purpose, every function/component (inputs, state, return/render behavior, and how requests flow to the FastAPI + Supabase backend), and why it is used.

---

### 1. React Application Entry Point

**File name:** `frontend/src/main.jsx`

**Purpose:**
Mounts the root React component (`App`) into the DOM element `#root` inside `React.StrictMode` and imports global styles from `index.css`.
- **Execution flow:** `createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>)`.

**Why we used it:**
Standard Vite + React 18/19 entry point that initializes the component tree and attaches global CSS once.

---

### 2. API Client & Token Storage

**File name:** `frontend/src/api.js`

**Purpose:**
Centralizes all HTTP calls to the FastAPI backend (`VITE_API_URL` or `http://127.0.0.1:8000/api/v1`) and manages JWT + role persistence across `localStorage` (when **Remember Me** is checked) and `sessionStorage` (when unchecked).
- **Storage helpers:**
  - `getToken()` / `setToken(token, remember = true)`: Reads/writes `ims_token`.
  - `getRole()` / `setRole(role, remember = true)`: Reads/writes `ims_role` (`"admin"` or `"student"`).
- **`request(path, options = {})`**:
  - **Takes:** Relative API `path` and `fetch` `options`.
  - **Returns:** Parsed JSON response (or throws `Error` with backend `detail` message on non-2xx responses).
  - **Flow:** Attaches `Authorization: Bearer <token>`, sets `Content-Type: application/json` for JSON bodies (leaving `URLSearchParams` form-encoded for OAuth2 login endpoints), calls `fetch`, and handles errors uniformly.
- **`api` object methods:**
  - **Auth:** `registerAdmin`, `loginAdmin`, `registerStudentAccount`, `loginStudent(studentId, password, rememberMe)`, `forgotStudentPassword`.
  - **Admin Students:** `listStudents`, `createStudent`, `updateStudent`, `deactivateStudent`, `getStudentReport`.
  - **Admin Academics:** `listCourses`, `createCourse`, `listBatches`, `createBatch`, `listEnrollments`, `createEnrollment`.
  - **Admin Activities:** `listAttendance`, `markAttendance`, `listFeePayments`, `recordFeePayment`, `getFeeSummary`, `createExam`, `addExamMark`, `listExamResults`.
  - **Student Portal:** `getStudentMe`, `getStudentEnrollments`, `getStudentAttendance`, `getStudentFees`, `payStudentFee`, `getStudentExamResults`, `getStudentReportSelf`.

**Why we used it:**
Avoids repeating `fetch`, base URLs, auth headers, and error parsing across components.

---

### 3. Root Application Shell & Role Routing

**File name:** `frontend/src/App.jsx`

**Purpose:**
Controls authentication state, role-based view switching (`admin` vs `student`), global data loading, and toast notifications.
- **State:** `authed`, `role`, `tab` (`"students"`, `"academics"`, `"activities"`), `toasts`, admin data lists (`students`, `courses`, `batches`, `enrollments`, `attendance`, `feePayments`), and student portal data (`studentProfile`, `studentEnrollments`, `studentAttendance`, `studentFees`, `studentExamResults`, `studentReport`).
- **`pushToast(message, type)` / `dismissToast(id)`**: Displays auto-dismissing (4s) notice/error banners.
- **`refreshAll()`**: Checks `getRole()`. If `"student"`, fetches all 6 `/student/*` endpoints in parallel; if `"admin"`, fetches students, courses, batches, enrollments, attendance, and fee payments in parallel. Clears tokens and signs out automatically if the backend rejects expired/invalid credentials.
- **Render flow:** Renders `<AuthGate />` when unauthenticated; otherwise renders the top bar (`Refresh`, `Sign Out`), either `<StudentPortal />` (for students) or the 3-tab admin workspace (`StudentsPanel`, `AcademicsPanel`, `ActivitiesPanel`).

**Why we used it:**
Keeps shared data fetching and role-based navigation in one place so child panels stay focused on their forms and tables.

---

### 4. Authentication Gate (Admin & Student)

**File name:** `frontend/src/components/AuthGate.jsx`

**Purpose:**
Renders the login, registration, and student password-reset card before entering the app.
- **Props:** `onAuthenticated(nextRole)` callback invoked after successful login.
- **State:** `role` (`"admin"` | `"student"`), `mode` (`"login"` | `"register"` | `"forgot"`), form fields (`username`, `studentId`, `firstName`, `lastName`, `email`, `phone`, `address`, `password`, `newPassword`), `rememberMe`, `showPassword`, `error`, `notice`.
- **`handleSubmit(e)`**:
  - **Admin mode:** Calls `api.registerAdmin` (register) or `api.loginAdmin` (login), stores `"admin"` role + token, and notifies `App`.
  - **Student mode:**
    - `register`: Calls `api.registerStudentAccount`, receives auto-generated `student_code` (e.g. `STU-0001`), pre-fills `studentId`, and switches to login.
    - `forgot`: Calls `api.forgotStudentPassword` with Student ID + registered email + new password.
    - `login`: Calls `api.loginStudent(studentId, password, rememberMe)`, stores `"student"` role + token in `localStorage` or `sessionStorage`, and notifies `App`.

**Why we used it:**
Supports both Admin and Student authentication flows (including Student ID login, Remember Me, Forgot Password, and Show/Hide password) in one clean component.

---

### 5. Admin Students & Reports Panel

**File name:** `frontend/src/components/StudentsPanel.jsx`

**Purpose:**
Allows admins to register students (with an optional login password), browse the student directory, activate/deactivate students, and inspect a student's combined report.
- **Props:** `students`, `onRefresh`, `onError`, `onNotice`.
- **`handleCreate(e)`**: Submits `first_name`, `last_name`, `email`, `phone`, `address`, and optional `password` to `POST /api/v1/students`, which persists the student (and auto-generated `STU-...` code) in Supabase.
- **`handleToggleActive(student)`**: Calls `api.deactivateStudent` or `api.updateStudent(id, { is_active: true })`.
- **`handleViewReport(studentId)`**: Fetches `GET /api/v1/students/{id}/report` and renders the KPI summary (Enrollments, Attendance %, Pending Fees, Exams Taken) and enrollments table.

**Why we used it:**
Gives admins a single tab for student onboarding, directory management, and quick academic/fee summaries.

---

### 6. Admin Courses, Batches & Enrollments Panel

**File name:** `frontend/src/components/AcademicsPanel.jsx`

**Purpose:**
Manages course creation, batch scheduling, and student enrollments.
- **Props:** `students`, `courses`, `batches`, `enrollments`, `onRefresh`, `onError`, `onNotice`.
- **`handleCreateCourse(e)`**: Submits course `code`, `name`, `duration_weeks`, `fee_amount` to `POST /api/v1/courses`.
- **`handleCreateBatch(e)`**: Submits `course_id`, `name`, `trainer_name`, `schedule`, `start_date`, `max_capacity` to `POST /api/v1/batches`.
- **`handleEnroll(e)`**: Enrolls a selected student into a course and batch via `POST /api/v1/enrollments`, then refreshes tables.

**Why we used it:**
Provides the academic setup required before attendance, fee payments, or exam marks can be recorded.

---

### 7. Admin Attendance, Fees & Exams Panel

**File name:** `frontend/src/components/ActivitiesPanel.jsx`

**Purpose:**
Handles daily attendance marking, fee payment recording (with conditional `Transaction Number`), and exam creation/grading.
- **Props:** `students`, `courses`, `batches`, `enrollments`, `attendance`, `feePayments`, `onRefresh`, `onError`, `onNotice`.
- **`handleAttendance(e)`**: Marks `present`/`absent`/`leave` via `POST /api/v1/attendance` and displays the recent Attendance Log table.
- **`handleFeePayment(e)` & `handleCheckFee(enrollmentId)`**:
  - Shows a required **Transaction Number** input whenever `payment_method` is `upi`, `card`, or `bank_transfer` (hidden and cleared for `cash`).
  - Submits `POST /api/v1/fees/payments` to persist the payment in Supabase, refreshes the enrollment's fee summary, and displays the **Fee Payments** table with the **Transaction Number** column.
- **`handleCreateExam(e)` & `handleRecordMark(e)`**: Creates exams (`POST /api/v1/examinations`), records marks (`POST /api/v1/examinations/{id}/marks`), and displays calculated percentages, grades, and pass/fail results.

**Why we used it:**
Combines all day-to-day operational workflows (attendance, fee collection, and grading) in one admin tab.

---

### 8. Student Portal View

**File name:** `frontend/src/components/StudentPortal.jsx`

**Purpose:**
Provides the student-facing dashboard when signed in as a student.
- **Props:** `profile`, `enrollments`, `attendance`, `fees`, `examResults`, `report`, `onRefresh`, `onError`, `onNotice`.
- **`handlePayFee(e)`**: Lets the student select one of their own enrollments, choose a payment method (`cash`, `upi`, `card`, `bank_transfer`), enter a **Transaction Number** when applicable, and submit to `POST /api/v1/student/fees/payments`.
- **Render sections:** Student KPI summary (Enrollments, Attendance %, Pending Fees, Exams Taken), Pay Fee form + Fee Summaries table, My Fee Payments table (including **Transaction Number**), My Enrollments table, Attendance log, and Exam Results table.

**Why we used it:**
Gives students self-service access to their own academic records and fee payments without exposing admin controls.

---

### 9. Global Monochromatic Stylesheet

**File name:** `frontend/src/index.css`

**Purpose:**
Defines the clean, monochromatic layout and component styles (`.app-shell`, `.topbar`, `.nav-strip`, `.panel`, `.grid-2`, `.form-stack`, `.field`, `.btn`, `.table-wrap`, `.kpi-row`, `.tag`, `.toast-stack`, `.auth-wrap`).

**Why we used it:**
Keeps styling lightweight, consistent, and zero-dependency without needing a heavy CSS framework.
