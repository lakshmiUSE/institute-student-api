from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    Attendance,
    AttendanceStatus,
    Batch,
    Course,
    Enrollment,
    EnrollmentStatus,
    ExamMark,
    Examination,
    FeePayment,
    Student,
)
from app.schemas import (
    AttendanceCreate,
    BatchCreate,
    EnrollmentCreate,
    ExamMarkCreate,
    ExamMarkResponse,
    FeePaymentCreate,
    FeePaymentResponse,
    StudentProfileUpdate,
)


def get_or_404(db: Session, model, item_id: int, label: str):
    """Fetch a record by primary key or raise HTTP 404."""
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail=f"{label} {item_id} not found")
    return obj


def create_batch(db: Session, payload: BatchCreate) -> Batch:
    course = get_or_404(db, Course, payload.course_id, "Course")
    if not course.is_active:
        raise HTTPException(status_code=400, detail="Cannot create batch for an inactive course")
    batch = Batch(**payload.model_dump())
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch


def enroll_student(db: Session, payload: EnrollmentCreate) -> Enrollment:
    """Validate active student/course, batch ownership, capacity, and duplicate enrollment."""
    student = get_or_404(db, Student, payload.student_id, "Student")
    if not student.is_active:
        raise HTTPException(status_code=400, detail="Inactive student cannot be enrolled")

    course = get_or_404(db, Course, payload.course_id, "Course")
    batch = get_or_404(db, Batch, payload.batch_id, "Batch")
    if batch.course_id != course.id:
        raise HTTPException(status_code=400, detail="Batch does not belong to the selected course")

    duplicate = db.query(Enrollment).filter(
        Enrollment.student_id == payload.student_id,
        Enrollment.batch_id == payload.batch_id,
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Student is already enrolled in this batch")

    active_count = db.query(Enrollment).filter(
        Enrollment.batch_id == batch.id,
        Enrollment.status == EnrollmentStatus.ACTIVE,
    ).count()
    if active_count >= batch.max_capacity:
        raise HTTPException(status_code=400, detail="Batch capacity is full")

    enrollment = Enrollment(**payload.model_dump())
    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    return enrollment


def record_attendance(db: Session, payload: AttendanceCreate) -> Attendance:
    """Record daily attendance for an enrolled student."""
    enrolled = db.query(Enrollment).filter(
        Enrollment.student_id == payload.student_id,
        Enrollment.batch_id == payload.batch_id,
    ).first()
    if not enrolled:
        raise HTTPException(status_code=400, detail="Student is not enrolled in this batch")

    exists = db.query(Attendance).filter(
        Attendance.student_id == payload.student_id,
        Attendance.batch_id == payload.batch_id,
        Attendance.date == payload.date,
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Attendance already recorded for this date")

    record = Attendance(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def record_fee_payment(db: Session, payload: FeePaymentCreate) -> FeePayment:
    """Record a fee payment and prevent paying more than the course fee."""
    enrollment = get_or_404(db, Enrollment, payload.enrollment_id, "Enrollment")
    total_fee = enrollment.course.fee_amount
    already_paid = sum(p.amount_paid for p in enrollment.fee_payments)
    if already_paid + payload.amount_paid > total_fee:
        pending = max(total_fee - already_paid, 0.0)
        raise HTTPException(status_code=400, detail=f"Overpayment: pending fee is {pending:.2f}")

    txn_number = payload.transaction_number.strip() if payload.transaction_number else None
    if payload.payment_method == "cash":
        txn_number = None

    payment = FeePayment(
        enrollment_id=enrollment.id,
        student_id=enrollment.student_id,
        amount_paid=payload.amount_paid,
        payment_method=payload.payment_method,
        transaction_number=txn_number or None,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def get_fee_summary(db: Session, enrollment_id: int) -> dict:
    """Return total fee, paid amount, pending balance, and status."""
    enrollment = get_or_404(db, Enrollment, enrollment_id, "Enrollment")
    total_fee = float(enrollment.course.fee_amount)
    total_paid = float(sum(p.amount_paid for p in enrollment.fee_payments))
    pending = max(total_fee - total_paid, 0.0)
    status = "paid" if pending == 0 else ("partial" if total_paid > 0 else "pending")
    return {
        "enrollment_id": enrollment.id,
        "student_id": enrollment.student_id,
        "course_name": enrollment.course.name,
        "total_fee": round(total_fee, 2),
        "total_paid": round(total_paid, 2),
        "pending_fee": round(pending, 2),
        "payment_status": status,
    }


def compute_grade(percentage: float) -> str:
    if percentage >= 90:
        return "A+"
    if percentage >= 80:
        return "A"
    if percentage >= 70:
        return "B"
    if percentage >= 60:
        return "C"
    if percentage >= 40:
        return "D"
    return "F"


def format_exam_mark(mark: ExamMark, exam: Examination) -> ExamMarkResponse:
    pct = round((mark.marks_obtained / exam.max_marks) * 100, 2)
    return ExamMarkResponse(
        id=mark.id,
        examination_id=exam.id,
        student_id=mark.student_id,
        marks_obtained=mark.marks_obtained,
        percentage=pct,
        grade=compute_grade(pct),
        result_status="pass" if mark.marks_obtained >= exam.passing_marks else "fail",
    )


def record_exam_mark(db: Session, exam_id: int, payload: ExamMarkCreate) -> ExamMarkResponse:
    """Record marks for an enrolled student and return calculated grade/result."""
    exam = get_or_404(db, Examination, exam_id, "Examination")
    get_or_404(db, Student, payload.student_id, "Student")

    if payload.marks_obtained > exam.max_marks:
        raise HTTPException(status_code=400, detail=f"Marks cannot exceed {exam.max_marks}")

    enrolled = db.query(Enrollment).filter(
        Enrollment.student_id == payload.student_id,
        Enrollment.course_id == exam.course_id,
    ).first()
    if not enrolled:
        raise HTTPException(status_code=400, detail="Student is not enrolled in this exam's course")

    duplicate = db.query(ExamMark).filter(
        ExamMark.examination_id == exam_id,
        ExamMark.student_id == payload.student_id,
    ).first()
    if duplicate:
        raise HTTPException(status_code=409, detail="Marks already recorded for this student")

    mark = ExamMark(examination_id=exam_id, student_id=payload.student_id, marks_obtained=payload.marks_obtained)
    db.add(mark)
    db.commit()
    db.refresh(mark)
    return format_exam_mark(mark, exam)


def build_student_report(db: Session, student_id: int) -> dict:
    """Generate a combined student report (profile, attendance, fees, exam performance)."""
    student = get_or_404(db, Student, student_id, "Student")

    att_records = student.attendances
    total_classes = len(att_records)
    present = sum(1 for a in att_records if a.status == AttendanceStatus.PRESENT)
    absent = sum(1 for a in att_records if a.status == AttendanceStatus.ABSENT)
    leave = sum(1 for a in att_records if a.status == AttendanceStatus.LEAVE)

    fee_items = [get_fee_summary(db, e.id) for e in student.enrollments]
    exam_items = [format_exam_mark(m, m.examination).model_dump() for m in student.exam_marks]

    return {
        "student": {
            "id": student.id,
            "name": f"{student.first_name} {student.last_name}",
            "email": student.email,
            "phone": student.phone,
            "is_active": student.is_active,
        },
        "enrollments": [
            {
                "enrollment_id": e.id,
                "course": e.course.name,
                "batch": e.batch.name,
                "status": e.status.value,
            }
            for e in student.enrollments
        ],
        "attendance_summary": {
            "total_classes": total_classes,
            "present": present,
            "absent": absent,
            "leave": leave,
            "attendance_percentage": round((present / total_classes) * 100, 2) if total_classes else 0.0,
        },
        "fee_summary": fee_items,
        "exam_performance": exam_items,
    }


# --- Student Portal Services ---
def update_student_profile(db: Session, student: Student, payload: StudentProfileUpdate) -> Student:
    """Allow a student to update their own editable profile fields."""
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(student, k, v)
    db.commit()
    db.refresh(student)
    return student


def get_student_enrollments_detail(db: Session, student_id: int) -> list[dict]:
    """Return a student's enrolled courses and batch schedules."""
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student_id)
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


def get_student_attendance_records(db: Session, student_id: int) -> list[Attendance]:
    """Return attendance records for a specific student."""
    return (
        db.query(Attendance)
        .filter(Attendance.student_id == student_id)
        .order_by(Attendance.date.desc())
        .all()
    )


def get_student_fees_detail(db: Session, student_id: int) -> dict:
    """Return fee summaries per enrollment and payment history for a student."""
    enrollments = (
        db.query(Enrollment)
        .filter(Enrollment.student_id == student_id)
        .order_by(Enrollment.id)
        .all()
    )
    summaries = [get_fee_summary(db, e.id) for e in enrollments]
    payments = (
        db.query(FeePayment)
        .filter(FeePayment.student_id == student_id)
        .order_by(FeePayment.id.desc())
        .all()
    )
    return {
        "summaries": summaries,
        "payments": [FeePaymentResponse.model_validate(p) for p in payments],
    }


def get_student_examinations(db: Session, student_id: int) -> list[dict]:
    """List examinations for all courses the student is enrolled in."""
    enrollments = db.query(Enrollment).filter(Enrollment.student_id == student_id).all()
    course_ids = {e.course_id for e in enrollments}
    if not course_ids:
        return []

    exams = (
        db.query(Examination)
        .filter(Examination.course_id.in_(course_ids))
        .order_by(Examination.exam_date.desc())
        .all()
    )
    marks_by_exam = {
        m.examination_id: m
        for m in db.query(ExamMark).filter(ExamMark.student_id == student_id).all()
    }
    return [
        {
            "id": ex.id,
            "course_id": ex.course_id,
            "course_name": ex.course.name,
            "title": ex.title,
            "exam_date": ex.exam_date,
            "max_marks": ex.max_marks,
            "passing_marks": ex.passing_marks,
            "attempted": ex.id in marks_by_exam,
        }
        for ex in exams
    ]


def get_student_exam_results_detail(db: Session, student_id: int) -> list[ExamMarkResponse]:
    """Return formatted exam marks and grades for a student."""
    marks = (
        db.query(ExamMark)
        .filter(ExamMark.student_id == student_id)
        .order_by(ExamMark.id.desc())
        .all()
    )
    return [format_exam_mark(m, m.examination) for m in marks]


def get_student_notifications(db: Session, student_id: int) -> list[dict]:
    """Build a chronological notification & activity feed for the student."""
    notifications: list[dict] = []

    attendances = get_student_attendance_records(db, student_id)[:5]
    for a in attendances:
        notifications.append(
            {
                "type": "attendance",
                "title": "Attendance Marked",
                "message": f"Attendance marked on {a.date} ({a.status.value.upper()})",
                "date": str(a.date),
            }
        )

    payments = (
        db.query(FeePayment)
        .filter(FeePayment.student_id == student_id)
        .order_by(FeePayment.id.desc())
        .limit(5)
        .all()
    )
    for p in payments:
        notifications.append(
            {
                "type": "fee",
                "title": "Fee Payment Received",
                "message": f"Fee payment of {p.amount_paid:.2f} received via {p.payment_method.upper()}",
                "date": str(p.payment_date),
            }
        )

    marks = (
        db.query(ExamMark)
        .filter(ExamMark.student_id == student_id)
        .order_by(ExamMark.id.desc())
        .limit(5)
        .all()
    )
    for m in marks:
        formatted = format_exam_mark(m, m.examination)
        notifications.append(
            {
                "type": "exam",
                "title": "Exam Result Published",
                "message": f"{m.examination.title}: {formatted.percentage}% ({formatted.grade})",
                "date": str(m.examination.exam_date),
            }
        )

    notifications.sort(key=lambda item: item["date"], reverse=True)
    return notifications


def get_student_dashboard(db: Session, student: Student) -> dict:
    """Return Student Dashboard KPIs, enrolled courses, and recent activities."""
    my_courses = get_student_enrollments_detail(db, student.id)
    attendances = get_student_attendance_records(db, student.id)
    total_classes = len(attendances)
    present_count = sum(1 for a in attendances if a.status == AttendanceStatus.PRESENT)
    attendance_pct = round((present_count / total_classes) * 100, 2) if total_classes else 0.0

    fees = get_student_fees_detail(db, student.id)
    fee_due = round(sum(s["pending_fee"] for s in fees["summaries"]), 2)

    results = get_student_exam_results_detail(db, student.id)
    latest_result_pct = results[0].percentage if results else 0.0

    return {
        "student": {
            "id": student.id,
            "student_code": student.student_code,
            "name": f"{student.first_name} {student.last_name}",
            "email": student.email,
        },
        "summary": {
            "my_courses_count": len(my_courses),
            "attendance_percentage": attendance_pct,
            "fee_due": fee_due,
            "latest_result_percentage": latest_result_pct,
        },
        "my_courses": my_courses,
        "recent_activities": get_student_notifications(db, student.id)[:10],
    }

