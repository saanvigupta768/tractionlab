import json
import re
from typing import Optional
import uuid
from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from db import get_conn
from routers.apps import get_app_or_404, serialize_app
from services.tracking import get_client_country, log_event, resolve_and_set_visitor

router = APIRouter(tags=["landing"])

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


class SignupRequest(BaseModel):
    email: str = Field(..., max_length=254)
    visitor_id: Optional[str] = Field(default=None, max_length=100)


class PriceClickRequest(BaseModel):
    visitor_id: Optional[str] = Field(default=None, max_length=100)


@router.get("/l/{app_id}")
def get_landing_data(app_id: str, request: Request, response: Response):
    """
    Returns public landing page JSON data for the React frontend (/l/:appId).
    Sets visitor cookie and logs an immediate view event.
    """
    conn = get_conn()
    try:
        app_dict = serialize_app(get_app_or_404(conn, app_id))

        variant_row = conn.execute(
            """
            SELECT id, content FROM variants
            WHERE app_id = ? AND kind = 'landing'
            ORDER BY rowid DESC
            LIMIT 1
            """,
            (str(app_id),),
        ).fetchone()

        landing_content = None
        variant_id = None
        if variant_row:
            variant_id = str(variant_row["id"])
            if variant_row["content"]:
                try:
                    landing_content = json.loads(variant_row["content"])
                except Exception:
                    pass

        if not landing_content:
            features_list = app_dict.get("features", [])
            feature_objs = [
                {"title": str(f), "description": "Key functional capability"}
                for f in features_list[:3]
            ]
            landing_content = {
                "headline": f"Experience {app_dict['name']}",
                "subheadline": app_dict.get("summary") or "Validate market demand with early access.",
                "benefits": [
                    "Guaranteed early-bird pricing and priority queue access",
                    "Direct feedback channel with the development team",
                    "Exclusive preview features prior to broad marketplace listing",
                ],
                "features": feature_objs or [{"title": "Instant Access", "description": "Priority onboarding"}],
                "cta_text": "Request Early Access",
                "proposed_price": float(app_dict.get("price") or 499.0),
                "price_button_text": "Pre-order Now",
            }
            variant_id = f"var-{app_id}-default"
    finally:
        conn.close()

    visitor_id = resolve_and_set_visitor(request, response)
    country = get_client_country(request)
    log_event(
        app_id=str(app_id),
        event_type="view",
        visitor_id=visitor_id,
        variant_id=variant_id,
        country=country,
    )

    return {
        "app": app_dict,
        "landing": landing_content,
        "variant_id": variant_id,
    }


@router.post("/l/{app_id}/signup")
def post_signup(app_id: str, body: SignupRequest, request: Request, response: Response):
    email = body.email.strip().lower()
    if not email or not EMAIL_REGEX.match(email):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Valid email address is required (e.g. user@example.com)",
        )

    conn = get_conn()
    try:
        get_app_or_404(conn, app_id)

        # Deduplicate repeated signups by (app_id, email)
        existing = conn.execute(
            "SELECT id FROM waitlist WHERE app_id = ? AND email = ?",
            (str(app_id), email),
        ).fetchone()

        if existing:
            return {
                "success": True,
                "already_registered": True,
                "message": "You're already on the waitlist!",
            }

        visitor_id = resolve_and_set_visitor(request, response, body.visitor_id)
        waitlist_id = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO waitlist (id, app_id, visitor_id, email)
            VALUES (?, ?, ?, ?)
            """,
            (waitlist_id, str(app_id), visitor_id, email),
        )
        conn.commit()
    finally:
        conn.close()

    country = get_client_country(request)
    log_event(app_id=str(app_id), event_type="signup", visitor_id=visitor_id, country=country)

    return {
        "success": True,
        "already_registered": False,
        "message": "You're on the waitlist!",
    }


@router.post("/l/{app_id}/price-click")
def post_price_click(app_id: str, body: PriceClickRequest, request: Request, response: Response):
    conn = get_conn()
    try:
        get_app_or_404(conn, app_id)
    finally:
        conn.close()

    visitor_id = resolve_and_set_visitor(request, response, body.visitor_id)
    country = get_client_country(request)
    log_event(app_id=str(app_id), event_type="price_click", visitor_id=visitor_id, country=country)

    return {
        "success": True,
        "message": "This product is not available yet. No payment has been taken.",
    }
