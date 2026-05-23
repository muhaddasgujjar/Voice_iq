import asyncio
import json
import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.auth import router as auth_router
from api.calls import router as calls_router
from api.businesses import router as businesses_router
from api.leads import router as leads_router
from api.session import router as session_router
from api.stripe_api import router as stripe_router
from api.admin import router as admin_router
from api.appointments import router as appointments_router
from api.analytics import router as analytics_router
from api.contact import router as contact_router
from database import init_db

PKT = timezone(timedelta(hours=5))

app = FastAPI(title="VoiceIQ API", version="1.0.0")

_cors_raw = os.getenv("CORS_ORIGINS", "")
_cors_origins = [o.strip() for o in _cors_raw.split(",") if o.strip()] if _cors_raw else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=bool(_cors_raw),  # only True when explicit origins are set
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router,         prefix="/api")
app.include_router(calls_router,        prefix="/api")
app.include_router(businesses_router,   prefix="/api")
app.include_router(leads_router,        prefix="/api")
app.include_router(session_router,      prefix="/api")
app.include_router(stripe_router,       prefix="/api")
app.include_router(admin_router,        prefix="/api")
app.include_router(appointments_router, prefix="/api")
app.include_router(analytics_router,    prefix="/api")
app.include_router(contact_router,      prefix="/api")


@app.on_event("startup")
async def startup():
    init_db()
    asyncio.create_task(_daily_digest_loop())


@app.get("/health")
def health():
    return {"status": "ok"}


# ── Daily digest background task ─────────────────────────────────────────────

async def _daily_digest_loop() -> None:
    """Fire at 9:00 AM PKT every day."""
    while True:
        now = datetime.now(PKT)
        target = now.replace(hour=9, minute=0, second=0, microsecond=0)
        if now.hour >= 9:
            target += timedelta(days=1)
        wait = (target - now).total_seconds()
        await asyncio.sleep(max(wait, 60))
        try:
            await _send_all_digests()
        except Exception:
            pass


async def _send_all_digests() -> None:
    from database import SessionLocal, Business, Call
    from api.email import send_daily_digest

    yesterday_end   = int(datetime.now(PKT).replace(hour=0, minute=0, second=0, microsecond=0).timestamp())
    yesterday_start = yesterday_end - 86400

    db = SessionLocal()
    try:
        businesses = (
            db.query(Business)
            .filter(Business.owner_email.isnot(None), Business.owner_email != "")
            .all()
        )
        for biz in businesses:
            calls = (
                db.query(Call)
                .filter(
                    Call.business_id == biz.id,
                    Call.started_at >= yesterday_start,
                    Call.started_at < yesterday_end,
                )
                .order_by(Call.lead_score.desc().nullslast())
                .limit(50)
                .all()
            )
            if not calls:
                continue
            hot  = sum(1 for c in calls if c.lead_label == "HOT")
            warm = sum(1 for c in calls if c.lead_label == "WARM")
            cold = sum(1 for c in calls if c.lead_label == "COLD")
            top_leads = [
                {"name": c.caller_name, "label": c.lead_label, "score": c.lead_score}
                for c in calls if c.lead_label in ("HOT", "WARM")
            ][:5]
            send_daily_digest(
                owner_email=biz.owner_email,
                business_name=biz.name,
                total_calls=len(calls),
                hot=hot, warm=warm, cold=cold,
                top_leads=top_leads,
            )
    finally:
        db.close()
