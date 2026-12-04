from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth import get_current_admin
from app.database import get_db
from app.models import Attendance, Course, ExamMark, Examination, FeePayment
from app.schemas import (
    AttendanceCreate,
    AttendanceResponse,
    ExamMarkCreate,
    ExamMarkResponse,
    ExaminationCreate,
    ExaminationResponse,
    FeePaymentCreate,
    FeePaymentResponse,
)
from app.services import (
    format_exam_mark,
    get_fee_summary,
    get_or_404,
    record_attendance,
    record_exam_mark,
    record_fee_payment,
)

router = APIRouter(
    tags=["Attendance, Fees & Examinations"],
    dependencies=[Depends(get_current_admin)],
)


# --- Attendance ---
@router.post("/attendance", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def mark_attendance(payload: AttendanceCreate, db: Session = Depends(get_db)):
    """Record daily student attendance (present, absent, leave)."""
    return record_attendance(db, payload)


@router.get("/attendance", response_model=list[AttendanceResponse])
def list_attendance(
    student_id: int | None = None, batch_id: int | None = None, db: Session = Depends(get_db)
):
    """List attendance records."""
    q = db.query(Attendance)
    if student_id is not None:
        q = q.filter(Attendance.student_id == student_id)
    if batch_id is not None:
        q = q.filter(Attendance.batch_id == batch_id)
    return q.order_by(Attendance.date.desc()).all()


# --- Fees ---
@router.post("/fees/payments", response_model=FeePaymentResponse, status_code=status.HTTP_201_CREATED)
def pay_fee(payload: FeePaymentCreate, db: Session = Depends(get_db)):
    """Record a student fee payment."""
    return record_fee_payment(db, payload)


@router.get("/fees/payments", response_model=list[FeePaymentResponse])
def list_fee_payments(enrollment_id: int | None = None, db: Session = Depends(get_db)):
    """List fee payment records."""
    q = db.query(FeePayment)
    if enrollment_id is not None:
        q = q.filter(FeePayment.enrollment_id == enrollment_id)
    return q.order_by(FeePayment.id.desc()).all()


@router.get("/fees/enrollments/{enrollment_id}")
def fee_summary(enrollment_id: int, db: Session = Depends(get_db)):
    """Check total fee, paid amount, pending fee, and payment status."""
    return get_fee_summary(db, enrollment_id)


# --- Examinations ---
@router.post("/examinations", response_model=ExaminationResponse, status_code=status.HTTP_201_CREATED)
def create_exam(payload: ExaminationCreate, db: Session = Depends(get_db)):
    """Create an examination for a course."""
    get_or_404(db, Course, payload.course_id, "Course")
    exam = Examination(**payload.model_dump())
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return exam


@router.post(
    "/examinations/{exam_id}/marks",
    response_model=ExamMarkResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_exam_mark(exam_id: int, payload: ExamMarkCreate, db: Session = Depends(get_db)):
    """Record student marks and calculate percentage, grade, and pass/fail."""
    return record_exam_mark(db, exam_id, payload)


@router.get("/examinations/{exam_id}/results", response_model=list[ExamMarkResponse])
def list_exam_results(exam_id: int, db: Session = Depends(get_db)):
    """View all calculated results for an examination."""
    exam = get_or_404(db, Examination, exam_id, "Examination")
    marks = db.query(ExamMark).filter(ExamMark.examination_id == exam_id).all()
    return [format_exam_mark(m, exam) for m in marks]

