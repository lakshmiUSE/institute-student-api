from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth import get_current_student
from app.database import get_db
from app.models import Student
from app.schemas import (
    AttendanceResponse,
    ExamMarkResponse,
    StudentProfileUpdate,
    StudentResponse,
)
from app.services import (
    build_student_report,
    get_student_attendance_records,
    get_student_dashboard,
    get_student_enrollments_detail,
    get_student_exam_results_detail,
    get_student_examinations,
    get_student_fees_detail,
    get_student_notifications,
    update_student_profile,
)

router = APIRouter(
    prefix="/student",
    tags=["Student Portal"],
)


@router.get("/dashboard")
def get_my_dashboard(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Return Student Dashboard KPIs, enrolled courses, and recent activities."""
    return get_student_dashboard(db, current_student)


@router.get("/me", response_model=StudentResponse)
def get_my_profile(current_student: Student = Depends(get_current_student)):
    """View the logged-in student's profile."""
    return current_student


@router.put("/me", response_model=StudentResponse)
def update_my_profile(
    payload: StudentProfileUpdate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Update the logged-in student's own profile details."""
    return update_student_profile(db, current_student, payload)


@router.get("/enrollments")
@router.get("/courses")
def get_my_courses_and_enrollments(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List the logged-in student's enrolled courses and batch details."""
    return get_student_enrollments_detail(db, current_student.id)


@router.get("/attendance", response_model=list[AttendanceResponse])
def get_my_attendance(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List the logged-in student's attendance records."""
    return get_student_attendance_records(db, current_student.id)


@router.get("/fees")
def get_my_fees(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's fee summaries and payment history."""
    return get_student_fees_detail(db, current_student.id)


@router.get("/examinations")
def get_my_examinations(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List examinations for all courses the student is enrolled in."""
    return get_student_examinations(db, current_student.id)


@router.get("/exams/results", response_model=list[ExamMarkResponse])
def get_my_exam_results(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's examination marks and grades."""
    return get_student_exam_results_detail(db, current_student.id)


@router.get("/notifications")
def get_my_notifications(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View recent notifications and activity updates for the logged-in student."""
    return get_student_notifications(db, current_student.id)


@router.get("/report")
def get_my_report(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's combined academic, attendance, and fee report."""
    return build_student_report(db, current_student.id)
