from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import CategoryResponse, PublicEnrollmentCreate
from app.services.enrollment_service import (
    list_public_categories,
    list_public_programs,
    submit_enrollment_request,
)

router = APIRouter(tags=["Public Enrollment"])


@router.get("/categories", response_model=list[CategoryResponse])
def get_public_categories(db: Session = Depends(get_db)):
    """List active course categories for the public enrollment form."""
    return list_public_categories(db)


@router.get("/programs")
def get_public_programs(db: Session = Depends(get_db)):
    """List active certification programs and their associated courses."""
    return list_public_programs(db)


@router.post("/enrollments", status_code=status.HTTP_201_CREATED)
def create_public_enrollment(payload: PublicEnrollmentCreate, db: Session = Depends(get_db)):
    """Submit a public candidate enrollment request (does not create login credentials)."""
    return submit_enrollment_request(db, payload)
