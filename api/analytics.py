import os
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text

from api.auth import _decode_token
from database import SessionLocal, Call, Business, PKT

router = APIRouter()


@router.get("/analytics/{business_id}")
def get_analytics(business_id: str, days: int = Query(30, ge=1, le=90), payload: dict = Depends(_decode_token)):
    user_email  = payload.get("email", "").lower()
    admin_email = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com").lower()

    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        if user_email != admin_email and (biz.owner_email or "").lower() != user_email:
            raise HTTPException(status_code=403, detail="Not authorized")

        now = int(time.time())
        from_ts = now - (days * 86400)

        # Calls per day using PostgreSQL date bucketing in PKT (UTC+5)
        rows = db.execute(text("""
            SELECT
                TO_CHAR(
                    (to_timestamp(started_at) AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Karachi',
                    'YYYY-MM-DD'
                ) AS day,
                COUNT(*) AS total,
                SUM(CASE WHEN lead_label = 'HOT'  THEN 1 ELSE 0 END) AS hot,
                SUM(CASE WHEN lead_label = 'WARM' THEN 1 ELSE 0 END) AS warm,
                SUM(CASE WHEN lead_label = 'COLD' THEN 1 ELSE 0 END) AS cold,
                ROUND(AVG(duration_sec)) AS avg_dur
            FROM calls
            WHERE business_id = :biz
              AND started_at  >= :from_ts
            GROUP BY day
            ORDER BY day
        """), {"biz": business_id, "from_ts": from_ts}).fetchall()

        calls_per_day = [
            {
                "date":    r[0],
                "total":   int(r[1]),
                "hot":     int(r[2]),
                "warm":    int(r[3]),
                "cold":    int(r[4]),
                "avg_dur": int(r[5] or 0),
            }
            for r in rows
        ]

        # Aggregate totals
        total_calls = sum(d["total"] for d in calls_per_day)
        total_hot   = sum(d["hot"]   for d in calls_per_day)
        total_warm  = sum(d["warm"]  for d in calls_per_day)
        total_cold  = sum(d["cold"]  for d in calls_per_day)
        avg_dur_all = (
            sum(d["avg_dur"] * d["total"] for d in calls_per_day) // total_calls
            if total_calls else 0
        )
        conversion = round((total_hot + total_warm) / total_calls * 100, 1) if total_calls else 0.0

        # Busiest day of week
        dow_counts = {}
        for d in calls_per_day:
            try:
                dt = datetime.strptime(d["date"], "%Y-%m-%d")
                dow = dt.strftime("%A")
                dow_counts[dow] = dow_counts.get(dow, 0) + d["total"]
            except Exception:
                pass
        busiest_day = max(dow_counts, key=dow_counts.get) if dow_counts else None

        # Week-over-week trend
        mid_ts = now - (7 * 86400)
        this_week = sum(d["total"] for d in calls_per_day if _ts_from_date(d["date"]) >= mid_ts)
        last_week = sum(d["total"] for d in calls_per_day if _ts_from_date(d["date"]) < mid_ts)
        trend_pct = round((this_week - last_week) / max(last_week, 1) * 100, 1)

        # Top interests from transcripts (simple keyword frequency)
        top_interests = _top_interests(db, business_id, from_ts)

        return {
            "business_id":    business_id,
            "business_name":  biz.name,
            "days":           days,
            "calls_per_day":  calls_per_day,
            "totals": {
                "calls":       total_calls,
                "hot":         total_hot,
                "warm":        total_warm,
                "cold":        total_cold,
                "avg_dur_sec": avg_dur_all,
                "conversion":  conversion,
            },
            "busiest_day":  busiest_day,
            "trend_pct":    trend_pct,
            "top_interests": top_interests,
        }
    finally:
        db.close()


def _ts_from_date(date_str: str) -> int:
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        return int(dt.replace(tzinfo=timezone.utc).timestamp())
    except Exception:
        return 0


def _top_interests(db, business_id: str, from_ts: int) -> list[str]:
    KEYWORDS = [
        ("appointment / booking", ["appointment", "book", "schedule", "slot", "appointment chahiye"]),
        ("price / fee inquiry",   ["price", "fee", "charges", "kitna", "cost", "how much", "rate"]),
        ("timings / hours",       ["timing", "hours", "open", "close", "kab", "when", "time"]),
        ("doctor / staff",        ["doctor", "dr.", "dentist", "physician", "staff", "available"]),
        ("location / address",    ["address", "location", "where", "kahan", "directions"]),
        ("services inquiry",      ["service", "treatment", "offer", "kya karte", "what do you"]),
        ("urgent / emergency",    ["urgent", "emergency", "jaldi", "asap", "now", "abhi"]),
    ]
    calls = db.query(Call).filter(
        Call.business_id == business_id,
        Call.started_at >= from_ts,
    ).limit(200).all()

    counts: dict[str, int] = {}
    for call in calls:
        if not call.transcript:
            continue
        import json
        try:
            turns = json.loads(call.transcript)
        except Exception:
            continue
        text = " ".join(t.get("text", "") for t in turns if t.get("role") == "user").lower()
        for label, kws in KEYWORDS:
            if any(kw in text for kw in kws):
                counts[label] = counts.get(label, 0) + 1

    return sorted(counts, key=counts.get, reverse=True)[:5]  # type: ignore[arg-type]
