import os
import secrets
import time
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel

from database import SessionLocal, User, PasswordResetToken

router = APIRouter()

_SECRET = os.getenv("JWT_SECRET", "voiceiq-dev-secret-change-in-prod-2025")
_ALGO   = "HS256"
_TTL_H  = 24 * 7   # 7 days

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer  = HTTPBearer(auto_error=False)


# ── helpers ──────────────────────────────────────────────────────────────────

def _make_token(user_id: int, email: str) -> str:
    exp = datetime.utcnow() + timedelta(hours=_TTL_H)
    return jwt.encode({"sub": str(user_id), "email": email, "exp": exp}, _SECRET, algorithm=_ALGO)


def _decode_token(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        return jwt.decode(creds.credentials, _SECRET, algorithms=[_ALGO])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def _decode_token_optional(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict | None:
    """Like _decode_token but returns None (not 401) when no token is present."""
    if not creds:
        return None
    try:
        return jwt.decode(creds.credentials, _SECRET, algorithms=[_ALGO])
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


def _user_response(user: User) -> dict:
    return {
        "id": user.id, "name": user.name,
        "email": user.email, "plan": user.plan,
        "created_at": user.created_at,
    }


# ── endpoints ────────────────────────────────────────────────────────────────

class RegisterReq(BaseModel):
    name: str
    email: str
    password: str


class LoginReq(BaseModel):
    email: str
    password: str


@router.post("/auth/register")
def register(data: RegisterReq):
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == data.email.lower()).first():
            raise HTTPException(status_code=400, detail="An account with this email already exists")
        user = User(
            name=data.name.strip(),
            email=data.email.lower().strip(),
            password_hash=pwd_ctx.hash(data.password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {"token": _make_token(user.id, user.email), "user": _user_response(user)}
    finally:
        db.close()


@router.post("/auth/login")
def login(data: LoginReq):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == data.email.lower().strip()).first()
        if not user or not pwd_ctx.verify(data.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Incorrect email or password")
        return {"token": _make_token(user.id, user.email), "user": _user_response(user)}
    finally:
        db.close()


@router.get("/auth/me")
def me(payload: dict = Depends(_decode_token)):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return _user_response(user)
    finally:
        db.close()


@router.patch("/auth/me")
def update_me(body: dict, payload: dict = Depends(_decode_token)):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if "name" in body and body["name"].strip():
            user.name = body["name"].strip()
        db.commit()
        return _user_response(user)
    finally:
        db.close()


class ForgotPasswordReq(BaseModel):
    email: str


class ResetPasswordReq(BaseModel):
    token: str
    password: str


@router.post("/auth/forgot-password")
def forgot_password(data: ForgotPasswordReq):
    from api.email import send_password_reset, _smtp_configured
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == data.email.lower().strip()).first()
        if not user:
            # Always return 200 — prevents email enumeration
            return {"message": "If that email exists, a reset link has been sent.", "dev_link": None}

        token = secrets.token_urlsafe(32)
        expires = int(time.time()) + 3600  # 1 hour
        db.add(PasswordResetToken(email=user.email, token=token, expires_at=expires))
        db.commit()

        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
        reset_link = f"{frontend_url}/reset-password?token={token}"

        if _smtp_configured():
            send_password_reset(user.email, reset_link, user.name)
            return {"message": "Password reset link sent to your email.", "dev_link": None}
        else:
            # No SMTP configured — return link directly (dev / self-hosted mode)
            return {
                "message": "Email server not configured. Use the link below to reset your password.",
                "dev_link": reset_link,
            }
    finally:
        db.close()


@router.post("/auth/reset-password")
def reset_password(data: ResetPasswordReq):
    if len(data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    db = SessionLocal()
    try:
        record = (
            db.query(PasswordResetToken)
            .filter(PasswordResetToken.token == data.token, PasswordResetToken.used == 0)
            .first()
        )
        if not record or record.expires_at < int(time.time()):
            raise HTTPException(status_code=400, detail="Reset link is invalid or has expired")
        user = db.query(User).filter(User.email == record.email).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        user.password_hash = pwd_ctx.hash(data.password)
        record.used = 1
        db.commit()
        return {"message": "Password updated. You can now sign in."}
    finally:
        db.close()


class ChangePasswordReq(BaseModel):
    current_password: str
    new_password: str


@router.post("/auth/change-password")
def change_password(data: ChangePasswordReq, payload: dict = Depends(_decode_token)):
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if not pwd_ctx.verify(data.current_password, user.password_hash):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        user.password_hash = pwd_ctx.hash(data.new_password)
        db.commit()
        return {"message": "Password updated successfully"}
    finally:
        db.close()
