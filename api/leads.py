from fastapi import APIRouter, Query

from database import SessionLocal, Lead

router = APIRouter()


@router.get("/leads")
def list_leads(business_id: str = Query(...)):
    db = SessionLocal()
    try:
        leads = (
            db.query(Lead)
            .filter(Lead.business_id == business_id)
            .order_by(Lead.score.desc())
            .all()
        )
        return [
            {
                "id": l.id,
                "call_id": l.call_id,
                "name": l.name,
                "interest": l.interest,
                "score": l.score,
                "created_at": l.created_at,
            }
            for l in leads
        ]
    finally:
        db.close()
