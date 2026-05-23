import os
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from api.auth import _decode_token
from database import SessionLocal, Contact

router = APIRouter()

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com")


class ContactForm(BaseModel):
    name: str
    business: str = ""
    phone: str = ""
    email: str = ""
    message: str = ""


@router.post("/contact")
def submit_contact(data: ContactForm):
    if not data.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")

    db = SessionLocal()
    try:
        contact = Contact(
            name=data.name.strip(),
            business=data.business.strip(),
            phone=data.phone.strip(),
            email=data.email.lower().strip(),
            message=data.message.strip(),
            created_at=int(time.time()),
        )
        db.add(contact)
        db.commit()
    finally:
        db.close()

    # Notify admin by email (non-blocking — fire and forget)
    try:
        from api.email import send_contact_notification
        send_contact_notification(
            admin_email=ADMIN_EMAIL,
            name=data.name,
            business=data.business,
            phone=data.phone,
            email=data.email,
            message=data.message,
        )
    except Exception:
        pass

    return {"status": "ok", "message": "Thanks! Muhaddas will be in touch shortly."}


@router.get("/admin/contacts")
def admin_contacts(limit: int = 100, payload: dict = Depends(_decode_token)):
    if payload.get("email") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    db = SessionLocal()
    try:
        contacts = (
            db.query(Contact)
            .order_by(Contact.created_at.desc())
            .limit(min(limit, 200))
            .all()
        )
        return [
            {
                "id":         c.id,
                "name":       c.name,
                "business":   c.business,
                "phone":      c.phone,
                "email":      c.email,
                "message":    c.message,
                "created_at": c.created_at,
            }
            for c in contacts
        ]
    finally:
        db.close()
