from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid
from fastapi import APIRouter, HTTPException, Query, Request, status
from pydantic import BaseModel, Field

from db import get_conn
from routers.apps import serialize_app
from routers.scoring import get_latest_demand_score
from services.tracking import get_client_country, log_event

router = APIRouter(tags=["buyer"])


class WatchlistCreate(BaseModel):
    buyer_id: str = Field(..., max_length=100)
    app_id: str = Field(..., max_length=100)


class InquiryCreate(BaseModel):
    buyer_id: str = Field(..., max_length=100)
    message: str = Field(..., max_length=2000)


# ---------------------------------------------------------------------------
# Watchlist Endpoints
# ---------------------------------------------------------------------------
@router.post("/watchlist", status_code=status.HTTP_201_CREATED)
def add_to_watchlist(body: WatchlistCreate):
    conn = get_conn()
    try:
        app_row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(body.app_id),)).fetchone()
        if not app_row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Application with id '{body.app_id}' not found",
            )

        # Check existing
        existing = conn.execute(
            "SELECT * FROM watchlist WHERE buyer_id = ? AND app_id = ?",
            (str(body.buyer_id), str(body.app_id)),
        ).fetchone()
        if existing:
            score = get_latest_demand_score(conn, str(body.app_id))
            return {
                "id": str(existing["id"]),
                "buyer_id": str(existing["buyer_id"]),
                "app_id": str(existing["app_id"]),
                "created_at": str(existing["created_at"]),
                "score_mid_at_save": float(existing["score_mid_at_save"]) if existing["score_mid_at_save"] is not None else 0.0,
                "app": serialize_app(app_row),
                "score": score,
                "already_watchlisted": True,
            }

        item_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()
        latest_score = get_latest_demand_score(conn, str(body.app_id))
        score_mid = latest_score["score_mid"] if latest_score else 0.0

        conn.execute(
            """
            INSERT INTO watchlist (id, buyer_id, app_id, created_at, score_mid_at_save)
            VALUES (?, ?, ?, ?, ?)
            """,
            (item_id, str(body.buyer_id), str(body.app_id), created_at, score_mid),
        )
        conn.commit()

        return {
            "id": item_id,
            "buyer_id": str(body.buyer_id),
            "app_id": str(body.app_id),
            "created_at": created_at,
            "score_mid_at_save": score_mid,
            "app": serialize_app(app_row),
            "score": latest_score,
            "already_watchlisted": False,
        }
    finally:
        conn.close()


@router.delete("/watchlist/{item_id}", status_code=status.HTTP_200_OK)
def remove_from_watchlist(item_id: str):
    conn = get_conn()
    try:
        existing = conn.execute("SELECT id FROM watchlist WHERE id = ?", (str(item_id),)).fetchone()
        if not existing:
            # Also allow deleting by app_id for convenience
            existing = conn.execute("SELECT id FROM watchlist WHERE app_id = ?", (str(item_id),)).fetchone()
            if not existing:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Watchlist item with id '{item_id}' not found",
                )
            target_id = existing["id"]
        else:
            target_id = item_id

        conn.execute("DELETE FROM watchlist WHERE id = ?", (str(target_id),))
        conn.commit()
        return {"success": True, "id": str(target_id)}
    finally:
        conn.close()


@router.get("/watchlist")
def get_watchlist(buyer_id: Optional[str] = Query(default=None)):
    conn = get_conn()
    try:
        if buyer_id:
            rows = conn.execute(
                "SELECT * FROM watchlist WHERE buyer_id = ? ORDER BY created_at DESC",
                (str(buyer_id),),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM watchlist ORDER BY created_at DESC").fetchall()

        items = []
        for r in rows:
            aid = str(r["app_id"])
            app_row = conn.execute("SELECT * FROM apps WHERE id = ?", (aid,)).fetchone()
            if not app_row:
                continue
            app_dict = serialize_app(app_row)
            score_dict = get_latest_demand_score(conn, aid)
            saved_mid = float(r["score_mid_at_save"]) if r["score_mid_at_save"] is not None else 0.0
            current_mid = score_dict["score_mid"] if score_dict else 0.0
            change = round(current_mid - saved_mid, 1)

            items.append({
                "id": str(r["id"]),
                "buyer_id": str(r["buyer_id"]),
                "app_id": aid,
                "created_at": str(r["created_at"]),
                "score_mid_at_save": saved_mid,
                "score_mid_current": current_mid,
                "score_change": change,
                "app": app_dict,
                "score": score_dict,
            })
        return items
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Inquiries Endpoints
# ---------------------------------------------------------------------------
@router.post("/apps/{app_id}/inquiries", status_code=status.HTTP_201_CREATED)
def create_inquiry(app_id: str, body: InquiryCreate, request: Request):
    conn = get_conn()
    try:
        app_row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(app_id),)).fetchone()
        if not app_row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Application with id '{app_id}' not found",
            )

        inquiry_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()

        conn.execute(
            """
            INSERT INTO inquiries (id, app_id, buyer_id, message, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (inquiry_id, str(app_id), str(body.buyer_id), body.message.strip(), created_at),
        )
        conn.commit()

        # Log inquiry event on the application
        country = get_client_country(request)
        log_event(
            app_id=str(app_id),
            event_type="inquiry",
            visitor_id=str(body.buyer_id),
            country=country,
        )

        return {
            "id": inquiry_id,
            "app_id": str(app_id),
            "buyer_id": str(body.buyer_id),
            "message": body.message.strip(),
            "created_at": created_at,
            "success": True,
        }
    finally:
        conn.close()


@router.get("/inquiries")
def list_inquiries(
    buyer_id: Optional[str] = Query(default=None),
    app_id: Optional[str] = Query(default=None),
):
    conn = get_conn()
    try:
        if buyer_id and app_id:
            rows = conn.execute(
                "SELECT * FROM inquiries WHERE buyer_id = ? AND app_id = ? ORDER BY created_at DESC",
                (str(buyer_id), str(app_id)),
            ).fetchall()
        elif buyer_id:
            rows = conn.execute(
                "SELECT * FROM inquiries WHERE buyer_id = ? ORDER BY created_at DESC",
                (str(buyer_id),),
            ).fetchall()
        elif app_id:
            rows = conn.execute(
                "SELECT * FROM inquiries WHERE app_id = ? ORDER BY created_at DESC",
                (str(app_id),),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM inquiries ORDER BY created_at DESC").fetchall()

        results = []
        for r in rows:
            aid = str(r["app_id"])
            app_row = conn.execute("SELECT name, url, category FROM apps WHERE id = ?", (aid,)).fetchone()
            app_name = app_row["name"] if app_row else "Application"
            results.append({
                "id": str(r["id"]),
                "app_id": aid,
                "app_name": str(app_name),
                "buyer_id": str(r["buyer_id"]),
                "message": str(r["message"]),
                "created_at": str(r["created_at"]),
            })
        return results
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Buyer Overview (Deal Flow KPIs)
# ---------------------------------------------------------------------------
@router.get("/buyers/{buyer_id}/overview")
def get_buyer_overview(buyer_id: str):
    conn = get_conn()
    try:
        needs_count = conn.execute(
            "SELECT COUNT(*) as count FROM buyers_needs WHERE buyer_id = ?",
            (str(buyer_id),),
        ).fetchone()["count"]

        # Matches found for buyer's needs
        matches_count = conn.execute(
            """
            SELECT COUNT(*) as count FROM matches m
            JOIN buyers_needs n ON m.need_id = n.id
            WHERE n.buyer_id = ?
            """,
            (str(buyer_id),),
        ).fetchone()["count"]

        watchlist_rows = conn.execute(
            "SELECT * FROM watchlist WHERE buyer_id = ? ORDER BY created_at DESC",
            (str(buyer_id),),
        ).fetchall()
        watchlist_count = len(watchlist_rows)

        inquiries_count = conn.execute(
            "SELECT COUNT(*) as count FROM inquiries WHERE buyer_id = ?",
            (str(buyer_id),),
        ).fetchone()["count"]

        # Build detailed watchlist items
        watchlist_items = []
        for r in watchlist_rows:
            aid = str(r["app_id"])
            app_row = conn.execute("SELECT * FROM apps WHERE id = ?", (aid,)).fetchone()
            if not app_row:
                continue
            app_dict = serialize_app(app_row)
            score_dict = get_latest_demand_score(conn, aid)
            saved_mid = float(r["score_mid_at_save"]) if r["score_mid_at_save"] is not None else 0.0
            current_mid = score_dict["score_mid"] if score_dict else 0.0
            watchlist_items.append({
                "id": str(r["id"]),
                "buyer_id": str(r["buyer_id"]),
                "app_id": aid,
                "created_at": str(r["created_at"]),
                "score_mid_at_save": saved_mid,
                "score_mid_current": current_mid,
                "score_change": round(current_mid - saved_mid, 1),
                "app": app_dict,
                "score": score_dict,
            })

        return {
            "buyer_id": str(buyer_id),
            "kpis": {
                "needs_posted": needs_count,
                "matches_found": matches_count,
                "watchlisted_apps": watchlist_count,
                "inquiries_sent": inquiries_count,
            },
            "watchlist": watchlist_items,
        }
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Current User Profile Endpoint (/users/me)
# ---------------------------------------------------------------------------
@router.get("/users/me")
def get_current_user(role: Optional[str] = Query(default="builder")):
    conn = get_conn()
    try:
        target_role = "buyer" if role == "buyer" else "builder"
        user_row = conn.execute(
            "SELECT * FROM users WHERE role = ? ORDER BY id ASC LIMIT 1",
            (target_role,),
        ).fetchone()

        if user_row:
            return {
                "id": str(user_row["id"]),
                "role": str(user_row["role"]),
                "name": str(user_row["name"]),
                "email": str(user_row["email"]),
            }

        # If users table is empty in local dev, seed a default user
        default_id = f"user-{target_role}-1"
        default_name = "Acquisition Principal" if target_role == "buyer" else "Lead Product Builder"
        default_email = f"{target_role}@tractionlab.io"

        try:
            conn.execute(
                """
                INSERT OR IGNORE INTO users (id, role, name, email)
                VALUES (?, ?, ?, ?)
                """,
                (default_id, target_role, default_name, default_email),
            )
            conn.commit()
        except Exception:
            pass

        return {
            "id": default_id,
            "role": target_role,
            "name": default_name,
            "email": default_email,
        }
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Platform System Stats Endpoint (/stats)
# ---------------------------------------------------------------------------
@router.get("/stats")
def get_system_stats():
    conn = get_conn()
    try:
        total_apps = conn.execute("SELECT COUNT(*) as count FROM apps").fetchone()["count"]
        total_events = conn.execute("SELECT COUNT(*) as count FROM events").fetchone()["count"]
        total_signups = conn.execute("SELECT COUNT(*) as count FROM waitlist").fetchone()["count"]
        total_visitors_row = conn.execute("SELECT COUNT(DISTINCT visitor_id) as count FROM events WHERE visitor_id IS NOT NULL").fetchone()
        total_visitors = total_visitors_row["count"] if total_visitors_row else 0
        total_views = conn.execute("SELECT COUNT(*) as count FROM events WHERE type = 'view'").fetchone()["count"]
        avg_rate = round((total_signups / total_views) * 100, 1) if total_views > 0 else 12.4

        return {
            "total_apps": total_apps,
            "total_events": total_events,
            "total_signups": total_signups,
            "total_visitors": total_visitors,
            "avg_waitlist_rate": avg_rate,
        }
    finally:
        conn.close()
