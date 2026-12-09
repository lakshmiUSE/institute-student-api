# Backend Codebase Documentation

This document explains every Python file in `backend/`, including its purpose, every function/class (inputs, outputs, execution flow, and how data persists in **Supabase PostgreSQL**), and why it is used in this project.

## How to Run the Backend

```powershell
cd d:\student-management-demo\backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- **API Base URL:** `http://127.0.0.1:8000/api/v1`
- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **Run Tests:** `pytest -v` (from `d:\student-management-demo`)

---

### 1. Database Connection & Session Management

**File name:** `backend/app/database.py`

**Purpose:**
Configures the SQLAlchemy database engine, session factory, and declarative model base for connecting FastAPI to **Supabase PostgreSQL** (via `DATABASE_URL` loaded from `backend/.env` using `python-dotenv`).
- **Module-level setup:**
  - Calls `load_dotenv()` to read environment variables from `backend/.env`.
  - Reads `DATABASE_URL` (normalizes `postgres://` to `postgresql://` if needed) and creates `engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)`.
  - Creates `SessionLocal` (`sessionmaker`) and `Base` (`declarative_base()`).
- **`get_db()`**:
  - **Takes:** No parameters (used as a FastAPI `Depends(get_db)` dependency).
  - **Returns:** Yields a SQLAlchemy `Session` (`db`) per HTTP request.
  - **Flow & Supabase Persistence:** Opens a database session from `SessionLocal()`, yields it to the route handler so queries/commits run against Supabase Postgres, and guarantees `db.close()` runs in the `finally` block even if an exception occurs.

**Why we used it:**
Centralizes the Supabase PostgreSQL connection pool and ensures every API request gets an isolated, safely closed database session. `pool_pre_ping=True` prevents stale-connection errors on cloud Postgres connections.

---

### 2. ORM Models (Supabase Table Definitions)

**File name:** `backend/app/models.py`

**Purpose:**
Defines all SQLAlchemy ORM models and relationships that map directly to tables in **Supabase PostgreSQL**. When `Base.metadata.create_all(bind=engine)` runs on startup, these classes create and map the 9 tables:
- **`_utcnow()`**: Helper returning `datetime.now(timezone.utc)` for `Student.created_at`.
- **`EnrollmentStatus(str, enum.Enum)`**: Enum (`active`, `completed`, `dropped`).
- **`AttendanceStatus(str, enum.Enum)`**: Enum (`present`, `absent`, `leave`).
- **`AdminUser(Base)`** → `admin_users` table: Stores `id`, `username`, `email`, `hashed_password`, `is_active`.
- **`Student(Base)`** → `students` table: Stores `id`, `student_code` (e.g. `STU-0001`), `first_name`, `last_name`, `email`, `phone`, `address`, `hashed_password`, `is_active`, `created_at`, plus relationships to `enrollments`, `attendances`, `fee_payments`, and `exam_marks`.
- **`Course(Base)`** → `courses` table: Stores `id`, `code`, `name`, `duration_weeks`, `fee_amount`, `is_active`, plus relationships to `batches`, `enrollments`, and `examinations`.
- **`Batch(Base)`** → `batches` table: Stores `id`, `course_id` (FK → `courses.id`), `name`, `trainer_name`, `schedule`, `start_date`, `max_capacity`, plus relationships to `course` and `enrollments`.
- **`Enrollment(Base)`** → `enrollments` table: Links `student_id`, `course_id`, `batch_id`, `enrollment_date`, `status` with a unique constraint `uq_student_batch` on `(student_id, batch_id)`.
- **`Attendance(Base)`** → `attendances` table: Stores `student_id`, `batch_id`, `date`, `status` with a unique constraint `uq_attendance_day` on `(student_id, batch_id, date)`.
- **`FeePayment(Base)`** → `fee_payments` table: Stores `id`, `enrollment_id`, `student_id`, `amount_paid`, `payment_date`, `payment_method`, and `transaction_number` (for `upi`, `card`, `bank_transfer`).
- **`Examination(Base)`** → `examinations` table: Stores `id`, `course_id`, `title`, `exam_date`, `max_marks`, `passing_marks`.
- **`ExamMark(Base)`** → `exam_marks` table: Stores `id`, `examination_id`, `student_id`, `marks_obtained` with a unique constraint `uq_exam_student` on `(examination_id, student_id)`.

**Why we used it:**
Provides strongly-typed Python classes for Supabase Postgres tables, foreign keys, cascade deletes, and uniqueness rules without writing raw SQL DDL.

---

### 3. Request & Response Validation Schemas

**File name:** `backend/app/schemas.py`

**Purpose:**
Defines Pydantic v2 models that validate incoming JSON payloads and serialize outgoing ORM objects from Supabase:
- **Auth:** `AdminRegister`, `AdminResponse`, `TokenResponse`.
- **Students:** `StudentCreate` (optional `password`), `StudentRegister` (required `password`), `StudentForgotPassword` (`student_id`, `email`, `new_password`), `StudentUpdate`, `StudentResponse` (includes `student_code`).
- **Courses & Batches:** `CourseCreate`, `CourseUpdate`, `CourseResponse`, `BatchCreate`, `BatchUpdate`, `BatchResponse`.
- **Enrollments:** `EnrollmentCreate`, `EnrollmentStatusUpdate`, `EnrollmentResponse`.
- **Attendance & Fees:** `AttendanceCreate`, `AttendanceResponse`, `FeePaymentCreate` (includes `transaction_number`), `FeePaymentResponse`.
- **Examinations:** `ExaminationCreate` (with `check_passing_marks` `@model_validator` ensuring `passing_marks <= max_marks`), `ExaminationResponse`, `ExamMarkCreate`, `ExamMarkResponse`.

**Why we used it:**
Ensures invalid inputs (bad emails, negative fees, `passing_marks > max_marks`, short passwords) are rejected with HTTP 422 before touching Supabase, and prevents sensitive fields like `hashed_password` from ever leaking in API responses.

---

### 4. Authentication & Role-Based JWT Security

**File name:** `backend/app/auth.py`

**Purpose:**
Handles password hashing (`bcrypt`), HMAC-SHA256 JWT token creation/verification, and Admin + Student authentication endpoints:
- **`hash_password(password: str) -> str`**: Hashes plaintext password with `bcrypt` salt.
- **`verify_password(plain: str, hashed: str) -> bool`**: Verifies plaintext password against stored `bcrypt` hash.
- **`_b64_encode(data: bytes) -> str` / `_b64_decode(data: str) -> bytes`**: URL-safe base64 helpers without padding for JWT segments.
- **`create_access_token(subject: str, extra_claims: dict | None = None, expires_minutes: int | None = None) -> str`**: Signs a JWT containing `sub`, `exp`, and role claims (`role: "admin"` or `role: "student"` + `student_id`).
- **`_decode_token_payload(token: str) -> dict`**: Validates JWT signature and expiration; raises HTTP 401 on failure.
- **`get_current_admin(token, db) -> AdminUser`**: FastAPI dependency that verifies `role == "admin"` and queries active `AdminUser` in Supabase.
- **`get_current_student(token, db) -> Student`**: FastAPI dependency that verifies `role == "student"` and queries active `Student` in Supabase.
- **`_find_student_by_identifier(db, identifier) -> Student | None`**: Looks up a student in Supabase by `student_code` (case-insensitive), `email`, or numeric `id`.
- **`register(payload: AdminRegister, db)`** (`POST /api/v1/auth/register`): Checks duplicate username/email, inserts `AdminUser` into Supabase, commits, and returns `AdminResponse`.
- **`login(form_data, db)`** (`POST /api/v1/auth/login`): Verifies admin credentials and returns `TokenResponse`.
- **`register_student_account(payload: StudentRegister, db)`** (`POST /api/v1/auth/student/register`): Checks duplicate email, creates `Student`, flushes to get `id`, assigns `student_code = f"STU-{student.id:04d}"`, commits to Supabase, and returns `StudentResponse`.
- **`login_student(form_data, remember_me, db)`** (`POST /api/v1/auth/student/login`): Finds student by `STU-...` code, email, or numeric ID; verifies password; issues 120-minute token (or 30-day token if `remember_me=True`).
- **`forgot_student_password(payload: StudentForgotPassword, db)`** (`POST /api/v1/auth/student/forgot-password`): Matches `student_id` + registered `email`, updates `hashed_password` in Supabase, and commits.

**Why we used it:**
Separates Admin and Student permissions cleanly using stateless JWT bearer tokens while persisting hashed credentials safely in Supabase.

---

### 5. Business Logic & Reporting Services

**File name:** `backend/app/services.py`

**Purpose:**
Contains reusable domain logic and Supabase persistence operations called by routers:
- **`get_or_404(db, model, item_id, label)`**: Queries `model` by `id` in Supabase or raises HTTP 404.
- **`create_batch(db, payload: BatchCreate) -> Batch`**: Verifies the parent `Course` exists and is active, then inserts and commits `Batch` to Supabase.
- **`enroll_student(db, payload: EnrollmentCreate) -> Enrollment`**: Verifies active `Student`, valid `Course`, `Batch` belongs to `Course`, no duplicate `(student_id, batch_id)` enrollment (409), and active count `< batch.max_capacity` (400), then commits `Enrollment` to Supabase.
- **`record_attendance(db, payload: AttendanceCreate) -> Attendance`**: Verifies student is enrolled in the batch and no attendance exists for that `(student_id, batch_id, date)` (409), then commits `Attendance` to Supabase.
- **`record_fee_payment(db, payload: FeePaymentCreate) -> FeePayment`**: Fetches `Enrollment`, checks `already_paid + amount_paid <= course.fee_amount` (prevents overpayment with 400), strips `transaction_number` (clears it if `payment_method == "cash"`), and commits `FeePayment` to Supabase.
- **`get_fee_summary(db, enrollment_id: int) -> dict`**: Computes `total_fee`, `total_paid`, `pending_fee`, and `payment_status` (`paid`, `partial`, or `pending`) from Supabase records.
- **`compute_grade(percentage: float) -> str`**: Maps percentage to letter grade (`A+`, `A`, `B`, `C`, `D`, `F`).
- **`format_exam_mark(mark: ExamMark, exam: Examination) -> ExamMarkResponse`**: Computes `percentage`, `grade`, and `result_status` (`pass`/`fail`).
- **`record_exam_mark(db, exam_id: int, payload: ExamMarkCreate) -> ExamMarkResponse`**: Validates exam, student, `marks_obtained <= max_marks`, student enrollment in the exam's course, and no duplicate mark (409), then commits `ExamMark` to Supabase.
- **`build_student_report(db, student_id: int) -> dict`**: Aggregates student profile, enrollments, attendance summary (`%`), fee summaries, and exam performance from Supabase into one JSON report.

**Why we used it:**
Keeps route handlers thin and prevents duplicating validation/calculation rules across Admin routers and the Student Portal router.

---

### 6. FastAPI Application Entry Point

**File name:** `backend/app/main.py`

**Purpose:**
Initializes the FastAPI application, configures CORS, creates Supabase tables on startup, and mounts all routers under `/api/v1`:
- **`lifespan(_app: FastAPI)`**: Runs `Base.metadata.create_all(bind=engine)` at startup so all ORM tables exist in Supabase PostgreSQL.
- **CORS Middleware**: Allows cross-origin requests from the React frontend.
- **Router Registration**: Mounts `auth.router`, `students.router`, `academics.router`, `activities.router`, and `student_portal.router` under `/api/v1`.
- **`root()`** (`GET /`): Redirects to `/docs` (Swagger UI).
- **`health_check()`** (`GET /health`): Returns `{"status": "ok"}`.

**Why we used it:**
Acts as the single entry point for `uvicorn app.main:app` and ties together auth, admin APIs, student portal APIs, and Swagger docs.

---

### 7. Admin Students Router

**File name:** `backend/app/routers/students.py`

**Purpose:**
Admin-only endpoints (`Depends(get_current_admin)`) under `/api/v1/students`:
- **`register_student(payload: StudentCreate, db)`** (`POST /students`): Checks email uniqueness, hashes optional `password`, flushes to get `id`, sets `student_code = f"STU-{student.id:04d}"`, and commits `Student` to Supabase.
- **`list_students(active_only: bool, db)`** (`GET /students`): Queries all (or only `is_active=True`) students from Supabase ordered by `id`.
- **`get_student(student_id: int, db)`** (`GET /students/{student_id}`): Returns a single student or 404.
- **`update_student(student_id: int, payload: StudentUpdate, db)`** (`PUT /students/{student_id}`): Validates email uniqueness if changed, hashes `password` if provided, updates fields, and commits to Supabase.
- **`delete_or_deactivate_student(student_id: int, hard_delete: bool, db)`** (`DELETE /students/{student_id}`): Soft-deactivates (`is_active = False`) by default, or permanently deletes from Supabase if `hard_delete=True`.
- **`get_student_report(student_id: int, db)`** (`GET /students/{student_id}/report`): Calls `build_student_report(db, student_id)`.

**Why we used it:**
Gives admins full CRUD, soft-deactivation, and combined reporting for students.

---

### 8. Admin Academics Router

**File name:** `backend/app/routers/academics.py`

**Purpose:**
Admin-only endpoints (`Depends(get_current_admin)`) for courses, batches, and enrollments:
- **`create_course(payload: CourseCreate, db)`** (`POST /courses`): Checks unique `code`, inserts `Course`, and commits to Supabase.
- **`list_courses(db)`** (`GET /courses`): Returns all courses ordered by `id`.
- **`update_course(course_id: int, payload: CourseUpdate, db)`** (`PUT /courses/{course_id}`): Updates provided course fields and commits to Supabase.
- **`add_batch(payload: BatchCreate, db)`** (`POST /batches`): Delegates to `services.create_batch(db, payload)`.
- **`list_batches(course_id: int | None, db)`** (`GET /batches`): Lists batches (optionally filtered by `course_id`).
- **`update_batch(batch_id: int, payload: BatchUpdate, db)`** (`PUT /batches/{batch_id}`): Updates batch fields and commits to Supabase.
- **`create_enrollment(payload: EnrollmentCreate, db)`** (`POST /enrollments`): Delegates to `services.enroll_student(db, payload)`.
- **`list_enrollments(student_id: int | None, db)`** (`GET /enrollments`): Lists enrollments (optionally filtered by `student_id`).
- **`update_enrollment_status(enrollment_id: int, payload: EnrollmentStatusUpdate, db)`** (`PATCH /enrollments/{enrollment_id}`): Updates enrollment `status` (`active`, `completed`, `dropped`) in Supabase.

**Why we used it:**
Separates academic structure management (courses, batches, enrollments) from student profiles and daily activities.

---

### 9. Admin Activities Router

**File name:** `backend/app/routers/activities.py`

**Purpose:**
Admin-only endpoints (`Depends(get_current_admin)`) for attendance, fee payments, and examinations:
- **`mark_attendance(payload: AttendanceCreate, db)`** (`POST /attendance`): Delegates to `services.record_attendance(db, payload)`.
- **`list_attendance(student_id: int | None, batch_id: int | None, db)`** (`GET /attendance`): Queries attendance records ordered by `date.desc()`.
- **`pay_fee(payload: FeePaymentCreate, db)`** (`POST /fees/payments`): Delegates to `services.record_fee_payment(db, payload)` (persists `transaction_number` in Supabase).
- **`list_fee_payments(enrollment_id: int | None, db)`** (`GET /fees/payments`): Lists fee payment records ordered by `id.desc()`.
- **`fee_summary(enrollment_id: int, db)`** (`GET /fees/enrollments/{enrollment_id}`): Calls `services.get_fee_summary(db, enrollment_id)`.
- **`create_exam(payload: ExaminationCreate, db)`** (`POST /examinations`): Verifies `Course` exists and commits `Examination` to Supabase.
- **`add_exam_mark(exam_id: int, payload: ExamMarkCreate, db)`** (`POST /examinations/{exam_id}/marks`): Delegates to `services.record_exam_mark(db, exam_id, payload)`.
- **`list_exam_results(exam_id: int, db)`** (`GET /examinations/{exam_id}/results`): Queries `ExamMark` rows and formats each with `format_exam_mark`.

**Why we used it:**
Groups day-to-day operational workflows (attendance, fee collection, exams/grading) into one clean router.

---

### 10. Student Portal Router

**File name:** `backend/app/routers/student_portal.py`

**Purpose:**
Student-only endpoints (`Depends(get_current_student)`) mounted at `/api/v1/student`, scoped strictly to the logged-in `current_student`:
- **`get_my_profile(current_student)`** (`GET /student/me`): Returns the authenticated student's profile.
- **`get_my_enrollments(current_student, db)`** (`GET /student/enrollments`): Queries the student's enrollments from Supabase joined with course and batch details.
- **`get_my_attendance(current_student, db)`** (`GET /student/attendance`): Returns only `current_student`'s attendance records.
- **`get_my_fees(current_student, db)`** (`GET /student/fees`): Returns fee summaries per enrollment plus `current_student`'s `FeePayment` history (including `transaction_number`).
- **`pay_my_fee(payload: FeePaymentCreate, current_student, db)`** (`POST /student/fees/payments`): Verifies `enrollment.student_id == current_student.id` (returns 403 otherwise), then calls `record_fee_payment(db, payload)` to persist the payment in Supabase.
- **`get_my_exam_results(current_student, db)`** (`GET /student/exams/results`): Returns `current_student`'s formatted exam marks and grades.
- **`get_my_report(current_student, db)`** (`GET /student/report`): Calls `build_student_report(db, current_student.id)`.

**Why we used it:**
Allows students to view their own academic data and pay their own fees without exposing admin endpoints or other students' records.

---

### 11. Backend Test Suite

**File name:** `backend/tests/conftest.py` & `backend/tests/test_api.py`

**Purpose:**
- **`conftest.py`**: Provides `client` (an isolated in-memory SQLite `TestClient` overriding `get_db` so tests never touch production Supabase data) and `auth_headers` (registers and logs in a test admin).
- **`test_api.py`**: Runs end-to-end integration tests: `test_health_and_auth_required`, `test_student_crud_and_deactivation`, `test_end_to_end_institute_workflow` (attendance, UPI payment + `transaction_number`, overpayment rejection, exam grading, student report), and `test_student_auth_and_portal_apis` (`STU-` login, `remember_me`, 401 on admin routes, student fee payment, 403 cross-student protection, and `forgot-password`).

**Why we used it:**
Verifies all API contracts and authorization boundaries in seconds without mutating the live Supabase database.
