import re
import time

from database import SessionLocal, Lead, Appointment


async def book_appointment(
    caller_name: str,
    caller_phone: str,
    preferred_time: str,
    business_id: str,
) -> str:
    db = SessionLocal()
    try:
        db.add(Appointment(
            business_id=business_id,
            caller_name=caller_name,
            caller_phone=caller_phone,
            preferred_time=preferred_time,
            status="pending",
            created_at=int(time.time()),
        ))
        # Also log as a high-score lead so it shows in the call lead list
        db.add(Lead(
            business_id=business_id,
            name=caller_name,
            phone=caller_phone,
            interest=f"Appointment requested: {preferred_time}",
            score=80,
            created_at=int(time.time()),
        ))
        db.commit()
    finally:
        db.close()
    return f"Appointment booked for {caller_name} at {preferred_time}. Confirmed!"


async def log_lead(
    caller_name: str,
    interest: str,
    business_id: str,
    call_id: int | None = None,
) -> str:
    db = SessionLocal()
    try:
        db.add(Lead(
            business_id=business_id,
            call_id=call_id,
            name=caller_name,
            interest=interest,
            score=50,
            created_at=int(time.time()),
        ))
        db.commit()
    finally:
        db.close()
    return "Lead logged."


async def transfer_call(reason: str) -> str:
    return f"Transferring to human agent. Reason: {reason}"


def extract_phone_number(text: str) -> str | None:
    cleaned = text.replace(" ", "").replace("-", "")
    for pattern in [r"\b0[0-9]{10}\b", r"\b\+92[0-9]{10}\b", r"\b92[0-9]{10}\b"]:
        m = re.search(pattern, cleaned)
        if m:
            return m.group()
    return None
