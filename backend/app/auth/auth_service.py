import base64
import hashlib
import hmac
import json
import os
from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.model.models import Student, User, UserRole

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "120"))
REMEMBER_ME_EXPIRE_MINUTES = int(os.getenv("REMEMBER_ME_EXPIRE_MINUTES", str(30 * 24 * 60)))

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def _b64_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64_decode(data: str) -> bytes:
    return base64.urlsafe_b64decode(data + "=" * (-len(data) % 4))


def create_access_token(user: User, expires_minutes: int | None = None) -> str:
    ttl = expires_minutes if expires_minutes is not None else ACCESS_TOKEN_EXPIRE_MINUTES
    expire = datetime.now(timezone.utc) + timedelta(minutes=ttl)
    header = _b64_encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode())
    body = {
        "sub": user.username,
        "user_id": user.id,
        "role": user.role.value,
        "exp": int(expire.timestamp()),
    }
    payload = _b64_encode(json.dumps(body).encode())
    sig = hmac.new(SECRET_KEY.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64_encode(sig)}"


def decode_token_payload(token: str) -> dict:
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


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_token_payload(token)
    user = db.query(User).filter(User.id == payload.get("user_id"), User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


def get_current_student(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Student:
    if current_user.role != UserRole.STUDENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student access required")
    student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_active.is_(True)).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active student profile not found")
    return student


def authenticate_user(
    db: Session,
    identifier: str,
    password: str,
    expected_role: UserRole | None = None,
) -> User:
    ident = identifier.strip().lower()
    user = (
        db.query(User)
        .filter((func.lower(User.username) == ident) | (func.lower(User.email) == ident))
        .first()
    )
    if not user and expected_role in (None, UserRole.STUDENT):
        student = db.query(Student).filter(func.lower(Student.student_code) == ident).first()
        if not student and ident.isdigit():
            student = db.query(Student).filter(Student.id == int(ident)).first()
        if student and student.user_id:
            user = db.query(User).filter(User.id == student.user_id).first()

    if not user or not user.is_active or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect login ID or password")
    if expected_role and user.role != expected_role:
        raise HTTPException(status_code=403, detail=f"Account does not have {expected_role.value} access")
    return user
