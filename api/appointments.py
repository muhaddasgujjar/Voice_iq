import time

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from database import SessionLocal, Appointment, Business

router = APIRouter()


class StatusUpdate(BaseModel):
    status: str   # pending | confirmed | cancelled
    notes: str = ""


@router.get("/appointments")
def list_appointments(
    business_id: str = Query(...),
    status: str = Query(None),
    limit: int = Query(100),
):
    db = SessionLocal()
    try:
        q = db.query(Appointment).filter(Appointment.business_id == business_id)
        if status and status in ("pending", "confirmed", "cancelled"):
            q = q.filter(Appointment.status == status)
        appts = q.order_by(Appointment.created_at.desc()).limit(min(limit, 200)).all()
        return [_appt_to_dict(a) for a in appts]
    finally:
        db.close()


@router.get("/appointments/{appt_id}")
def get_appointment(appt_id: int):
    db = SessionLocal()
    try:
        a = db.query(Appointment).filter(Appointment.id == appt_id).first()
        if not a:
            raise HTTPException(status_code=404, detail="Appointment not found")
        return _appt_to_dict(a)
    finally:
        db.close()


@router.put("/appointments/{appt_id}/status")
def update_appointment_status(appt_id: int, data: StatusUpdate):
    if data.status not in ("pending", "confirmed", "cancelled"):
        raise HTTPException(status_code=400, detail="Invalid status")
    db = SessionLocal()
    try:
        a = db.query(Appointment).filter(Appointment.id == appt_id).first()
        if not a:
            raise HTTPException(status_code=404, detail="Appointment not found")
        a.status = data.status
        if data.notes:
            a.notes = data.notes
        db.commit()
        return _appt_to_dict(a)
    finally:
        db.close()


@router.delete("/appointments/{appt_id}")
def delete_appointment(appt_id: int):
    db = SessionLocal()
    try:
        a = db.query(Appointment).filter(Appointment.id == appt_id).first()
        if not a:
            raise HTTPException(status_code=404, detail="Appointment not found")
        db.delete(a)
        db.commit()
        return {"status": "deleted"}
    finally:
        db.close()


@router.get("/appointments/stats/{business_id}")
def appointment_stats(business_id: str):
    db = SessionLocal()
    try:
        total     = db.query(Appointment).filter(Appointment.business_id == business_id).count()
        pending   = db.query(Appointment).filter(Appointment.business_id == business_id, Appointment.status == "pending").count()
        confirmed = db.query(Appointment).filter(Appointment.business_id == business_id, Appointment.status == "confirmed").count()
        cancelled = db.query(Appointment).filter(Appointment.business_id == business_id, Appointment.status == "cancelled").count()
        return {"total": total, "pending": pending, "confirmed": confirmed, "cancelled": cancelled}
    finally:
        db.close()


def _appt_to_dict(a: Appointment) -> dict:
    return {
        "id": a.id,
        "business_id": a.business_id,
        "call_id": a.call_id,
        "caller_name": a.caller_name,
        "caller_phone": a.caller_phone,
        "preferred_time": a.preferred_time,
        "status": a.status,
        "notes": a.notes,
        "created_at": a.created_at,
    }
