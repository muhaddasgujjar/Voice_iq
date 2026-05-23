"""
Platform admin API — accessible ONLY to the configured ADMIN_EMAIL.
Every endpoint requires a valid JWT whose email matches ADMIN_EMAIL.
"""
import os

from fastapi import APIRouter, Depends, HTTPException
from database import SessionLocal, User, Business, Call, Lead
from api.auth import _decode_token

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com")
router = APIRouter()


def _require_admin(payload: dict = Depends(_decode_token)) -> dict:
    if payload.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Platform admin access only")
    return payload


@router.get("/admin/overview")
def admin_overview(_ = Depends(_require_admin)):
    db = SessionLocal()
    try:
        total_businesses = db.query(Business).count()
        total_users      = db.query(User).count()
        total_calls      = db.query(Call).count()
        hot_leads        = db.query(Call).filter(Call.lead_label == "HOT").count()
        warm_leads       = db.query(Call).filter(Call.lead_label == "WARM").count()
        recent_calls     = db.query(Call).order_by(Call.started_at.desc()).limit(5).all()
        return {
            "total_businesses": total_businesses,
            "total_users":      total_users,
            "total_calls":      total_calls,
            "hot_leads":        hot_leads,
            "warm_leads":       warm_leads,
            "recent_activity": [
                {
                    "business_id":  c.business_id,
                    "started_at":   c.started_at,
                    "lead_label":   c.lead_label,
                    "caller_name":  c.caller_name,
                    "duration_sec": c.duration_sec,
                }
                for c in recent_calls
            ],
        }
    finally:
        db.close()


@router.get("/admin/businesses")
def admin_businesses(_ = Depends(_require_admin)):
    db = SessionLocal()
    try:
        businesses = db.query(Business).order_by(Business.created_at.desc()).all()
        result = []
        for b in businesses:
            total_calls = db.query(Call).filter(Call.business_id == b.id).count()
            hot_count   = db.query(Call).filter(Call.business_id == b.id, Call.lead_label == "HOT").count()
            result.append({
                "id":               b.id,
                "name":             b.name,
                "owner_name":       b.owner_name,
                "owner_email":      b.owner_email,
                "agent_name":       b.agent_name,
                "language":         b.language,
                "plan":             b.plan or "free",
                "calls_this_month": b.calls_this_month or 0,
                "total_calls":      total_calls,
                "hot_leads":        hot_count,
                "created_at":       b.created_at,
            })
        return result
    finally:
        db.close()


@router.get("/admin/users")
def admin_users(_ = Depends(_require_admin)):
    db = SessionLocal()
    try:
        users = db.query(User).order_by(User.created_at.desc()).all()
        return [
            {
                "id":         u.id,
                "name":       u.name,
                "email":      u.email,
                "plan":       u.plan,
                "created_at": u.created_at,
            }
            for u in users
        ]
    finally:
        db.close()


@router.get("/admin/calls")
def admin_calls(limit: int = 100, _ = Depends(_require_admin)):
    db = SessionLocal()
    try:
        calls = (
            db.query(Call)
            .order_by(Call.started_at.desc())
            .limit(min(limit, 200))
            .all()
        )
        return [
            {
                "id":           c.id,
                "business_id":  c.business_id,
                "started_at":   c.started_at,
                "duration_sec": c.duration_sec,
                "lead_label":   c.lead_label,
                "lead_score":   c.lead_score,
                "caller_name":  c.caller_name,
            }
            for c in calls
        ]
    finally:
        db.close()


@router.delete("/admin/business/{business_id}")
def admin_delete_business(business_id: str, _ = Depends(_require_admin)):
    if business_id == "city-dental":
        raise HTTPException(status_code=400, detail="Demo business cannot be deleted")
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        db.query(Call).filter(Call.business_id == business_id).delete()
        db.query(Lead).filter(Lead.business_id == business_id).delete()
        db.delete(biz)
        db.commit()
        return {"status": "deleted", "id": business_id}
    finally:
        db.close()


@router.patch("/admin/business/{business_id}/plan")
def admin_set_plan(business_id: str, body: dict, _ = Depends(_require_admin)):
    plan = body.get("plan", "free")
    if plan not in ("free", "starter", "growth", "business"):
        raise HTTPException(status_code=400, detail="Invalid plan")
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        biz.plan = plan
        db.commit()
        return {"status": "updated", "plan": plan}
    finally:
        db.close()
