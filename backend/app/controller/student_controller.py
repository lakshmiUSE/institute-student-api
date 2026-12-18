from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.auth_service import get_current_student
from app.database import get_db
from app.model.models import Student
from app.schemas import LessonProgressUpdate, StudentProfileUpdate
from app.services.learning_service import (
    calculate_course_progress,
    get_student_course_detail,
    get_student_course_lessons,
    get_student_courses,
    get_student_dashboard,
    get_student_programs,
    update_student_lesson_progress,
    update_student_profile,
)

router = APIRouter(prefix="/student", tags=["Student Portal"])


@router.get("/dashboard")
def student_dashboard(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return get_student_dashboard(db, current_student)


@router.get("/profile")
def get_profile(current_student: Student = Depends(get_current_student)):
    return {
        "id": current_student.id,
        "student_code": current_student.student_code,
        "first_name": current_student.first_name,
        "last_name": current_student.last_name,
        "email": current_student.email,
        "phone": current_student.phone,
        "address": current_student.address,
        "is_active": current_student.is_active,
        "created_at": current_student.created_at,
    }


@router.patch("/profile")
def patch_profile(
    payload: StudentProfileUpdate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    st = update_student_profile(db, current_student, payload)
    return {
        "id": st.id,
        "student_code": st.student_code,
        "first_name": st.first_name,
        "last_name": st.last_name,
        "email": st.email,
        "phone": st.phone,
        "address": st.address,
        "is_active": st.is_active,
    }


@router.get("/programs")
def student_programs(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return get_student_programs(db, current_student.id)


@router.get("/courses")
def student_courses(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return get_student_courses(db, current_student.id)


@router.get("/courses/{course_id}")
def student_course_detail(
    course_id: int,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return get_student_course_detail(db, current_student.id, course_id)


@router.get("/courses/{course_id}/lessons")
def student_course_lessons(
    course_id: int,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return get_student_course_lessons(db, current_student.id, course_id)


@router.get("/courses/{course_id}/progress")
def student_course_progress(
    course_id: int,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    get_student_course_detail(db, current_student.id, course_id)
    return calculate_course_progress(db, current_student.id, course_id)


@router.put("/lessons/{lesson_id}/progress")
def student_mark_lesson(
    lesson_id: int,
    payload: LessonProgressUpdate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    return update_student_lesson_progress(db, current_student.id, lesson_id, payload.is_completed)
