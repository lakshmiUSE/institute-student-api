# Frontend Codebase Documentation

This document explains every source file in `frontend/src/`, organized into shared components, `admin/` modules, and `student/` modules, using a flat, zero-gradient **VDAC for Tech Hunters** design.

## How to Run the Frontend

```powershell
cd d:\student-management-demo\frontend
npm install
npm run dev
```
- **Frontend URL:** `http://127.0.0.1:5173`
- **Production Build:** `npm run build` (outputs to `frontend/dist/`)

*(Make sure the backend is running on `http://127.0.0.1:8000` before signing in.)*

---

### 1. Entry Point & Shared Core

**File name:** `frontend/src/main.jsx`

**Purpose:**
Mounts the root `App` component into `#root` inside `React.StrictMode` and imports `index.css`.

**Why we used it:**
Standard Vite + React entry point.

---

**File name:** `frontend/src/api.js`

**Purpose:**
Centralizes all HTTP calls to the FastAPI backend (`VITE_API_URL` or `http://127.0.0.1:8000/api/v1`) and manages JWT + role storage (`localStorage` when **Remember Me** is checked, `sessionStorage` when unchecked).
- **Storage helpers:** `getToken`, `setToken`, `getRole`, `setRole`.
- **`request(path, options)`:** Attaches `Authorization: Bearer <token>`, parses JSON, and throws readable backend errors.
- **Endpoints:** Auth (`registerAdmin`, `loginAdmin`, `registerStudentAccount`, `loginStudent`, `forgotStudentPassword`), Admin (`listStudents`, `createStudent`, `updateStudent`, `deactivateStudent`, `getStudentReport`, `listCourses`, `createCourse`, `listBatches`, `createBatch`, `listEnrollments`, `createEnrollment`, `listAttendance`, `markAttendance`, `listFeePayments`, `recordFeePayment`, `getFeeSummary`, `createExam`, `addExamMark`, `listExamResults`), and Student Portal (`getStudentDashboard`, `getStudentMe`, `updateStudentMe`, `getStudentCourses`, `getStudentAttendance`, `getStudentFees`, `payStudentFee`, `getStudentExaminations`, `getStudentExamResults`, `getStudentNotifications`, `getStudentReportSelf`).

**Why we used it:**
Keeps all API URLs, headers, and error handling in one place.

---

**File name:** `frontend/src/App.jsx`

**Purpose:**
Root component managing authentication state, role-based routing (`admin` vs `student`), parallel data fetching (`refreshAll`), and toast notifications.
- Renders `<AuthGate />` when logged out.
- Renders `<StudentLayout />` + active `student/` tab when `role === "student"`.
- Renders `<AdminLayout />` + active `admin/` tab when `role === "admin"`.

**Why we used it:**
Keeps global state and role switching simple and easy to follow.

---

**File name:** `frontend/src/index.css`

**Purpose:**
Provides flat, zero-gradient styling for the **VDAC for Tech Hunters** theme (`#0f2a57` navy sidebar, `#1668e3` blue, `#16a34a` green, `#f59e0b` amber, `#7c3aed` purple KPI cards, `#f4f7fb` background, `#ffffff` panels).

**Why we used it:**
Clean, fast, zero-dependency CSS matching the institute design without gradients.

---

### 2. Shared UI Components (`frontend/src/components/`)

**File name:** `frontend/src/components/VdacLogo.jsx`

**Purpose:**
Renders the **VDAC for Tech Hunters** institute logo (geometric graduation cap SVG + text) with a `light` prop for dark-navy sidebars.

**Why we used it:**
Reuses consistent institute branding across the login screen and both sidebars.

---

**File name:** `frontend/src/components/AuthGate.jsx`

**Purpose:**
Renders the Student Login and Admin Login screen with **Student / Admin** role toggle, **Student ID** login (`STU-...`, ID, or email), **Show/Hide** password toggle, **Remember Me** checkbox, **Forgot Password?** reset flow, and **Register Here** account creation.

**Why we used it:**
Gives students and admins a single, clear entry point matching the mockup.

---

### 3. Admin Modules (`frontend/src/admin/`)

**File name:** `frontend/src/admin/AdminLayout.jsx`

**Purpose:**
Renders the dark-navy VDAC sidebar (`Dashboard`, `Students & Reports`, `Courses & Batches`, `Attendance, Fees & Exams`, `Logout`), top header, and institute footer.

**Why we used it:**
Keeps admin navigation and chrome separate from student views.

---

**File name:** `frontend/src/admin/AdminDashboard.jsx`

**Purpose:**
Displays 4 solid KPI cards (`Total Students`, `Total Courses`, `Total Batches`, `Total Revenue`), recent enrollments, and quick action buttons.

**Why we used it:**
Gives admins an immediate overview of institute metrics.

---

**File name:** `frontend/src/admin/StudentsPanel.jsx`

**Purpose:**
Admin form to register students (with optional login password), view the student directory (`STU-...` IDs), activate/deactivate students, and inspect combined student reports.

**Why we used it:**
Handles all student management and reporting in one panel.

---

**File name:** `frontend/src/admin/AcademicsPanel.jsx`

**Purpose:**
Admin forms and tables for creating courses, creating batches, and enrolling students.

**Why we used it:**
Keeps course, batch, and enrollment setup together.

---

**File name:** `frontend/src/admin/ActivitiesPanel.jsx`

**Purpose:**
Admin forms and tables for marking attendance, recording fee payments (with conditional **Transaction Number** for UPI/Card/Bank Transfer + Fee Payments table), and creating/grading examinations.

**Why we used it:**
Combines daily academic and fee operations in one tab.

---

### 4. Student Portal Modules (`frontend/src/student/`)

**File name:** `frontend/src/student/StudentLayout.jsx`

**Purpose:**
Renders the student sidebar (`Dashboard`, `My Profile`, `My Courses`, `Attendance`, `Fees`, `Examinations`, `Results`, `Notifications`, `Logout`), student name/ID badge, topbar, and footer.

**Why we used it:**
Matches the Student Dashboard navigation in the design cleanly.

---

**File name:** `frontend/src/student/StudentDashboard.jsx`

**Purpose:**
Displays 4 solid KPI cards (`My Courses`, `Attendance`, `Fee Due`, `Latest Result`), `My Courses` summary (`View All →`), and `Recent Activities` (`View All →`) from `GET /api/v1/student/dashboard`.

**Why we used it:**
Gives students an at-a-glance academic and fee summary.

---

**File name:** `frontend/src/student/StudentProfile.jsx`

**Purpose:**
Displays student ID/email/status (`GET /api/v1/student/me`) and an editable form (`PUT /api/v1/student/me`) for updating name, phone, and address.

**Why we used it:**
Lets students keep their contact details up to date.

---

**File name:** `frontend/src/student/StudentCourses.jsx`

**Purpose:**
Displays the student's enrolled courses, batches, trainers, schedules, and statuses from `GET /api/v1/student/courses`.

**Why we used it:**
Provides a dedicated view of enrolled classes.

---

**File name:** `frontend/src/student/StudentAttendance.jsx`

**Purpose:**
Displays the student's attendance log (`Date`, `Batch ID`, `Status`) from `GET /api/v1/student/attendance`.

**Why we used it:**
Lets students track their daily attendance records.

---

**File name:** `frontend/src/student/StudentFees.jsx`

**Purpose:**
Displays fee summaries per course, payment history (with `Transaction Number`), and a **Pay Fee** form (`POST /api/v1/student/fees/payments`) with conditional `Transaction Number` input for UPI, Card, and Bank Transfer.

**Why we used it:**
Enables self-service fee payments and receipt tracking.

---

**File name:** `frontend/src/student/StudentExaminations.jsx`

**Purpose:**
Lists examinations for the student's enrolled courses (`GET /api/v1/student/examinations`) showing date, max/passing marks, and `ATTEMPTED` / `UPCOMING` status.

**Why we used it:**
Lets students see all scheduled and completed exams.

---

**File name:** `frontend/src/student/StudentResults.jsx`

**Purpose:**
Displays graded exam results (`Marks Obtained`, `Percentage`, `Grade`, `Result`) from `GET /api/v1/student/exams/results`.

**Why we used it:**
Gives students a clear view of their exam performance.

---

**File name:** `frontend/src/student/StudentNotifications.jsx`

**Purpose:**
Displays chronological notifications and activity updates (`attendance`, `fee`, `exam`) from `GET /api/v1/student/notifications`.

**Why we used it:**
Surfaces recent attendance, payment, and result updates in one feed.
