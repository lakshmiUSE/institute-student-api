import datetime as dt
from pydantic import BaseModel, ConfigDict, Field

from app.model.models import EnrollmentRequestStatus, PaymentStatus, UserRole

EMAIL_REGEX = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
PHONE_REGEX = r"^[0-9+\-\s]{7,20}$"


# --- Auth ---
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    role: UserRole
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


# --- Categories ---
class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: str | None = None


class CategoryUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=100)
    description: str | None = None
    is_active: bool | None = None


class CategoryResponse(BaseModel):
    id: int
    name: str
    description: str | None
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


# --- Courses ---
class CourseCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=30)
    name: str = Field(..., min_length=2, max_length=160)
    category_id: int = Field(..., gt=0)
    description: str | None = None
    thumbnail_url: str | None = None


class CourseUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=160)
    category_id: int | None = Field(None, gt=0)
    description: str | None = None
    thumbnail_url: str | None = None
    is_active: bool | None = None


class CourseResponse(BaseModel):
    id: int
    code: str
    name: str
    category_id: int
    category_name: str | None = None
    description: str | None
    thumbnail_url: str | None
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


# --- Certification Programs ---
class ProgramCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=30)
    name: str = Field(..., min_length=2, max_length=160)
    description: str | None = None


class ProgramUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=160)
    description: str | None = None
    is_active: bool | None = None


class ProgramCourseAssign(BaseModel):
    course_id: int = Field(..., gt=0)
    sort_order: int = Field(1, ge=1)


# --- Lessons & Progress ---
class LessonCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: str | None = None
    video_url: str = Field(..., min_length=5, max_length=500)
    duration_minutes: int | None = Field(None, ge=1)
    sort_order: int = Field(1, ge=1)


class LessonUpdate(BaseModel):
    title: str | None = Field(None, min_length=2, max_length=200)
    description: str | None = None
    video_url: str | None = Field(None, min_length=5, max_length=500)
    duration_minutes: int | None = Field(None, ge=1)
    sort_order: int | None = Field(None, ge=1)
    is_active: bool | None = None


class LessonResponse(BaseModel):
    id: int
    course_id: int
    title: str
    description: str | None
    video_url: str
    duration_minutes: int
    sort_order: int
    is_active: bool
    model_config = ConfigDict(from_attributes=True)


class LessonProgressUpdate(BaseModel):
    is_completed: bool = True


# --- Public Enrollment Requests ---
class PublicEnrollmentCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80)
    last_name: str = Field(..., min_length=1, max_length=80)
    email: str = Field(..., pattern=EMAIL_REGEX)
    phone: str = Field(..., pattern=PHONE_REGEX)
    category_id: int | None = Field(None, gt=0)
    program_id: int | None = Field(None, gt=0)
    course_id: int | None = Field(None, gt=0)
    comments: str | None = None


class EnrollmentStatusUpdate(BaseModel):
    status: EnrollmentRequestStatus
    follow_up_notes: str | None = None


class CreateAccountRequest(BaseModel):
    initial_password: str = Field(..., min_length=6, max_length=128)
    program_id: int | None = Field(None, gt=0)


# --- Students ---
class StudentUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=80)
    last_name: str | None = Field(None, min_length=1, max_length=80)
    phone: str | None = Field(None, pattern=PHONE_REGEX)
    address: str | None = None
    is_active: bool | None = None


class StudentProfileUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=80)
    last_name: str | None = Field(None, min_length=1, max_length=80)
    phone: str | None = Field(None, pattern=PHONE_REGEX)
    address: str | None = None


class StudentProgramAssign(BaseModel):
    program_id: int = Field(..., gt=0)


# --- Mentors & Groups ---
class MentorCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80)
    last_name: str = Field(..., min_length=1, max_length=80)
    email: str = Field(..., pattern=EMAIL_REGEX)
    phone: str = Field(..., pattern=PHONE_REGEX)
    specialization: str = Field(..., min_length=2, max_length=150)


class MentorUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=80)
    last_name: str | None = Field(None, min_length=1, max_length=80)
    phone: str | None = Field(None, pattern=PHONE_REGEX)
    specialization: str | None = Field(None, min_length=2, max_length=150)
    is_active: bool | None = None


class GroupCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str | None = None
    mentor_id: int | None = Field(None, gt=0)
    student_ids: list[int] = Field(default_factory=list)


class GroupUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=120)
    description: str | None = None
    mentor_id: int | None = Field(None, gt=0)
    is_active: bool | None = None


class GroupMembersAdd(BaseModel):
    student_ids: list[int] = Field(..., min_length=1)


class GroupMentorAssign(BaseModel):
    mentor_id: int | None = Field(None, gt=0)


# --- Payments ---
class PaymentCreate(BaseModel):
    enrollment_request_id: int = Field(..., gt=0)
    amount: float = Field(..., gt=0)
    payment_method: str = Field(..., min_length=2, max_length=30)
    transaction_reference: str | None = Field(None, max_length=120)


class PaymentStatusUpdate(BaseModel):
    payment_status: PaymentStatus
