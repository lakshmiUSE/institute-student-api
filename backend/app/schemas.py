import datetime as dt
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models import AttendanceStatus, EnrollmentStatus

EMAIL_REGEX = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


# --- Auth ---
class AdminRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50, examples=["admin"])
    email: str = Field(..., pattern=EMAIL_REGEX, examples=["admin@institute.edu"])
    password: str = Field(..., min_length=6, max_length=128, examples=["StrongPass123"])


class AdminResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- Students ---
class StudentCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80, examples=["Aarav"])
    last_name: str = Field(..., min_length=1, max_length=80, examples=["Sharma"])
    email: str = Field(..., pattern=EMAIL_REGEX, examples=["aarav@example.com"])
    phone: str = Field(..., min_length=7, max_length=20, examples=["9876543210"])
    address: str | None = Field(None, examples=["Bengaluru"])
    password: str | None = Field(None, min_length=6, max_length=128, examples=["StudentPass123"])


class StudentRegister(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80, examples=["Aarav"])
    last_name: str = Field(..., min_length=1, max_length=80, examples=["Sharma"])
    email: str = Field(..., pattern=EMAIL_REGEX, examples=["aarav@example.com"])
    phone: str = Field(..., min_length=7, max_length=20, examples=["9876543210"])
    address: str | None = Field(None, examples=["Bengaluru"])
    password: str = Field(..., min_length=6, max_length=128, examples=["StudentPass123"])


class StudentForgotPassword(BaseModel):
    student_id: str = Field(..., min_length=1, max_length=120, examples=["STU-0001"])
    email: str = Field(..., pattern=EMAIL_REGEX, examples=["aarav@example.com"])
    new_password: str = Field(..., min_length=6, max_length=128, examples=["NewPass123"])


class StudentUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=80)
    last_name: str | None = Field(None, min_length=1, max_length=80)
    email: str | None = Field(None, pattern=EMAIL_REGEX)
    phone: str | None = Field(None, min_length=7, max_length=20)
    address: str | None = None
    is_active: bool | None = None
    password: str | None = Field(None, min_length=6, max_length=128)


class StudentProfileUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=80)
    last_name: str | None = Field(None, min_length=1, max_length=80)
    phone: str | None = Field(None, min_length=7, max_length=20)
    address: str | None = None


class StudentResponse(BaseModel):
    id: int
    student_code: str | None = None
    first_name: str
    last_name: str
    email: str
    phone: str
    address: str | None
    is_active: bool
    created_at: dt.datetime
    model_config = ConfigDict(from_attributes=True)


# --- Courses ---
class CourseCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=20, examples=["PY101"])
    name: str = Field(..., min_length=2, max_length=150, examples=["Python & FastAPI"])
    duration_weeks: int = Field(..., gt=0, examples=[12])
    fee_amount: float = Field(..., ge=0, examples=[15000.0])


class CourseUpdate(BaseModel):
    name: str | None = None
    duration_weeks: int | None = Field(None, gt=0)
    fee_amount: float | None = Field(None, ge=0)
    is_active: bool | None = None


class CourseResponse(BaseModel):
    id: int
    code: str
    name: str
    duration_weeks: int
    fee_amount: float
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


# --- Batches ---
class BatchCreate(BaseModel):
    course_id: int = Field(..., gt=0, examples=[1])
    name: str = Field(..., min_length=2, max_length=100, examples=["Morning Batch A"])
    trainer_name: str = Field(..., min_length=2, max_length=120, examples=["Priya Nair"])
    schedule: str = Field(..., min_length=3, max_length=150, examples=["Mon-Fri 09:00-11:00"])
    start_date: dt.date = Field(..., examples=["2026-01-15"])
    max_capacity: int = Field(30, gt=0, examples=[30])


class BatchUpdate(BaseModel):
    name: str | None = None
    trainer_name: str | None = None
    schedule: str | None = None
    max_capacity: int | None = Field(None, gt=0)


class BatchResponse(BaseModel):
    id: int
    course_id: int
    name: str
    trainer_name: str
    schedule: str
    start_date: dt.date
    max_capacity: int
    model_config = ConfigDict(from_attributes=True)


# --- Enrollments ---
class EnrollmentCreate(BaseModel):
    student_id: int = Field(..., gt=0, examples=[1])
    course_id: int = Field(..., gt=0, examples=[1])
    batch_id: int = Field(..., gt=0, examples=[1])


class EnrollmentStatusUpdate(BaseModel):
    status: EnrollmentStatus


class EnrollmentResponse(BaseModel):
    id: int
    student_id: int
    course_id: int
    batch_id: int
    enrollment_date: dt.date
    status: EnrollmentStatus
    model_config = ConfigDict(from_attributes=True)


# --- Attendance ---
class AttendanceCreate(BaseModel):
    student_id: int = Field(..., gt=0, examples=[1])
    batch_id: int = Field(..., gt=0, examples=[1])
    date: dt.date = Field(..., examples=["2026-01-20"])
    status: AttendanceStatus = Field(..., examples=["present"])


class AttendanceResponse(BaseModel):
    id: int
    student_id: int
    batch_id: int
    date: dt.date
    status: AttendanceStatus
    model_config = ConfigDict(from_attributes=True)


# --- Fees ---
class FeePaymentCreate(BaseModel):
    enrollment_id: int = Field(..., gt=0, examples=[1])
    amount_paid: float = Field(..., gt=0, examples=[5000.0])
    payment_method: str = Field("cash", examples=["upi"])
    transaction_number: str | None = Field(None, max_length=100, examples=["TXN123456789"])


class FeePaymentResponse(BaseModel):
    id: int
    enrollment_id: int
    student_id: int
    amount_paid: float
    payment_date: dt.date
    payment_method: str
    transaction_number: str | None = None

    model_config = ConfigDict(from_attributes=True)


# --- Examinations ---
class ExaminationCreate(BaseModel):
    course_id: int = Field(..., gt=0, examples=[1])
    title: str = Field(..., min_length=2, max_length=150, examples=["Mid-Term Exam"])
    exam_date: dt.date = Field(..., examples=["2026-02-20"])
    max_marks: float = Field(..., gt=0, examples=[100.0])
    passing_marks: float = Field(..., ge=0, examples=[40.0])

    @model_validator(mode="after")
    def check_passing_marks(self):
        if self.passing_marks > self.max_marks:
            raise ValueError("passing_marks cannot exceed max_marks.")
        return self


class ExaminationResponse(BaseModel):
    id: int
    course_id: int
    title: str
    exam_date: dt.date
    max_marks: float
    passing_marks: float
    model_config = ConfigDict(from_attributes=True)


class ExamMarkCreate(BaseModel):
    student_id: int = Field(..., gt=0, examples=[1])
    marks_obtained: float = Field(..., ge=0, examples=[85.0])


class ExamMarkResponse(BaseModel):
    id: int
    examination_id: int
    student_id: int
    marks_obtained: float
    percentage: float
    grade: str
    result_status: str

