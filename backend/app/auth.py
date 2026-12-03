import base64
import hashlib
import hmac
import json
import os
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AdminUser, Student
from app.schemas import AdminRegister, AdminResponse, StudentRegister, StudentResponse, TokenResponse

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-on-ec2")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "120"))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
router = APIRouter(prefix="/auth", tags=["Authentication"])


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def _b64_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64_decode(data: str) -> bytes:
    return base64.urlsafe_b64decode(data + "=" * (-len(data) % 4))


def create_access_token(subject: str, extra_claims: dict | None = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    header = _b64_encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    body = {"sub": subject, "exp": int(expire.timestamp())}
    if extra_claims:
        body.update(extra_claims)
    payload = _b64_encode(json.dumps(body).encode())
    sig = hmac.new(SECRET_KEY.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64_encode(sig)}"


def _decode_token_payload(token: str) -> dict:
    exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        header, payload_b64, sig_b64 = token.split(".")
        expected = hmac.new(SECRET_KEY.encode(), f"{header}.{payload_b64}".encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(_b64_decode(sig_b64), expected):
            raise exc
        payload = json.loads(_b64_decode(payload_b64).decode())
        if datetime.now(timezone.utc).timestamp() > payload.get("exp", 0):
            raise exc
        return payload
    except Exception:
        raise exc


def get_current_admin(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> AdminUser:
    """Verify JWT bearer token and return the active admin user."""
    exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = _decode_token_payload(token)
    if payload.get("role", "admin") != "admin":
        raise exc
    username = payload.get("sub")
    admin = db.query(AdminUser).filter(AdminUser.username == username, AdminUser.is_active.is_(True)).first()
    if not admin:
        raise exc
    return admin


def get_current_student(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Student:
    """Verify JWT bearer token and return the active student."""
    exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired student credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = _decode_token_payload(token)
    if payload.get("role") != "student":
        raise exc
    student_id = payload.get("student_id")
    student = db.query(Student).filter(Student.id == student_id, Student.is_active.is_(True)).first()
    if not student:
        raise exc
    return student


@router.post("/register", response_model=AdminResponse, status_code=status.HTTP_201_CREATED)
def register(payload: AdminRegister, db: Session = Depends(get_db)):
    """Register a new institute administrator."""
    exists = db.query(AdminUser).filter(
        (AdminUser.username == payload.username) | (AdminUser.email == payload.email)
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Username or email already registered")

    admin = AdminUser(
        username=payload.username,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


@router.post("/login", response_model=TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), 
          db: Session = Depends(get_db)):
    """Authenticate and return a JWT bearer token."""
    admin = db.query(AdminUser).filter(AdminUser.username == form_data.username).first()
    if not admin or not verify_password(form_data.password, admin.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    return TokenResponse(access_token=create_access_token(admin.username, {"role": "admin"}))


@router.post("/student/register", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def register_student_account(payload: StudentRegister, db: Session = Depends(get_db)):
    """Self-register a new student account with login credentials."""
    if db.query(Student).filter(Student.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    data = payload.model_dump()
    password = data.pop("password")
    student = Student(**data, hashed_password=hash_password(password))
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


@router.post("/student/login", response_model=TokenResponse)
def login_student(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Authenticate a student (using email as username) and return a JWT bearer token."""
    student = db.query(Student).filter(Student.email == form_data.username).first()
    if (
        not student
        or not student.is_active
        or not student.hashed_password
        or not verify_password(form_data.password, student.hashed_password)
    ):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return TokenResponse(
        access_token=create_access_token(
            student.email, {"role": "student", "student_id": student.id}
        )
    )

