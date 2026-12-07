from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_admin, hash_password
from app.database import get_db
from app.models import Student
from app.schemas import StudentCreate, StudentResponse, StudentUpdate
from app.services import build_student_report, get_or_404

router = APIRouter(
    prefix="/students",
    tags=["Students & Reports"],
    dependencies=[Depends(get_current_admin)],
)


@router.post("", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def register_student(payload: StudentCreate, db: Session = Depends(get_db)):
    """Register a new student."""
    if db.query(Student).filter(Student.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    data = payload.model_dump()
    password = data.pop("password", None)
    student = Student(**data, hashed_password=hash_password(password) if password else None)
    db.add(student)
    db.flush()
    if not student.student_code:
        student.student_code = f"STU-{student.id:04d}"
    db.commit()
    db.refresh(student)
    return student


@router.get("", response_model=list[StudentResponse])
def list_students(active_only: bool = Query(False), db: Session = Depends(get_db)):
    """List all students (optionally filter to active only)."""
    q = db.query(Student)
    if active_only:
        q = q.filter(Student.is_active.is_(True))
    return q.order_by(Student.id).all()


@router.get("/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Session = Depends(get_db)):
    """View student details."""
    return get_or_404(db, Student, student_id, "Student")


@router.put("/{student_id}", response_model=StudentResponse)
def update_student(student_id: int, payload: StudentUpdate, db: Session = Depends(get_db)):
    """Update student information."""
    student = get_or_404(db, Student, student_id, "Student")
    updates = payload.model_dump(exclude_unset=True)
    if "email" in updates and updates["email"] != student.email:
        if db.query(Student).filter(Student.email == updates["email"]).first():
            raise HTTPException(status_code=409, detail="Email already registered")
    password = updates.pop("password", None)
    if password is not None:
        student.hashed_password = hash_password(password)
    for k, v in updates.items():
        setattr(student, k, v)
    db.commit()
    db.refresh(student)
    return student


@router.delete("/{student_id}")
def delete_or_deactivate_student(
    student_id: int,
    hard_delete: bool = Query(False, description="Set true to permanently delete"),
    db: Session = Depends(get_db),
):
    """Deactivate a student by default, or permanently delete if hard_delete=true."""
    student = get_or_404(db, Student, student_id, "Student")
    if hard_delete:
        db.delete(student)
        db.commit()
        return {"message": f"Student {student_id} deleted"}
    student.is_active = False
    db.commit()
    return {"message": f"Student {student_id} deactivated"}


@router.get("/{student_id}/report")
def get_student_report(student_id: int, db: Session = Depends(get_db)):
    """Generate combined student details, attendance, fee, and exam performance report."""
    return build_student_report(db, student_id)

