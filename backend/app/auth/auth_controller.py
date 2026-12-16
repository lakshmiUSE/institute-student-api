from fastapi import APIRouter, Depends, Form
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.auth.auth_service import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REMEMBER_ME_EXPIRE_MINUTES,
    authenticate_user,
    create_access_token,
    get_current_user,
)
from app.database import get_db
from app.model.models import User, UserRole
from app.schemas import TokenResponse, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    remember_me: bool = Form(False),
    role: UserRole | None = Form(None),
    db: Session = Depends(get_db),
):
    """Authenticate an admin or student and return a JWT bearer token."""
    user = authenticate_user(db, form_data.username, form_data.password, expected_role=role)
    ttl = REMEMBER_ME_EXPIRE_MINUTES if remember_me else ACCESS_TOKEN_EXPIRE_MINUTES
    return TokenResponse(
        access_token=create_access_token(user, expires_minutes=ttl),
        role=user.role,
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's account info."""
    return current_user


@router.post("/logout")
def logout(_current_user: User = Depends(get_current_user)):
    """Acknowledge logout (client discards bearer token)."""
    return {"message": "Logged out successfully"}
