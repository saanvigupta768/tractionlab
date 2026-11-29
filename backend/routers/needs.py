from datetime import datetime, timezone
import json
from typing import Any, Dict, List, Optional
import uuid
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from db import get_conn
from routers.apps import serialize_app
from routers.scoring import get_latest_demand_score
from scoring.matching import rank_apps_for_need

router = APIRouter(tags=["needs"])


def serialize_need(row: Any) -> Dict[str, Any]:
    return {
        "id": str(row["id"]),
        "buyer_id": str(row["buyer_id"]) if row["buyer_id"] else "",
        "text": str(row["text"]),
        "budget_min": float(row["budget_min"]) if row["budget_min"] is not None else 100000.0,
        "budget_max": float(row["budget_max"]) if row["budget_max"] is not None else 500000.0,
        "category": str(row["category"]) if "category" in row.keys() and row["category"] else "General",
        "created_at": str(row["created_at"]) if "created_at" in row.keys() and row["created_at"] else "",
    }


class NeedCreate(BaseModel):
    buyer_id: Optional[str] = Field(default=None, max_length=100)
    text: str = Field(..., max_length=2000)
    budget_min: Optional[float] = 100000.0
    budget_max: Optional[float] = 500000.0
    category: Optional[str] = Field(default="General", max_length=100)


class NeedPatch(BaseModel):
    text: Optional[str] = Field(default=None, max_length=2000)
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    category: Optional[str] = Field(default=None, max_length=100)


@router.post("/needs", status_code=status.HTTP_201_CREATED)
def create_need(body: NeedCreate):
    conn = get_conn()
    try:
        need_id = str(uuid.uuid4())
        created_at = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO buyers_needs (id, buyer_id, text, budget_min, budget_max, category, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                need_id,
                body.buyer_id or "",
                body.text,
                body.budget_min if body.budget_min is not None else 100000.0,
                body.budget_max if body.budget_max is not None else 500000.0,
                body.category or "General",
                created_at,
            ),
        )
        conn.commit()

        row = conn.execute("SELECT * FROM buyers_needs WHERE id = ?", (need_id,)).fetchone()
        return serialize_need(row)
    finally:
        conn.close()


@router.get("/needs")
def list_needs(buyer_id: Optional[str] = Query(default=None)):
    conn = get_conn()
    try:
        if buyer_id:
            rows = conn.execute(
                "SELECT * FROM buyers_needs WHERE buyer_id = ? ORDER BY created_at DESC",
                (buyer_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM buyers_needs ORDER BY created_at DESC"
            ).fetchall()

        return [serialize_need(r) for r in rows]
    finally:
        conn.close()


@router.get("/needs/{need_id}/matches")
def get_need_matches(need_id: str):
    conn = get_conn()
    try:
        need_row = conn.execute("SELECT * FROM buyers_needs WHERE id = ?", (str(need_id),)).fetchone()
        if not need_row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Need with id '{need_id}' not found",
            )
        need = dict(need_row)

        app_rows = conn.execute(
            """
            SELECT * FROM apps
            WHERE status IN ('scored', 'listed', 'testing')
            ORDER BY created_at DESC
            """
        ).fetchall()

        if not app_rows:
            return []

        app_candidates = []
        app_map: Dict[str, Dict[str, Any]] = {}
        score_map: Dict[str, Optional[Dict[str, Any]]] = {}

        for r in app_rows:
            app_dict = serialize_app(r)
            aid = app_dict["id"]
            app_map[aid] = app_dict
            score_dict = get_latest_demand_score(conn, aid)
            score_map[aid] = score_dict

            text = f"{app_dict['name']} {app_dict['summary']} {' '.join(app_dict['features'])}"
            app_candidates.append({
                "id": aid,
                "text": text,
                "score_mid": score_dict["score_mid"] if score_dict else 0.0,
                "value_mid": score_dict["value_mid"] if score_dict else 0.0,
            })

        ranked = rank_apps_for_need(need, app_candidates)

        results = []
        for m in ranked:
            match_id = str(m.get("id") or uuid.uuid4())
            aid = str(m["app_id"])
            results.append({
                "id": match_id,
                "app_id": aid,
                "need_id": str(need_id),
                "match_score": float(m["match_score"]),
                "similarity": float(m.get("similarity", 0.0)),
                "budget_fit": float(m.get("budget_fit", 0.0)),
                "app": app_map.get(aid),
                "score": score_map.get(aid),
                "created_at": m.get("created_at") or datetime.now(timezone.utc).isoformat(),
            })

        return results
    finally:
        conn.close()


@router.patch("/needs/{need_id}")
def patch_need(need_id: str, body: NeedPatch):
    conn = get_conn()
    try:
        existing = conn.execute("SELECT * FROM buyers_needs WHERE id = ?", (str(need_id),)).fetchone()
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Need with id '{need_id}' not found",
            )

        fields = []
        values = []
        if body.text is not None:
            fields.append("text = ?")
            values.append(body.text)
        if body.budget_min is not None:
            fields.append("budget_min = ?")
            values.append(body.budget_min)
        if body.budget_max is not None:
            fields.append("budget_max = ?")
            values.append(body.budget_max)
        if body.category is not None:
            fields.append("category = ?")
            values.append(body.category)

        if fields:
            values.append(str(need_id))
            sql = f"UPDATE buyers_needs SET {', '.join(fields)} WHERE id = ?"
            conn.execute(sql, tuple(values))
            conn.commit()

        row = conn.execute("SELECT * FROM buyers_needs WHERE id = ?", (str(need_id),)).fetchone()
        return serialize_need(row)
    finally:
        conn.close()


@router.delete("/needs/{need_id}", status_code=status.HTTP_200_OK)
def delete_need(need_id: str):
    conn = get_conn()
    try:
        existing = conn.execute("SELECT id FROM buyers_needs WHERE id = ?", (str(need_id),)).fetchone()
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Need with id '{need_id}' not found",
            )
        conn.execute("DELETE FROM buyers_needs WHERE id = ?", (str(need_id),))
        conn.execute("DELETE FROM matches WHERE need_id = ?", (str(need_id),))
        conn.commit()
        return {"success": True, "id": str(need_id)}
    finally:
        conn.close()
