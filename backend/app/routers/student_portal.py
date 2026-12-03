from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_student
from app.database import get_db
from app.models import Attendance, Enrollment, ExamMark, FeePayment, Student
from app.schemas import (
    AttendanceResponse,
    ExamMarkResponse,
    FeePaymentCreate,
    FeePaymentResponse,
    StudentResponse,
)
from app.services import (
    build_student_report,
    format_exam_mark,
    get_fee_summary,
    get_or_404,
    record_fee_payment,
)

router = APIRouter(
    prefix="/student",
    tags=["Student Portal"],
)


@router.get("/me", response_model=StudentResponse)
def get_my_profile(current_student: Student = Depends(get_current_student)):
    """View the logged-in student's profile."""
    return current_student


@router.get("/enrollments")
def get_my_enrollments(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List the logged-in student's enrollments with course and batch details."""
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == current_student.id)
        .order_by(Enrollment.id.desc())
        .all()
    )
    return [
        {
            "enrollment_id": e.id,
            "course_id": e.course_id,
            "course_code": e.course.code,
            "course_name": e.course.name,
            "batch_id": e.batch_id,
            "batch_name": e.batch.name,
            "schedule": e.batch.schedule,
            "trainer_name": e.batch.trainer_name,
            "enrollment_date": e.enrollment_date,
            "status": e.status.value,
        }
        for e in enrollments
    ]


@router.get("/attendance", response_model=list[AttendanceResponse])
def get_my_attendance(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """List the logged-in student's attendance records."""
    return (
        db.query(Attendance)
        .filter(Attendance.student_id == current_student.id)
        .order_by(Attendance.date.desc())
        .all()
    )


@router.get("/fees")
def get_my_fees(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's fee summaries and payment history."""
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == current_student.id)
        .order_by(Enrollment.id)
        .all()
    )
    summaries = [get_fee_summary(db, e.id) for e in enrollments]
    payments = (
        db.query(FeePayment)
        .filter(FeePayment.student_id == current_student.id)
        .order_by(FeePayment.id.desc())
        .all()
    )
    return {
        "summaries": summaries,
        "payments": [FeePaymentResponse.model_validate(p) for p in payments],
    }


@router.post("/fees/payments", response_model=FeePaymentResponse, status_code=status.HTTP_201_CREATED)
def pay_my_fee(
    payload: FeePaymentCreate,
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Allow the logged-in student to pay fees for their own enrollment."""
    enrollment = get_or_404(db, Enrollment, payload.enrollment_id, "Enrollment")
    if enrollment.student_id != current_student.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only pay fees for your own enrollments",
        )
    return record_fee_payment(db, payload)


@router.get("/exams/results", response_model=list[ExamMarkResponse])
def get_my_exam_results(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's examination marks and grades."""
    marks = (
        db.query(ExamMark)
        .filter(ExamMark.student_id == current_student.id)
        .order_by(ExamMark.id.desc())
        .all()
    )
    return [format_exam_mark(m, m.examination) for m in marks]


@router.get("/report")
def get_my_report(
    current_student: Student = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """View the logged-in student's combined academic, attendance, and fee report."""
    return build_student_report(db, current_student.id)
