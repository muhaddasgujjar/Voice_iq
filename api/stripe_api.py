import os

import stripe
from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel

from database import Business, PLAN_CALL_LIMIT, PLAN_MINUTE_LIMITS, SessionLocal

router = APIRouter()


def _stripe():
    key = os.getenv("STRIPE_SECRET_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="Stripe not configured")
    stripe.api_key = key
    return stripe


def _price_to_plan() -> dict:
    return {
        os.getenv("STRIPE_PRICE_STARTER", ""): "starter",
        os.getenv("STRIPE_PRICE_GROWTH", ""): "growth",
        os.getenv("STRIPE_PRICE_BUSINESS", ""): "business",
    }


# ─── Billing info ────────────────────────────────────────────────────────────

@router.get("/stripe/billing/{business_id}")
def get_billing(business_id: str):
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")
        plan = biz.plan or "free"
        if plan == "free":
            limit_label = f"{PLAN_CALL_LIMIT} calls/month"
            used_label = f"{biz.calls_this_month or 0} calls"
        elif plan in PLAN_MINUTE_LIMITS:
            lim = PLAN_MINUTE_LIMITS[plan]
            limit_label = "Unlimited" if lim < 0 else f"{lim // 60} min/month"
            used_label = f"{round((biz.minutes_this_month or 0) / 60, 1)} min"
        else:
            limit_label = "—"
            used_label = "—"
        return {
            "plan": plan,
            "calls_this_month": biz.calls_this_month or 0,
            "minutes_this_month_sec": biz.minutes_this_month or 0,
            "limit_label": limit_label,
            "used_label": used_label,
            "has_stripe": bool(biz.stripe_customer_id),
        }
    finally:
        db.close()


@router.get("/stripe/plans")
def get_plans():
    return {
        "plans": [
            {"id": "starter",  "name": "Starter",  "price_usd": 29,  "limit": "100 min/month",
             "price_id": os.getenv("STRIPE_PRICE_STARTER", "")},
            {"id": "growth",   "name": "Growth",   "price_usd": 99,  "limit": "500 min/month",
             "price_id": os.getenv("STRIPE_PRICE_GROWTH", "")},
            {"id": "business", "name": "Business", "price_usd": 249, "limit": "Unlimited",
             "price_id": os.getenv("STRIPE_PRICE_BUSINESS", "")},
        ]
    }


# ─── Subscription creation ────────────────────────────────────────────────────

class SubscribeRequest(BaseModel):
    business_id: str
    price_id: str
    payment_method_id: str
    email: str


@router.post("/stripe/subscribe")
async def create_subscription(data: SubscribeRequest):
    s = _stripe()
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(Business.id == data.business_id).first()
        if not biz:
            raise HTTPException(status_code=404, detail="Business not found")

        if not biz.stripe_customer_id:
            customer = s.Customer.create(
                email=data.email,
                metadata={"business_id": data.business_id},
            )
            biz.stripe_customer_id = customer.id
            db.commit()

        s.PaymentMethod.attach(data.payment_method_id, customer=biz.stripe_customer_id)
        s.Customer.modify(
            biz.stripe_customer_id,
            invoice_settings={"default_payment_method": data.payment_method_id},
        )

        sub = s.Subscription.create(
            customer=biz.stripe_customer_id,
            items=[{"price": data.price_id}],
            expand=["latest_invoice.payment_intent"],
        )
        plan = _price_to_plan().get(data.price_id, "starter")
        biz.stripe_subscription_id = sub.id
        biz.plan = plan
        db.commit()

        return {"subscription_id": sub.id, "status": sub.status, "plan": plan}
    finally:
        db.close()


# ─── Stripe webhook ───────────────────────────────────────────────────────────

@router.post("/stripe/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None, alias="stripe-signature"),
):
    s = _stripe()
    webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET")
    if not webhook_secret:
        raise HTTPException(status_code=500, detail="Stripe webhook secret not configured")

    payload = await request.body()
    try:
        event = s.Webhook.construct_event(payload, stripe_signature, webhook_secret)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Webhook error: {exc}")

    et = event["type"]
    if et in ("customer.subscription.created", "customer.subscription.updated"):
        _handle_subscription_change(event["data"]["object"])
    elif et == "customer.subscription.deleted":
        _handle_subscription_deleted(event["data"]["object"]["customer"])
    elif et == "invoice.payment_failed":
        _handle_payment_failed(event["data"]["object"]["customer"])

    return {"status": "ok"}


def _handle_subscription_change(sub: dict) -> None:
    if sub.get("status") != "active":
        return
    price_id = sub["items"]["data"][0]["price"]["id"]
    plan = _price_to_plan().get(price_id, "starter")
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(
            Business.stripe_customer_id == sub["customer"]
        ).first()
        if biz:
            biz.plan = plan
            biz.stripe_subscription_id = sub["id"]
            db.commit()
    finally:
        db.close()


def _handle_subscription_deleted(customer_id: str) -> None:
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(
            Business.stripe_customer_id == customer_id
        ).first()
        if biz:
            biz.plan = "free"
            biz.stripe_subscription_id = None
            db.commit()
    finally:
        db.close()


def _handle_payment_failed(customer_id: str) -> None:
    db = SessionLocal()
    try:
        biz = db.query(Business).filter(
            Business.stripe_customer_id == customer_id
        ).first()
        if biz:
            biz.plan = "free"
            db.commit()
    finally:
        db.close()
