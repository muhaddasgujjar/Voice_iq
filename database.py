import asyncio
import json
import re
import time
import os
from datetime import datetime, timezone, timedelta

from sqlalchemy import (
    create_engine, Column, Integer, String, Text, BigInteger,
    Boolean, ForeignKey, text
)
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/Voice_IQ")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


PLAN_CALL_LIMIT = 20              # free tier: calls/month
PLAN_MINUTE_LIMITS = {
    "starter":  100 * 60,         # seconds
    "growth":   500 * 60,
    "business": -1,               # unlimited
}
MONTH_SECONDS = 30 * 24 * 3600


# ── Models ────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, autoincrement=True)
    name          = Column(String(200), nullable=False)
    email         = Column(String(320), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    plan          = Column(String(50), default="free")
    created_at    = Column(BigInteger, default=lambda: int(time.time()))


class Business(Base):
    __tablename__ = "businesses"

    id                    = Column(String(100), primary_key=True)
    name                  = Column(String(300), nullable=False)
    owner_name            = Column(String(200))
    owner_email           = Column(String(320))
    agent_name            = Column(String(100), default="Sara")
    male_agent_name       = Column(String(100), default="Ali")
    language              = Column(String(20), default="both")
    context               = Column(Text)
    voice_id              = Column(String(100), default="Aaliya")
    created_at            = Column(BigInteger)
    plan                  = Column(String(50), default="free")
    calls_this_month      = Column(Integer, default=0)
    minutes_this_month    = Column(Integer, default=0)   # stored in seconds
    plan_reset_at         = Column(BigInteger, default=0)
    stripe_customer_id    = Column(String(100))
    stripe_subscription_id = Column(String(100))
    hours_json            = Column(Text)   # JSON: {"mon":{"open":"09:00","close":"20:00"},...,"sun":null}


class Call(Base):
    __tablename__ = "calls"

    id           = Column(Integer, primary_key=True, autoincrement=True)
    business_id  = Column(String(100), nullable=False, index=True)
    started_at   = Column(BigInteger)
    duration_sec = Column(Integer)
    transcript   = Column(Text)
    lead_score   = Column(Integer)
    lead_label   = Column(String(20))
    caller_name  = Column(String(200))
    caller_phone = Column(String(30))
    summary      = Column(String(500))
    rating       = Column(Integer)   # 1-5 caller star rating


class Appointment(Base):
    __tablename__ = "appointments"

    id             = Column(Integer, primary_key=True, autoincrement=True)
    business_id    = Column(String(100), nullable=False, index=True)
    call_id        = Column(Integer, nullable=True)   # linked after call ends
    caller_name    = Column(String(200))
    caller_phone   = Column(String(30))
    preferred_time = Column(String(200))
    status         = Column(String(20), default="pending")  # pending | confirmed | cancelled
    notes          = Column(Text)
    created_at     = Column(BigInteger, default=lambda: int(time.time()))


class Contact(Base):
    """Leads submitted via the landing page contact form."""
    __tablename__ = "contacts"

    id         = Column(Integer, primary_key=True, autoincrement=True)
    name       = Column(String(200), nullable=False)
    business   = Column(String(200))
    phone      = Column(String(30))
    email      = Column(String(320))
    message    = Column(Text)
    created_at = Column(BigInteger, default=lambda: int(time.time()))


class Lead(Base):
    __tablename__ = "leads"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    business_id = Column(String(100), nullable=False, index=True)
    call_id     = Column(Integer)
    name        = Column(String(200))
    phone       = Column(String(30))
    interest    = Column(Text)
    score       = Column(Integer)
    created_at  = Column(BigInteger)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id         = Column(Integer, primary_key=True, autoincrement=True)
    email      = Column(String(320), nullable=False, index=True)
    token      = Column(String(100), nullable=False, unique=True)
    expires_at = Column(BigInteger, nullable=False)
    used       = Column(Integer, default=0)


class SessionPreference(Base):
    """Per-call language/voice preferences set by the caller before connecting."""
    __tablename__ = "session_preferences"

    room_name  = Column(String(200), primary_key=True)
    lang       = Column(String(20), default="both")   # urdu | english | both
    voice      = Column(String(20), default="female") # female | male
    created_at = Column(BigInteger, default=lambda: int(time.time()))


# ── Init ──────────────────────────────────────────────────────────────────────

def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    _safe_migrate()
    _seed_demo_business()
    _seed_admin_user()


def _safe_migrate() -> None:
    """Add new columns to existing tables without Alembic."""
    with engine.connect() as conn:
        for sql in [
            "ALTER TABLE businesses ADD COLUMN IF NOT EXISTS male_agent_name VARCHAR(100) DEFAULT 'Ali'",
            "ALTER TABLE businesses ADD COLUMN IF NOT EXISTS hours_json TEXT",
            "ALTER TABLE calls ADD COLUMN IF NOT EXISTS rating INTEGER",
        ]:
            try:
                conn.execute(text(sql))
                conn.commit()
            except Exception:
                conn.rollback()


def _seed_admin_user() -> None:
    """Auto-create or update the admin account from ADMIN_EMAIL / ADMIN_PASSWORD env vars."""
    admin_email    = os.getenv("ADMIN_EMAIL", "").lower().strip()
    admin_password = os.getenv("ADMIN_PASSWORD", "").strip()
    if not admin_email or not admin_password:
        return

    from passlib.context import CryptContext
    _pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == admin_email).first()
        if existing:
            existing.password_hash = _pwd.hash(admin_password)
            existing.plan = "business"
            db.commit()
        else:
            db.add(User(
                name="Admin",
                email=admin_email,
                password_hash=_pwd.hash(admin_password),
                plan="business",
            ))
            db.commit()
    finally:
        db.close()


def _seed_demo_business() -> None:
    db = SessionLocal()
    try:
        if not db.query(Business).filter(Business.id == "city-dental").first():
            db.add(Business(
                id="city-dental",
                name="City Dental Clinic",
                owner_name="Dr. Ahmed Khan",
                owner_email="",
                agent_name="Sara",
                language="both",
                context=(
                    "City Dental Clinic - Gulberg III Lahore.\n"
                    "Services: General dentistry, teeth cleaning Rs.2000, root canal Rs.8000, "
                    "braces from Rs.25000, consultation Rs.500.\n"
                    "Timings: Monday to Saturday 9am to 8pm. Sunday closed.\n"
                    "Doctor: Dr. Ahmed, 15 years experience, FCPS qualified.\n"
                    "Location: 45-B Gulberg III, near MM Alam Road, Lahore.\n"
                    "Payment: Cash and credit cards accepted.\n"
                    "To book: call 0300-1234567 or ask the receptionist for appointment."
                ),
                voice_id="Aaliya-PlayAI",
                created_at=int(time.time()),
            ))
            db.commit()
    finally:
        db.close()


# ── Business helpers ──────────────────────────────────────────────────────────

async def get_business_config(business_id: str) -> dict:
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            biz = db.query(Business).filter(Business.id == "city-dental").first()
        if biz:
            hours_readable, is_open = parse_business_hours(biz.hours_json)
            return {
                "id": biz.id,
                "name": biz.name,
                "agent_name": biz.agent_name or "Sara",
                "male_agent_name": biz.male_agent_name or "Ali",
                "language": biz.language,
                "context": biz.context or "",
                "voice_id": biz.voice_id,
                "hours_json": biz.hours_json or "",
                "hours_readable": hours_readable,
                "is_open_now": is_open,
            }
        return {"id": "demo", "name": "Demo Business", "agent_name": "Sara", "male_agent_name": "Ali", "language": "both", "context": "", "voice_id": "Aaliya", "hours_readable": "", "is_open_now": True}
    finally:
        db.close()


# ── Call recording ────────────────────────────────────────────────────────────

async def save_call_record(
    business_id: str,
    transcript: list,
    started_at: int | None = None,
    duration_sec: int | None = None,
) -> int:
    from ml.lead_scorer import score_lead

    db = SessionLocal()
    try:
        score, label = score_lead(transcript=transcript, duration_sec=duration_sec or 0)
        caller_name = _extract_caller_name(transcript)
        interest_text = _extract_interest(transcript)
        summary = await _generate_call_summary(transcript)

        call = Call(
            business_id=business_id,
            started_at=started_at or int(time.time()),
            duration_sec=duration_sec or 0,
            transcript=json.dumps(transcript, ensure_ascii=False),
            lead_score=score,
            lead_label=label,
            caller_name=caller_name,
            summary=summary,
        )
        db.add(call)
        db.commit()
        db.refresh(call)

        if label in ("HOT", "WARM"):
            db.add(Lead(
                business_id=business_id,
                call_id=call.id,
                name=caller_name,
                interest=interest_text,
                score=score,
                created_at=int(time.time()),
            ))
            db.commit()

        if label == "HOT":
            biz = db.query(Business).filter(Business.id == business_id).first()
            if biz and biz.owner_email:
                from api.email import send_hot_lead_alert
                send_hot_lead_alert(
                    owner_email=biz.owner_email,
                    business_name=biz.name,
                    caller_name=caller_name,
                    interest=interest_text,
                    call_id=call.id,
                    lead_score=score,
                )

        return call.id
    finally:
        db.close()


# ── Usage / limits ────────────────────────────────────────────────────────────

async def check_business_limit(business_id: str) -> tuple[bool, str]:
    """Return (allowed, urdu_error_msg). Demo businesses always allowed."""
    if business_id.endswith("-demo") or business_id == "city-dental":
        return True, ""

    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            return True, ""

        plan = biz.plan or "free"
        now = int(time.time())

        if (biz.plan_reset_at or 0) < now:
            biz.plan_reset_at = now + MONTH_SECONDS
            biz.calls_this_month = 0
            biz.minutes_this_month = 0
            db.commit()

        if plan == "free":
            if (biz.calls_this_month or 0) >= PLAN_CALL_LIMIT:
                return False, "Hamara plan is mahine limit ho gaya. Please upgrade karen."
        elif plan in PLAN_MINUTE_LIMITS:
            limit = PLAN_MINUTE_LIMITS[plan]
            if limit > 0 and (biz.minutes_this_month or 0) >= limit:
                return False, "Hamara plan is mahine limit ho gaya. Please upgrade karen."

        return True, ""
    finally:
        db.close()


async def record_call_usage(business_id: str, duration_sec: int) -> None:
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if biz:
            biz.calls_this_month = (biz.calls_this_month or 0) + 1
            biz.minutes_this_month = (biz.minutes_this_month or 0) + duration_sec
            db.commit()
    finally:
        db.close()


# ── AI Summary ────────────────────────────────────────────────────────────────

async def _generate_call_summary(transcript: list) -> str:
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key or len(transcript) < 2:
        return ""
    lines = []
    for t in transcript[:10]:
        role = "Caller" if t.get("role") == "user" else "Agent"
        lines.append(f"{role}: {t.get('text', '')[:150]}")
    prompt = (
        "Summarize this phone call in exactly 1 short sentence (max 20 words). "
        "Focus on what the caller wanted.\n\n" + "\n".join(lines)
    )
    try:
        from groq import AsyncGroq
        async with AsyncGroq(api_key=api_key) as client:
            resp = await asyncio.wait_for(
                client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[{"role": "user", "content": prompt}],
                    max_tokens=50,
                    temperature=0.1,
                ),
                timeout=8.0,
            )
        return resp.choices[0].message.content.strip()
    except Exception:
        return ""


# ── Business hours ─────────────────────────────────────────────────────────────

_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
_DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
PKT = timezone(timedelta(hours=5))


def parse_business_hours(hours_json: str | None) -> tuple[str, bool]:
    """Returns (human-readable hours string, is_open_now)."""
    if not hours_json:
        return "", True  # No hours set → assume always open
    try:
        hours = json.loads(hours_json)
    except Exception:
        return "", True

    now_pkt = datetime.now(PKT)
    today_key = _DAYS[now_pkt.weekday()]
    today_hours = hours.get(today_key)

    is_open = False
    if today_hours and today_hours.get("open") and today_hours.get("close"):
        open_h, open_m = map(int, today_hours["open"].split(":"))
        close_h, close_m = map(int, today_hours["close"].split(":"))
        open_mins  = open_h * 60 + open_m
        close_mins = close_h * 60 + close_m
        now_mins   = now_pkt.hour * 60 + now_pkt.minute
        is_open = open_mins <= now_mins < close_mins

    lines = []
    for key, name in zip(_DAYS, _DAY_NAMES):
        h = hours.get(key)
        if h and h.get("open") and h.get("close"):
            lines.append(f"{name}: {h['open']} – {h['close']}")
        else:
            lines.append(f"{name}: Closed")
    return "\n".join(lines), is_open


# ── Transcript helpers ────────────────────────────────────────────────────────

def _extract_caller_name(transcript: list) -> str:
    patterns = [
        r"(?:my name is|mera naam|naam hai|I am|main hoon)\s+([A-Za-z؀-ۿ]+)",
    ]
    for turn in transcript:
        if turn.get("role") == "user":
            for pattern in patterns:
                m = re.search(pattern, turn.get("text", ""), re.IGNORECASE)
                if m:
                    return m.group(1)
    return ""


def _extract_interest(transcript: list) -> str:
    keywords = ["appointment", "price", "fee", "service", "timing", "doctor",
                 "chahiye", "price kya hai", "fees", "available"]
    for turn in transcript:
        if turn.get("role") == "user":
            t = turn.get("text", "").lower()
            for kw in keywords:
                if kw in t:
                    return turn.get("text", "")[:120]
    return ""
