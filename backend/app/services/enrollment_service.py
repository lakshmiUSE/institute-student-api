from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth.auth_service import hash_password
from app.model.models import (
    CertificationProgram,
    Course,
    CourseCategory,
    EnrollmentRequest,
    EnrollmentRequestStatus,
    Payment,
    PaymentStatus,
    Student,
    StudentEnrollment,
    User,
    UserRole,
)
from app.schemas import (
    CreateAccountRequest,
    EnrollmentStatusUpdate,
    PaymentCreate,
    PaymentStatusUpdate,
    PublicEnrollmentCreate,
)


def _get_or_404(db: Session, model, item_id: int, label: str):
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail=f"{label} {item_id} not found")
    return obj


# --- Public Catalog & Enrollment ---
def list_public_categories(db: Session) -> list[CourseCategory]:
    return db.query(CourseCategory).filter(CourseCategory.is_active.is_(True)).order_by(CourseCategory.name).all()


def list_public_programs(db: Session) -> list[dict]:
    programs = (
        db.query(CertificationProgram)
        .filter(CertificationProgram.is_active.is_(True))
        .order_by(CertificationProgram.id)
        .all()
    )
    return [
        {
            "id": p.id,
            "code": p.code,
            "name": p.name,
            "description": p.description,
            "courses": [
                {
                    "id": pc.course.id,
                    "code": pc.course.code,
                    "name": pc.course.name,
                    "category_id": pc.course.category_id,
                    "category_name": pc.course.category.name if pc.course.category else None,
                }
                for pc in p.program_courses
                if pc.course.is_active
            ],
        }
        for p in programs
    ]


def submit_enrollment_request(db: Session, payload: PublicEnrollmentCreate) -> dict:
    if payload.category_id is not None:
        _get_or_404(db, CourseCategory, payload.category_id, "Category")
    if payload.program_id is not None:
        _get_or_404(db, CertificationProgram, payload.program_id, "Certification Program")
    if payload.course_id is not None:
        _get_or_404(db, Course, payload.course_id, "Course")

    req = EnrollmentRequest(**payload.model_dump(), status=EnrollmentRequestStatus.PENDING)
    db.add(req)
    db.commit()
    db.refresh(req)
    return format_enrollment_request(req)


def format_enrollment_request(req: EnrollmentRequest) -> dict:
    verified_payment = any(p.payment_status == PaymentStatus.VERIFIED for p in req.payments)
    return {
        "id": req.id,
        "first_name": req.first_name,
        "last_name": req.last_name,
        "email": req.email,
        "phone": req.phone,
        "category_id": req.category_id,
        "category_name": req.category.name if req.category else None,
        "program_id": req.program_id,
        "program_name": req.program.name if req.program else None,
        "course_id": req.course_id,
        "course_name": req.course.name if req.course else None,
        "comments": req.comments,
        "status": req.status.value,
        "follow_up_notes": req.follow_up_notes,
        "student_id": req.student_id,
        "has_verified_payment": verified_payment,
        "payments": [format_payment(p) for p in req.payments],
        "created_at": req.created_at,
        "updated_at": req.updated_at,
    }


def list_enrollment_requests(
    db: Session,
    status_filter: EnrollmentRequestStatus | None = None,
    search: str | None = None,
) -> list[dict]:
    q = db.query(EnrollmentRequest)
    if status_filter:
        q = q.filter(EnrollmentRequest.status == status_filter)
    if search:
        term = f"%{search.strip().lower()}%"
        q = q.filter(
            func.lower(EnrollmentRequest.first_name).like(term)
            | func.lower(EnrollmentRequest.last_name).like(term)
            | func.lower(EnrollmentRequest.email).like(term)
        )
    rows = q.order_by(EnrollmentRequest.id.desc()).all()
    return [format_enrollment_request(r) for r in rows]


def get_enrollment_request_detail(db: Session, request_id: int) -> dict:
    req = _get_or_404(db, EnrollmentRequest, request_id, "Enrollment Request")
    return format_enrollment_request(req)


def update_enrollment_status(db: Session, request_id: int, payload: EnrollmentStatusUpdate) -> dict:
    req = _get_or_404(db, EnrollmentRequest, request_id, "Enrollment Request")
    if payload.status == EnrollmentRequestStatus.APPROVED:
        has_verified = any(p.payment_status == PaymentStatus.VERIFIED for p in req.payments)
        if not has_verified:
            raise HTTPException(
                status_code=400,
                detail="Cannot approve enrollment before a payment is verified",
            )
    req.status = payload.status
    if payload.follow_up_notes is not None:
        req.follow_up_notes = payload.follow_up_notes
    db.commit()
    db.refresh(req)
    return format_enrollment_request(req)


def create_student_account_from_enrollment(
    db: Session, request_id: int, payload: CreateAccountRequest
) -> dict:
    req = _get_or_404(db, EnrollmentRequest, request_id, "Enrollment Request")

    if req.student_id is not None:
        raise HTTPException(status_code=409, detail="Student account already created for this enrollment")
    if req.status != EnrollmentRequestStatus.APPROVED:
        raise HTTPException(status_code=400, detail="Enrollment must be approved before creating a student account")

    has_verified = any(p.payment_status == PaymentStatus.VERIFIED for p in req.payments)
    if not has_verified:
        raise HTTPException(status_code=400, detail="Verified payment is required before creating a student account")

    existing_user = db.query(User).filter(func.lower(User.email) == req.email.lower()).first()
    existing_student = db.query(Student).filter(func.lower(Student.email) == req.email.lower()).first()
    if existing_user or existing_student:
        raise HTTPException(status_code=409, detail="A student or user account with this email already exists")

    user = User(
        username=req.email.lower(),
        email=req.email.lower(),
        hashed_password=hash_password(payload.initial_password),
        role=UserRole.STUDENT,
        is_active=True,
    )
    db.add(user)
    db.flush()

    student = Student(
        user_id=user.id,
        first_name=req.first_name,
        last_name=req.last_name,
        email=req.email.lower(),
        phone=req.phone,
        is_active=True,
    )
    db.add(student)
    db.flush()
    student.student_code = f"STU-{student.id:04d}"
    user.username = student.student_code

    program_id = payload.program_id or req.program_id
    if program_id is not None:
        _get_or_404(db, CertificationProgram, program_id, "Certification Program")
        db.add(StudentEnrollment(student_id=student.id, program_id=program_id))

    for p in req.payments:
        p.student_id = student.id

    req.student_id = student.id
    req.status = EnrollmentRequestStatus.ACCOUNT_CREATED
    db.commit()
    db.refresh(student)

    return {
        "student_id": student.id,
        "student_code": student.student_code,
        "email": student.email,
        "program_id": program_id,
        "enrollment_request_id": req.id,
        "status": req.status.value,
    }


# --- Manual Payment Management ---
def format_payment(p: Payment) -> dict:
    return {
        "id": p.id,
        "enrollment_request_id": p.enrollment_request_id,
        "student_id": p.student_id,
        "amount": p.amount,
        "payment_method": p.payment_method,
        "transaction_reference": p.transaction_reference,
        "payment_date": p.payment_date,
        "payment_status": p.payment_status.value,
        "verified_by": p.verified_by,
        "verification_date": p.verification_date,
    }


def record_payment(db: Session, payload: PaymentCreate) -> dict:
    req = _get_or_404(db, EnrollmentRequest, payload.enrollment_request_id, "Enrollment Request")
    payment = Payment(
        enrollment_request_id=req.id,
        student_id=req.student_id,
        amount=payload.amount,
        payment_method=payload.payment_method,
        transaction_reference=payload.transaction_reference,
        payment_status=PaymentStatus.PAID,
    )
    if req.status in (EnrollmentRequestStatus.PENDING, EnrollmentRequestStatus.UNDER_REVIEW, EnrollmentRequestStatus.CONTACTED):
        req.status = EnrollmentRequestStatus.PAYMENT_PENDING
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return format_payment(payment)


def list_payments(db: Session) -> list[dict]:
    rows = db.query(Payment).order_by(Payment.id.desc()).all()
    return [format_payment(p) for p in rows]


def get_payment_detail(db: Session, payment_id: int) -> dict:
    p = _get_or_404(db, Payment, payment_id, "Payment")
    return format_payment(p)


def update_payment_status(db: Session, payment_id: int, payload: PaymentStatusUpdate, admin_user: User) -> dict:
    p = _get_or_404(db, Payment, payment_id, "Payment")
    p.payment_status = payload.payment_status
    if payload.payment_status == PaymentStatus.VERIFIED:
        p.verified_by = admin_user.id
        p.verification_date = datetime.now(timezone.utc)
        req = p.enrollment_request
        if req and req.status not in (EnrollmentRequestStatus.APPROVED, EnrollmentRequestStatus.ACCOUNT_CREATED):
            req.status = EnrollmentRequestStatus.PAYMENT_VERIFIED
    db.commit()
    db.refresh(p)
    return format_payment(p)
