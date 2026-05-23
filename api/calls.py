import csv
import io
import json
import os

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse

from api.auth import _decode_token
from database import SessionLocal, Business, Call, Lead
from ml.lead_scorer import score_lead

router = APIRouter()


@router.get("/calls")
def list_calls(
    business_id: str = Query(...),
    label: str = Query(None),       # HOT | WARM | COLD
    from_ts: int = Query(None),     # unix timestamp
    to_ts: int = Query(None),       # unix timestamp
    q: str = Query(None),           # search caller_name
    limit: int = Query(100),
    payload: dict = Depends(_decode_token),
):
    # Verify ownership (admin can access any business)
    user_email  = payload.get("email", "").lower()
    admin_email = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com").lower()
    if user_email != admin_email:
        _db_check = SessionLocal()
        try:
            biz = _db_check.query(Business).filter(Business.id == business_id).first()
            if not biz:
                raise HTTPException(status_code=404, detail="Business not found")
            if (biz.owner_email or "").lower() != user_email:
                raise HTTPException(status_code=403, detail="Not authorized")
        finally:
            _db_check.close()

    db = SessionLocal()
    try:
        query = db.query(Call).filter(Call.business_id == business_id)
        if label and label in ("HOT", "WARM", "COLD"):
            query = query.filter(Call.lead_label == label)
        if from_ts:
            query = query.filter(Call.started_at >= from_ts)
        if to_ts:
            query = query.filter(Call.started_at <= to_ts)
        if q:
            query = query.filter(Call.caller_name.ilike(f"%{q}%"))
        calls = (
            query
            .order_by(Call.lead_score.desc().nullslast(), Call.started_at.desc())
            .limit(min(limit, 500))
            .all()
        )
        return [_call_to_dict(c) for c in calls]
    finally:
        db.close()


@router.get("/calls/export/csv")
def export_leads_csv(business_id: str = Query(...), payload: dict = Depends(_decode_token)):
    import datetime as dt
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        user_email  = payload.get("email", "").lower()
        admin_email = os.getenv("ADMIN_EMAIL", "").lower()
        if (biz.owner_email or "").lower() != user_email and user_email != admin_email:
            raise HTTPException(status_code=403, detail="Not authorized")

        calls = (
            db.query(Call)
            .filter(Call.business_id == business_id)
            .order_by(Call.lead_score.desc().nullslast(), Call.started_at.desc())
            .all()
        )
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            "call_id", "caller_name", "date_time", "duration_sec",
            "lead_label", "lead_score", "rating", "summary",
        ])
        for c in calls:
            ts = ""
            if c.started_at:
                ts = dt.datetime.utcfromtimestamp(c.started_at).strftime("%Y-%m-%d %H:%M")
            writer.writerow([
                c.id,
                c.caller_name or "",
                ts,
                c.duration_sec or 0,
                c.lead_label or "",
                c.lead_score or "",
                c.rating or "",
                c.summary or "",
            ])
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=leads_{business_id}.csv"},
        )
    finally:
        db.close()


@router.get("/calls/{call_id}")
def get_call(call_id: int):
    db = SessionLocal()
    try:
        call = db.query(Call).filter(Call.id == call_id).first()
        if not call:
            raise HTTPException(status_code=404, detail="Call not found")
        return _call_to_dict(call, include_transcript=True)
    finally:
        db.close()


@router.post("/leads/{call_id}/score")
def rescore_call(call_id: int):
    db = SessionLocal()
    try:
        call = db.query(Call).filter(Call.id == call_id).first()
        if not call:
            raise HTTPException(status_code=404, detail="Call not found")
        transcript = json.loads(call.transcript or "[]")
        score, label = score_lead(transcript=transcript, duration_sec=call.duration_sec or 0)
        call.lead_score = score
        call.lead_label = label
        db.commit()
        return {"call_id": call_id, "score": score, "label": label}
    finally:
        db.close()


@router.post("/calls/{call_id}/rating")
def rate_call(call_id: int, body: dict):
    rating = body.get("rating")
    if not isinstance(rating, int) or rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="rating must be 1-5")
    db = SessionLocal()
    try:
        call = db.query(Call).filter(Call.id == call_id).first()
        if not call:
            raise HTTPException(status_code=404, detail="Call not found")
        call.rating = rating
        db.commit()
        return {"call_id": call_id, "rating": rating}
    finally:
        db.close()


def _call_to_dict(call: Call, include_transcript: bool = False) -> dict:
    d = {
        "id": call.id,
        "business_id": call.business_id,
        "started_at": call.started_at,
        "duration_sec": call.duration_sec,
        "lead_score": call.lead_score,
        "lead_label": call.lead_label,
        "caller_name": call.caller_name,
        "summary": call.summary,
        "rating": call.rating,
    }
    if include_transcript:
        d["transcript"] = json.loads(call.transcript or "[]")
    return d
