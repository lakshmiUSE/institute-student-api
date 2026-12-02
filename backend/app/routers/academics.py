from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_admin
from app.database import get_db
from app.models import Batch, Course, Enrollment
from app.schemas import (
    BatchCreate,
    BatchResponse,
    BatchUpdate,
    CourseCreate,
    CourseResponse,
    CourseUpdate,
    EnrollmentCreate,
    EnrollmentResponse,
    EnrollmentStatusUpdate,
)
from app.services import create_batch, enroll_student, get_or_404

router = APIRouter(
    tags=["Courses, Batches & Enrollments"],
    dependencies=[Depends(get_current_admin)],
)


# --- Courses ---
@router.post("/courses", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(payload: CourseCreate, db: Session = Depends(get_db)):
    """Create a course with duration and fee."""
    if db.query(Course).filter(Course.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Course code already exists")
    course = Course(**payload.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return course


@router.get("/courses", response_model=list[CourseResponse])
def list_courses(db: Session = Depends(get_db)):
    """View available courses."""
    return db.query(Course).order_by(Course.id).all()


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: int, payload: CourseUpdate, db: Session = Depends(get_db)):
    """Update course details."""
    course = get_or_404(db, Course, course_id, "Course")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(course, k, v)
    db.commit()
    db.refresh(course)
    return course


# --- Batches ---
@router.post("/batches", response_model=BatchResponse, status_code=status.HTTP_201_CREATED)
def add_batch(payload: BatchCreate, db: Session = Depends(get_db)):
    """Create a batch and assign a trainer and schedule."""
    return create_batch(db, payload)


@router.get("/batches", response_model=list[BatchResponse])
def list_batches(course_id: int | None = None, db: Session = Depends(get_db)):
    """List batches (optionally filtered by course_id)."""
    q = db.query(Batch)
    if course_id is not None:
        q = q.filter(Batch.course_id == course_id)
    return q.order_by(Batch.id).all()


@router.put("/batches/{batch_id}", response_model=BatchResponse)
def update_batch(batch_id: int, payload: BatchUpdate, db: Session = Depends(get_db)):
    """Update batch trainer, schedule, or capacity."""
    batch = get_or_404(db, Batch, batch_id, "Batch")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(batch, k, v)
    db.commit()
    db.refresh(batch)
    return batch


# --- Enrollments ---
@router.post("/enrollments", response_model=EnrollmentResponse, status_code=status.HTTP_201_CREATED)
def create_enrollment(payload: EnrollmentCreate, db: Session = Depends(get_db)):
    """Enroll a student into a course and batch."""
    return enroll_student(db, payload)


@router.get("/enrollments", response_model=list[EnrollmentResponse])
def list_enrollments(student_id: int | None = None, db: Session = Depends(get_db)):
    """List enrollments."""
    q = db.query(Enrollment)
    if student_id is not None:
        q = q.filter(Enrollment.student_id == student_id)
    return q.order_by(Enrollment.id).all()


@router.patch("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment_status(
    enrollment_id: int, payload: EnrollmentStatusUpdate, db: Session = Depends(get_db)
):
    """Update enrollment status (active, completed, dropped)."""
    enrollment = get_or_404(db, Enrollment, enrollment_id, "Enrollment")
    enrollment.status = payload.status
    db.commit()
    db.refresh(enrollment)
    return enrollment

