from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth.auth_service import get_current_admin
from app.database import get_db
from app.model.models import EnrollmentRequestStatus, User
from app.schemas import (
    CategoryCreate,
    CategoryResponse,
    CategoryUpdate,
    CourseCreate,
    CourseUpdate,
    CreateAccountRequest,
    EnrollmentStatusUpdate,
    GroupCreate,
    GroupMembersAdd,
    GroupMentorAssign,
    GroupUpdate,
    LessonCreate,
    LessonResponse,
    LessonUpdate,
    MentorCreate,
    MentorUpdate,
    PaymentCreate,
    PaymentStatusUpdate,
    ProgramCourseAssign,
    ProgramCreate,
    ProgramUpdate,
    StudentProgramAssign,
    StudentUpdate,
)
from app.services import admin_service, enrollment_service

router = APIRouter(
    prefix="/admin",
    tags=["Admin Portal"],
    dependencies=[Depends(get_current_admin)],
)


# --- Dashboard ---
@router.get("/dashboard")
def admin_dashboard(db: Session = Depends(get_db)):
    return admin_service.get_admin_dashboard(db)


# --- Enrollments ---
@router.get("/enrollments")
def list_enrollments(
    status_filter: EnrollmentRequestStatus | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    return enrollment_service.list_enrollment_requests(db, status_filter=status_filter, search=search)


@router.get("/enrollments/{request_id}")
def get_enrollment(request_id: int, db: Session = Depends(get_db)):
    return enrollment_service.get_enrollment_request_detail(db, request_id)


@router.patch("/enrollments/{request_id}/status")
def patch_enrollment_status(
    request_id: int,
    payload: EnrollmentStatusUpdate,
    db: Session = Depends(get_db),
):
    return enrollment_service.update_enrollment_status(db, request_id, payload)


@router.post("/enrollments/{request_id}/create-account", status_code=status.HTTP_201_CREATED)
def create_account(
    request_id: int,
    payload: CreateAccountRequest,
    db: Session = Depends(get_db),
):
    return enrollment_service.create_student_account_from_enrollment(db, request_id, payload)


# --- Students ---
@router.get("/students")
def list_students(db: Session = Depends(get_db)):
    return admin_service.list_students(db)


@router.get("/students/{student_id}")
def get_student(student_id: int, db: Session = Depends(get_db)):
    return admin_service.get_student_detail(db, student_id)


@router.patch("/students/{student_id}")
def patch_student(student_id: int, payload: StudentUpdate, db: Session = Depends(get_db)):
    return admin_service.update_student(db, student_id, payload)


@router.post("/students/{student_id}/enrollments", status_code=status.HTTP_201_CREATED)
def assign_student_program(
    student_id: int,
    payload: StudentProgramAssign,
    db: Session = Depends(get_db),
):
    return admin_service.assign_program_to_student(db, student_id, payload.program_id)


# --- Categories ---
@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    return admin_service.list_categories(db)


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db)):
    return admin_service.create_category(db, payload)


@router.patch("/categories/{cat_id}", response_model=CategoryResponse)
def patch_category(cat_id: int, payload: CategoryUpdate, db: Session = Depends(get_db)):
    return admin_service.update_category(db, cat_id, payload)


@router.delete("/categories/{cat_id}")
def delete_category(cat_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_category(db, cat_id)


# --- Courses ---
@router.get("/courses")
def list_courses(category_id: int | None = None, db: Session = Depends(get_db)):
    return admin_service.list_courses(db, category_id=category_id)


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, db: Session = Depends(get_db)):
    return admin_service.create_course(db, payload)


@router.get("/courses/{course_id}")
def get_course(course_id: int, db: Session = Depends(get_db)):
    return admin_service.get_course(db, course_id)


@router.patch("/courses/{course_id}")
def patch_course(course_id: int, payload: CourseUpdate, db: Session = Depends(get_db)):
    return admin_service.update_course(db, course_id, payload)


@router.delete("/courses/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_course(db, course_id)


# --- Certification Programs ---
@router.get("/programs")
def list_programs(db: Session = Depends(get_db)):
    return admin_service.list_programs(db)


@router.post("/programs", status_code=status.HTTP_201_CREATED)
def create_program(payload: ProgramCreate, db: Session = Depends(get_db)):
    return admin_service.create_program(db, payload)


@router.get("/programs/{program_id}")
def get_program(program_id: int, db: Session = Depends(get_db)):
    return admin_service.get_program(db, program_id)


@router.patch("/programs/{program_id}")
def patch_program(program_id: int, payload: ProgramUpdate, db: Session = Depends(get_db)):
    return admin_service.update_program(db, program_id, payload)


@router.delete("/programs/{program_id}")
def delete_program(program_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_program(db, program_id)


@router.post("/programs/{program_id}/courses", status_code=status.HTTP_201_CREATED)
def add_program_course(
    program_id: int,
    payload: ProgramCourseAssign,
    db: Session = Depends(get_db),
):
    return admin_service.add_course_to_program(db, program_id, payload)


@router.delete("/programs/{program_id}/courses/{course_id}")
def remove_program_course(program_id: int, course_id: int, db: Session = Depends(get_db)):
    return admin_service.remove_course_from_program(db, program_id, course_id)


# --- Lessons ---
@router.get("/courses/{course_id}/lessons", response_model=list[LessonResponse])
def list_lessons(course_id: int, db: Session = Depends(get_db)):
    return admin_service.list_course_lessons(db, course_id)


@router.post("/courses/{course_id}/lessons", response_model=LessonResponse, status_code=status.HTTP_201_CREATED)
def create_lesson(course_id: int, payload: LessonCreate, db: Session = Depends(get_db)):
    return admin_service.create_course_lesson(db, course_id, payload)


@router.patch("/lessons/{lesson_id}", response_model=LessonResponse)
def patch_lesson(lesson_id: int, payload: LessonUpdate, db: Session = Depends(get_db)):
    return admin_service.update_lesson(db, lesson_id, payload)


@router.delete("/lessons/{lesson_id}")
def delete_lesson(lesson_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_lesson(db, lesson_id)


# --- Groups ---
@router.get("/groups")
def list_groups(db: Session = Depends(get_db)):
    return admin_service.list_groups(db)


@router.post("/groups", status_code=status.HTTP_201_CREATED)
def create_group(payload: GroupCreate, db: Session = Depends(get_db)):
    return admin_service.create_group(db, payload)


@router.get("/groups/{group_id}")
def get_group(group_id: int, db: Session = Depends(get_db)):
    return admin_service.get_group(db, group_id)


@router.patch("/groups/{group_id}")
def patch_group(group_id: int, payload: GroupUpdate, db: Session = Depends(get_db)):
    return admin_service.update_group(db, group_id, payload)


@router.delete("/groups/{group_id}")
def delete_group(group_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_group(db, group_id)


@router.post("/groups/{group_id}/members", status_code=status.HTTP_201_CREATED)
def add_members(group_id: int, payload: GroupMembersAdd, db: Session = Depends(get_db)):
    return admin_service.add_group_members(db, group_id, payload)


@router.delete("/groups/{group_id}/members/{student_id}")
def remove_member(group_id: int, student_id: int, db: Session = Depends(get_db)):
    return admin_service.remove_group_member(db, group_id, student_id)


@router.put("/groups/{group_id}/mentor")
def set_group_mentor(group_id: int, payload: GroupMentorAssign, db: Session = Depends(get_db)):
    return admin_service.assign_group_mentor(db, group_id, payload)


# --- Mentors ---
@router.get("/mentors")
def list_mentors(db: Session = Depends(get_db)):
    return admin_service.list_mentors(db)


@router.post("/mentors", status_code=status.HTTP_201_CREATED)
def create_mentor(payload: MentorCreate, db: Session = Depends(get_db)):
    return admin_service.create_mentor(db, payload)


@router.get("/mentors/{mentor_id}")
def get_mentor(mentor_id: int, db: Session = Depends(get_db)):
    return admin_service.get_mentor(db, mentor_id)


@router.patch("/mentors/{mentor_id}")
def patch_mentor(mentor_id: int, payload: MentorUpdate, db: Session = Depends(get_db)):
    return admin_service.update_mentor(db, mentor_id, payload)


@router.delete("/mentors/{mentor_id}")
def delete_mentor(mentor_id: int, db: Session = Depends(get_db)):
    return admin_service.delete_mentor(db, mentor_id)


# --- Payments ---
@router.get("/payments")
def list_payments(db: Session = Depends(get_db)):
    return enrollment_service.list_payments(db)


@router.post("/payments", status_code=status.HTTP_201_CREATED)
def create_payment(payload: PaymentCreate, db: Session = Depends(get_db)):
    return enrollment_service.record_payment(db, payload)


@router.get("/payments/{payment_id}")
def get_payment(payment_id: int, db: Session = Depends(get_db)):
    return enrollment_service.get_payment_detail(db, payment_id)


@router.patch("/payments/{payment_id}/status")
def patch_payment_status(
    payment_id: int,
    payload: PaymentStatusUpdate,
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return enrollment_service.update_payment_status(db, payment_id, payload, admin_user)
