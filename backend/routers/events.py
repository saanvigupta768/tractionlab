import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from db import get_conn
from routers.apps import get_app_or_404
from services.tracking import get_client_country, log_event, resolve_and_set_visitor

router = APIRouter(tags=["events"])

ALLOWED_EVENT_TYPES = {"view", "signup", "ad_click", "price_click", "reply", "inquiry"}


class EventCreate(BaseModel):
    app_id: str = Field(..., max_length=100)
    variant_id: Optional[str] = Field(default=None, max_length=100)
    type: str = Field(..., max_length=50)
    visitor_id: Optional[str] = Field(default=None, max_length=100)
    country: Optional[str] = Field(default=None, max_length=10)


@router.post("/events", status_code=status.HTTP_201_CREATED)
def record_event(body: EventCreate, request: Request, response: Response):
    if body.type not in ALLOWED_EVENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid event type '{body.type}'. Allowed types: {sorted(ALLOWED_EVENT_TYPES)}",
        )

    conn = get_conn()
    try:
        get_app_or_404(conn, body.app_id)
    finally:
        conn.close()

    visitor_id = resolve_and_set_visitor(request, response, body.visitor_id)
    country = body.country or get_client_country(request)
    event_id = log_event(
        app_id=str(body.app_id),
        event_type=body.type,
        visitor_id=visitor_id,
        variant_id=body.variant_id,
        country=country,
    )

    return {
        "success": True,
        "id": event_id,
    }
