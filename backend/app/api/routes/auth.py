"""Password accounts and revocable, opaque browser sessions."""
import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import APIKeyCookie
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.db.models import AuthAttemptRecord, AuthSessionRecord, UserRecord
from backend.app.db.session import get_db

router = APIRouter(prefix="/auth", tags=["authentication"])
COOKIE = "study_session"
SESSION_SECONDS = 60 * 60 * 24 * 7


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address.")
        return value


class Registration(Credentials):
    name: str = Field(min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Enter your name.")
        return value.strip()


def check_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    allowed = {settings.frontend_url.rstrip("/")}
    if settings.app_env != "production":
        allowed.update({"http://localhost:5173", "http://127.0.0.1:5173"})
    if request.method not in {"GET", "HEAD", "OPTIONS"} and (origin not in allowed and (origin is not None or request.headers.get("x-study-request") != "1")):
        raise HTTPException(403, "This origin is not allowed.")


def password_hash(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600_000).hex()


def limit_auth_attempts(request: Request, db: Session = Depends(get_db)) -> None:
    """Database-backed IP budget; never trust a client-supplied forwarding header."""
    check_origin(request)
    client = request.client.host if request.client else "unknown"
    client_hash = hashlib.sha256(client.encode()).hexdigest()
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=15)
    db.execute(delete(AuthAttemptRecord).where(AuthAttemptRecord.created_at < cutoff))
    count = db.scalar(select(func.count()).select_from(AuthAttemptRecord).where(
        AuthAttemptRecord.client_hash == client_hash, AuthAttemptRecord.created_at >= cutoff))
    if count and count >= 30:
        db.rollback()
        raise HTTPException(429, "Too many sign-in attempts. Try again in 15 minutes.", headers={"Retry-After": "900"})
    db.add(AuthAttemptRecord(id=str(uuid4()), client_hash=client_hash, created_at=datetime.now(timezone.utc)))
    db.commit()


def public_user(user: UserRecord) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email}


def get_current_user(request: Request, db: Session = Depends(get_db), token: str | None = Depends(APIKeyCookie(name=COOKIE, auto_error=False))) -> UserRecord:
    check_origin(request)
    session = db.get(AuthSessionRecord, hashlib.sha256(token.encode()).hexdigest()) if token else None
    if not session or session.expires_at.replace(tzinfo=timezone.utc) <= datetime.now(timezone.utc):
        raise HTTPException(401, "Please sign in to continue.")
    user = db.get(UserRecord, session.user_id)
    if user is None:
        raise HTTPException(401, "Please sign in to continue.")
    return user


def start_session(db: Session, user: UserRecord, request: Request, response: Response) -> dict:
    old_token = request.cookies.get(COOKIE)
    if old_token:
        db.execute(delete(AuthSessionRecord).where(AuthSessionRecord.token_hash == hashlib.sha256(old_token.encode()).hexdigest()))
    db.execute(delete(AuthSessionRecord).where(AuthSessionRecord.expires_at < datetime.now(timezone.utc)))
    token = secrets.token_urlsafe(32)
    db.add(AuthSessionRecord(token_hash=hashlib.sha256(token.encode()).hexdigest(), user_id=user.id,
                             expires_at=datetime.now(timezone.utc) + timedelta(seconds=SESSION_SECONDS)))
    db.commit()
    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True,
                        secure=settings.app_env == "production", samesite="lax", path="/")
    response.headers["Cache-Control"] = "no-store"
    return public_user(user)


@router.post("/register", status_code=201, dependencies=[Depends(limit_auth_attempts)])
def register(payload: Registration, request: Request, response: Response, db: Session = Depends(get_db)):
    salt = secrets.token_hex(16)
    user = UserRecord(id=str(uuid4()), name=payload.name, email=payload.email,
                      password_salt=salt, password_hash=password_hash(payload.password, salt))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists. Sign in instead.")
    return start_session(db, user, request, response)


@router.post("/login", dependencies=[Depends(limit_auth_attempts)])
def login(payload: Credentials, request: Request, response: Response, db: Session = Depends(get_db)):
    user = db.execute(select(UserRecord).where(UserRecord.email == payload.email)).scalar_one_or_none()
    candidate = password_hash(payload.password, user.password_salt if user else "00" * 16)
    if user is None or not hmac.compare_digest(candidate, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect.")
    return start_session(db, user, request, response)


@router.get("/me")
def me(response: Response, user: UserRecord = Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    return public_user(user)


@router.post("/logout", status_code=204, dependencies=[Depends(check_origin)])
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(COOKIE, "")
    db.execute(delete(AuthSessionRecord).where(AuthSessionRecord.token_hash == hashlib.sha256(token.encode()).hexdigest()))
    db.commit()
    response.delete_cookie(COOKIE, path="/", secure=settings.app_env == "production", httponly=True, samesite="lax")
