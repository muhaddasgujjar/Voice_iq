import json
import os
import re
import tempfile
import time

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel

from api.auth import _decode_token, _decode_token_optional
from database import SessionLocal, Business, Call, Lead

router = APIRouter()


def _check_owner(business_id: str, payload: dict, db) -> "Business":
    """Return the Business if the JWT user owns it or is admin. Raise 403/404 otherwise."""
    user_email = payload.get("email", "").lower()
    admin_email = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com").lower()
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    if user_email != admin_email and (biz.owner_email or "").lower() != user_email:
        raise HTTPException(status_code=403, detail="Not authorized")
    return biz


def _soft_auth(business_id: str, payload: "dict | None", db) -> "Business":
    """If a valid token is provided, enforce ownership. If no token, just verify business exists.
    Used for setup-wizard-compatible endpoints where callers may not be logged in yet."""
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    if payload is not None:
        user_email = payload.get("email", "").lower()
        admin_email = os.getenv("ADMIN_EMAIL", "muhaddasbasit260@gmail.com").lower()
        if user_email != admin_email and (biz.owner_email or "").lower() != user_email:
            raise HTTPException(status_code=403, detail="Not authorized")
    return biz


class BusinessCreate(BaseModel):
    name: str
    owner_name: str = ""
    owner_email: str = ""
    agent_name: str = "Sara"
    male_agent_name: str = "Ali"
    language: str = "both"
    context: str = ""
    voice_id: str = "Aaliya"


class BusinessUpdate(BaseModel):
    name: str | None = None
    agent_name: str | None = None
    male_agent_name: str | None = None
    language: str | None = None
    context: str | None = None
    voice_id: str | None = None


def _slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:50]


def _unique_id(base: str, db) -> str:
    if not db.query(Business).filter(Business.id == base).first():
        return base
    counter = 2
    while db.query(Business).filter(Business.id == f"{base}-{counter}").first():
        counter += 1
    return f"{base}-{counter}"


@router.get("/businesses")
def list_businesses():
    db = SessionLocal()
    try:
        businesses = db.query(Business).order_by(Business.created_at.desc()).all()
        return [
            {
                "id": b.id,
                "name": b.name,
                "agent_name": b.agent_name,
                "language": b.language,
                "voice_id": b.voice_id,
                "created_at": b.created_at,
            }
            for b in businesses
        ]
    finally:
        db.close()


@router.post("/business/create")
def create_business(data: BusinessCreate):
    db = SessionLocal()
    try:
        business_id = _unique_id(_slugify(data.name), db)
        db.add(Business(
            id=business_id,
            name=data.name,
            owner_name=data.owner_name or None,
            owner_email=data.owner_email.lower().strip() or None,
            agent_name=data.agent_name,
            male_agent_name=data.male_agent_name,
            language=data.language,
            context=data.context,
            voice_id=data.voice_id,
            created_at=int(time.time()),
        ))
        db.commit()
        return {"business_id": business_id, "name": data.name}
    finally:
        db.close()


@router.get("/business/mine")
def my_businesses(payload: dict = Depends(_decode_token)):
    """Return businesses owned by the authenticated user."""
    db = SessionLocal()
    try:
        email = payload.get("email", "").lower().strip()
        businesses = (
            db.query(Business)
            .filter(Business.owner_email == email)
            .order_by(Business.created_at.desc())
            .all()
        )
        return [
            {
                "id": b.id,
                "name": b.name,
                "agent_name": b.agent_name or "Sara",
                "language": b.language,
                "context": b.context or "",
            }
            for b in businesses
        ]
    finally:
        db.close()


@router.get("/business/{business_id}")
def get_business(business_id: str):
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        return {
            "id": biz.id,
            "name": biz.name,
            "agent_name": biz.agent_name or "Sara",
            "male_agent_name": biz.male_agent_name or "Ali",
            "language": biz.language,
            "context": biz.context,
            "voice_id": biz.voice_id,
        }
    finally:
        db.close()


@router.put("/business/{business_id}")
def update_business(business_id: str, data: BusinessUpdate, payload: dict = Depends(_decode_token)):
    db = SessionLocal()
    try:
        biz = _check_owner(business_id, payload, db)
        for field in ("name", "agent_name", "male_agent_name", "language", "context", "voice_id"):
            val = getattr(data, field)
            if val is not None:
                setattr(biz, field, val)
        db.commit()
        return {"status": "updated"}
    finally:
        db.close()


@router.delete("/business/{business_id}/data")
def delete_business_data(business_id: str, payload: dict = Depends(_decode_token)):
    db = SessionLocal()
    try:
        _check_owner(business_id, payload, db)
        db.query(Call).filter(Call.business_id == business_id).delete()
        db.query(Lead).filter(Lead.business_id == business_id).delete()
        db.commit()
        return {"status": "deleted"}
    finally:
        db.close()


@router.post("/business/{business_id}/preview")
async def preview_agent_response(business_id: str, body: dict, payload: "dict | None" = Depends(_decode_token_optional)):
    """Test how Sara will respond to a specific caller query."""
    query = (body.get("query") or "").strip()
    if not query:
        raise HTTPException(status_code=400, detail="query is required")

    db = SessionLocal()
    try:
        biz = _soft_auth(business_id, payload, db)
        context  = biz.context or ""
        agent    = biz.agent_name or "Sara"
        biz_name = biz.name
    finally:
        db.close()

    from rag.pipeline import retrieve_context
    rag_ctx = retrieve_context(query=query, business_id=business_id, k=2)

    system = (
        f"You are {agent}, the AI receptionist for {biz_name}.\n\n"
        f"BUSINESS INFORMATION:\n{context}\n"
        + (f"\nADDITIONAL CONTEXT:\n{rag_ctx}\n" if rag_ctx else "")
        + "\nRULES: Keep replies SHORT — max 2 sentences. Never invent information."
    )

    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured")

    try:
        from groq import AsyncGroq
        async with AsyncGroq(api_key=api_key) as client:
            resp = await client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": query},
                ],
                max_tokens=120,
                temperature=0.3,
            )
        return {
            "query": query,
            "agent_name": agent,
            "agent_response": resp.choices[0].message.content.strip(),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Preview failed: {exc}")


@router.get("/business/{business_id}/hours")
def get_hours(business_id: str):
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        try:
            hours = json.loads(biz.hours_json) if biz.hours_json else {}
        except Exception:
            hours = {}
        return {"hours": hours}
    finally:
        db.close()


@router.put("/business/{business_id}/hours")
def update_hours(business_id: str, body: dict, payload: "dict | None" = Depends(_decode_token_optional)):
    hours = body.get("hours", {})
    valid_days = {"mon", "tue", "wed", "thu", "fri", "sat", "sun"}
    if not isinstance(hours, dict):
        raise HTTPException(status_code=400, detail="hours must be an object")
    for day, val in hours.items():
        if day not in valid_days:
            raise HTTPException(status_code=400, detail=f"Unknown day: {day}")
        if val is not None and (not isinstance(val, dict) or "open" not in val or "close" not in val):
            raise HTTPException(status_code=400, detail=f"Day {day} must have open/close or null")

    db = SessionLocal()
    try:
        biz = _soft_auth(business_id, payload, db)
        biz.hours_json = json.dumps(hours)
        db.commit()
        return {"status": "updated", "hours": hours}
    finally:
        db.close()


@router.delete("/business/{business_id}/documents")
def clear_rag_documents(business_id: str, payload: "dict | None" = Depends(_decode_token_optional)):
    """Delete all indexed RAG documents for this business."""
    db = SessionLocal()
    try:
        _soft_auth(business_id, payload, db)
    finally:
        db.close()
    from rag.pipeline import _get_client, _collection_name
    try:
        client = _get_client()
        client.delete_collection(_collection_name(business_id))
        return {"status": "cleared"}
    except Exception as exc:
        return {"status": "not_found", "detail": str(exc)}


@router.get("/business/{business_id}/documents")
def list_rag_documents(business_id: str):
    """Return count of indexed chunks for this business."""
    from rag.pipeline import _get_client, _collection_name
    try:
        client = _get_client()
        col = client.get_collection(_collection_name(business_id))
        return {"chunks_indexed": col.count()}
    except Exception:
        return {"chunks_indexed": 0}


@router.post("/business/{business_id}/upload")
async def upload_document(business_id: str, file: UploadFile = File(...), payload: "dict | None" = Depends(_decode_token_optional)):
    from rag.pipeline import ingest_file

    db = SessionLocal()
    try:
        _soft_auth(business_id, payload, db)
    finally:
        db.close()

    filename = file.filename or "upload.txt"
    suffix = "." + filename.rsplit(".", 1)[-1] if "." in filename else ".txt"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        chunks = ingest_file(business_id, tmp_path)
        return {"status": "ok", "chunks_indexed": chunks}
    finally:
        os.unlink(tmp_path)
