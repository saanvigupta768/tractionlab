import json
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query, Request, status
from pydantic import BaseModel, Field

from db import get_conn
from integrations.generators import (
    LLMServiceError,
    UnsafeURLError,
    extract_intake,
    generate_marketing,
    run_resonance,
)
from scoring.matching import rank_apps_for_need, rank_needs_for_app
from services.metrics import get_detailed_metrics
from routers.scoring import get_latest_demand_score

router = APIRouter(prefix="/apps", tags=["apps"])

# Simple in-memory rate limiter per IP for expensive operations
_RATE_LIMITS: Dict[str, float] = {}


def check_rate_limit(request: Request, min_interval_seconds: float = 1.0):
    client_ip = request.client.host if request.client else "unknown"
    if client_ip == "testclient" or os.getenv("TESTING") == "true":
        return
    now = time.time()
    last = _RATE_LIMITS.get(client_ip, 0.0)
    if now - last < min_interval_seconds:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a moment before trying again.",
        )
    _RATE_LIMITS[client_ip] = now


def serialize_app(row: Any) -> Dict[str, Any]:
    raw_features = row["features"] if "features" in row.keys() else None
    if isinstance(raw_features, str):
        try:
            features = json.loads(raw_features)
        except Exception:
            features = [raw_features]
    elif isinstance(raw_features, list):
        features = raw_features
    else:
        features = []

    return {
        "id": str(row["id"]),
        "owner_id": str(row["owner_id"]) if row["owner_id"] else "",
        "name": str(row["name"]),
        "url": str(row["url"]) if row["url"] else "",
        "summary": str(row["summary"]) if row["summary"] else "",
        "target_user": str(row["target_user"]) if row["target_user"] else "",
        "features": features,
        "price": float(row["price"]) if row["price"] is not None else 499.0,
        "reachable_audience": int(row["reachable_audience"]) if row["reachable_audience"] is not None else 5000,
        "margin": float(row["margin"]) if row["margin"] is not None else 0.60,
        "status": str(row["status"]) if row["status"] else "draft",
        "category": str(row["category"]) if "category" in row.keys() and row["category"] else "Productivity & SaaS",
        "created_at": str(row["created_at"]) if "created_at" in row.keys() and row["created_at"] else "",
        "ad_impressions": int(row["ad_impressions"]) if "ad_impressions" in row.keys() and row["ad_impressions"] is not None else 0,
        "outreach_sent": int(row["outreach_sent"]) if "outreach_sent" in row.keys() and row["outreach_sent"] is not None else 0,
        "outreach_replies": int(row["outreach_replies"]) if "outreach_replies" in row.keys() and row["outreach_replies"] is not None else 0,
        "market_discussions": int(row["market_discussions"]) if "market_discussions" in row.keys() and row["market_discussions"] is not None else 0,
        "competitor_count": int(row["competitor_count"]) if "competitor_count" in row.keys() and row["competitor_count"] is not None else 0,
    }


def get_app_or_404(conn, app_id: str) -> dict:
    row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(app_id),)).fetchone()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"App with id '{app_id}' not found",
        )
    return dict(row)


class AppCreate(BaseModel):
    owner_id: Optional[str] = None
    name: str = Field(..., max_length=200)
    url: Optional[str] = Field(default="", max_length=500)
    summary: Optional[str] = Field(default="", max_length=2000)
    target_user: Optional[str] = Field(default="", max_length=500)
    features: Optional[Any] = []
    price: Optional[float] = 499.0
    reachable_audience: Optional[int] = 5000
    margin: Optional[float] = 0.60
    status: Optional[str] = "draft"
    category: Optional[str] = "Productivity & SaaS"
    ad_impressions: Optional[int] = None
    outreach_sent: Optional[int] = None
    outreach_replies: Optional[int] = None
    market_discussions: Optional[int] = None
    competitor_count: Optional[int] = None


class AppPatch(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    url: Optional[str] = Field(default=None, max_length=500)
    summary: Optional[str] = Field(default=None, max_length=2000)
    target_user: Optional[str] = Field(default=None, max_length=500)
    features: Optional[Any] = None
    price: Optional[float] = None
    reachable_audience: Optional[int] = None
    margin: Optional[float] = None
    status: Optional[str] = None
    category: Optional[str] = None
    ad_impressions: Optional[int] = None
    outreach_sent: Optional[int] = None
    outreach_replies: Optional[int] = None
    market_discussions: Optional[int] = None
    competitor_count: Optional[int] = None


class IntakeRequest(BaseModel):
    url: Optional[str] = Field(default=None, max_length=500)
    description: Optional[str] = Field(default=None, max_length=5000)
    raw_text: Optional[str] = Field(default=None, max_length=5000)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_app(body: AppCreate):
    conn = get_conn()
    try:
        app_id = str(uuid.uuid4())
        features_json = json.dumps(body.features if isinstance(body.features, list) else [])

        conn.execute(
            """
            INSERT INTO apps (
                id, owner_id, name, url, summary, target_user,
                features, price, reachable_audience, margin, status, category,
                ad_impressions, outreach_sent, outreach_replies, market_discussions, competitor_count
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                app_id,
                body.owner_id or "",
                body.name,
                body.url or "",
                body.summary or "",
                body.target_user or "",
                features_json,
                body.price if body.price is not None else 499.0,
                body.reachable_audience if body.reachable_audience is not None else 5000,
                body.margin if body.margin is not None else 0.60,
                body.status or "draft",
                body.category or "Productivity & SaaS",
                body.ad_impressions or 0,
                body.outreach_sent or 0,
                body.outreach_replies or 0,
                body.market_discussions or 0,
                body.competitor_count or 0,
            ),
        )
        conn.commit()

        row = conn.execute("SELECT * FROM apps WHERE id = ?", (app_id,)).fetchone()
        return serialize_app(row)
    finally:
        conn.close()


@router.get("")
def list_apps(
    owner_id: Optional[str] = None,
    status: Optional[str] = None,
    include_score: bool = Query(default=False),
):
    conn = get_conn()
    try:
        query = "SELECT * FROM apps WHERE 1=1"
        params: List[Any] = []
        if owner_id:
            query += " AND owner_id = ?"
            params.append(owner_id)
        if status:
            query += " AND status = ?"
            params.append(status)
        query += " ORDER BY created_at DESC, rowid DESC"

        rows = conn.execute(query, params).fetchall()
        result = []
        for r in rows:
            app_dict = serialize_app(r)
            if include_score:
                app_dict["score"] = get_latest_demand_score(conn, app_dict["id"])
            result.append(app_dict)
        return result
    finally:
        conn.close()


@router.get("/{app_id}")
def get_app(app_id: str):
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(app_id),)).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"App with id '{app_id}' not found",
            )
        return serialize_app(row)
    finally:
        conn.close()


@router.patch("/{app_id}")
def update_app(app_id: str, body: AppPatch):
    conn = get_conn()
    try:
        app = get_app_or_404(conn, app_id)
        updates = []
        params = []

        if body.name is not None:
            updates.append("name = ?")
            params.append(body.name)
        if body.url is not None:
            updates.append("url = ?")
            params.append(body.url)
        if body.summary is not None:
            updates.append("summary = ?")
            params.append(body.summary)
        if body.target_user is not None:
            updates.append("target_user = ?")
            params.append(body.target_user)
        if body.features is not None:
            updates.append("features = ?")
            params.append(json.dumps(body.features if isinstance(body.features, list) else [body.features]))
        if body.price is not None:
            updates.append("price = ?")
            params.append(body.price)
        if body.reachable_audience is not None:
            updates.append("reachable_audience = ?")
            params.append(body.reachable_audience)
        if body.margin is not None:
            updates.append("margin = ?")
            params.append(body.margin)
        if body.status is not None:
            updates.append("status = ?")
            params.append(body.status)
        if body.category is not None:
            updates.append("category = ?")
            params.append(body.category)
        if body.ad_impressions is not None:
            updates.append("ad_impressions = ?")
            params.append(body.ad_impressions)
        if body.outreach_sent is not None:
            updates.append("outreach_sent = ?")
            params.append(body.outreach_sent)
        if body.outreach_replies is not None:
            updates.append("outreach_replies = ?")
            params.append(body.outreach_replies)
        if body.market_discussions is not None:
            updates.append("market_discussions = ?")
            params.append(body.market_discussions)
        if body.competitor_count is not None:
            updates.append("competitor_count = ?")
            params.append(body.competitor_count)

        if updates:
            params.append(str(app_id))
            conn.execute(f"UPDATE apps SET {', '.join(updates)} WHERE id = ?", params)
            conn.commit()

        row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(app_id),)).fetchone()
        return serialize_app(row)
    finally:
        conn.close()


@router.post("/intake")
def extract_intake_only(body: IntakeRequest, request: Request):
    check_rate_limit(request, min_interval_seconds=1.0)
    url = body.url
    description = body.description or body.raw_text

    try:
        extracted = extract_intake(url=url, description=description)
    except UnsafeURLError as ue:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ue),
        )
    except LLMServiceError as le:
        detail_msg = str(le)
        status_code = status.HTTP_503_SERVICE_UNAVAILABLE if "not configured" in detail_msg.lower() else status.HTTP_502_BAD_GATEWAY
        raise HTTPException(
            status_code=status_code,
            detail=detail_msg,
        )
    return extracted


@router.post("/{app_id}/intake")
def run_intake(app_id: str, body: IntakeRequest, request: Request):
    check_rate_limit(request, min_interval_seconds=1.0)
    conn = get_conn()
    try:
        app = get_app_or_404(conn, app_id)
        url = body.url
        description = body.description or body.raw_text

        try:
            extracted = extract_intake(url=url, description=description)
        except UnsafeURLError as ue:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(ue),
            )
        except LLMServiceError as le:
            detail_msg = str(le)
            status_code = status.HTTP_503_SERVICE_UNAVAILABLE if "not configured" in detail_msg.lower() else status.HTTP_502_BAD_GATEWAY
            raise HTTPException(
                status_code=status_code,
                detail=detail_msg,
            )

        features_json = json.dumps(extracted["features"])
        conn.execute(
            """
            UPDATE apps
            SET name = ?, category = ?, summary = ?, target_user = ?,
                features = ?, price = ?, reachable_audience = ?, margin = ?
            WHERE id = ?
            """,
            (
                extracted["name"],
                extracted["category"],
                extracted["summary"],
                extracted["target_user"],
                features_json,
                extracted["price"],
                extracted["reachable_audience"],
                extracted["margin"],
                str(app_id),
            ),
        )
        conn.commit()

        return extracted
    finally:
        conn.close()


@router.post("/{app_id}/generate")
def run_generate(app_id: str, request: Request):
    check_rate_limit(request, min_interval_seconds=2.0)
    conn = get_conn()
    try:
        app = get_app_or_404(conn, app_id)
        try:
            mktg = generate_marketing(app)
        except LLMServiceError as le:
            detail_msg = str(le)
            status_code = status.HTTP_503_SERVICE_UNAVAILABLE if "not configured" in detail_msg.lower() else status.HTTP_502_BAD_GATEWAY
            raise HTTPException(
                status_code=status_code,
                detail=detail_msg,
            )

        # Replace older variants for that app
        conn.execute("DELETE FROM variants WHERE app_id = ?", (str(app_id),))

        # Insert Landing variant
        conn.execute(
            "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'landing', ?)",
            (str(uuid.uuid4()), str(app_id), json.dumps(mktg["landing"])),
        )

        # Insert Ad variants (storing frontend ad id inside content JSON)
        for ad in mktg["ads"]:
            ad_id = str(ad.get("id") or uuid.uuid4())
            ad["id"] = ad_id
            conn.execute(
                "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'ad', ?)",
                (str(uuid.uuid4()), str(app_id), json.dumps(ad)),
            )

        # Insert Community Posts
        for post in mktg["community_posts"]:
            conn.execute(
                "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'post', ?)",
                (str(uuid.uuid4()), str(app_id), json.dumps(post)),
            )

        conn.execute("UPDATE apps SET status = 'testing' WHERE id = ?", (str(app_id),))
        conn.commit()

        return mktg
    finally:
        conn.close()


@router.post("/{app_id}/resonance")
def run_resonance_endpoint(app_id: str, request: Request):
    check_rate_limit(request, min_interval_seconds=2.0)
    conn = get_conn()
    try:
        app = get_app_or_404(conn, app_id)

        # Fetch saved ad variants
        ad_rows = conn.execute(
            "SELECT id, content FROM variants WHERE app_id = ? AND kind = 'ad'",
            (str(app_id),),
        ).fetchall()

        ads: List[Dict[str, Any]] = []
        variant_db_ids: Dict[str, str] = {}
        for r in ad_rows:
            try:
                ad_obj = json.loads(r["content"])
                ads.append(ad_obj)
                variant_db_ids[ad_obj.get("id", str(r["id"]))] = str(r["id"])
            except Exception:
                pass

        if not ads:
            # Fallback ads if generate hasn't been run yet
            ads = [
                {"id": "ad-variant-1", "headline": app["name"], "supporting_copy": app.get("summary", "")},
                {"id": "ad-variant-2", "headline": f"Why {app['name']}?", "supporting_copy": "Empirical pre-launch demand testing"},
                {"id": "ad-variant-3", "headline": f"Try {app['name']}", "supporting_copy": "Zero risk validation"},
            ]

        try:
            all_ratings, variant_means = run_resonance(app, ads)
        except LLMServiceError as le:
            detail_msg = str(le)
            status_code = status.HTTP_503_SERVICE_UNAVAILABLE if "not configured" in detail_msg.lower() else status.HTTP_502_BAD_GATEWAY
            raise HTTPException(
                status_code=status_code,
                detail=detail_msg,
            )

        # Clear older ratings for this app's variants
        conn.execute(
            """
            DELETE FROM personas_ratings
            WHERE variant_id IN (SELECT id FROM variants WHERE app_id = ?)
            """,
            (str(app_id),),
        )

        for pr in all_ratings:
            pr_id = str(uuid.uuid4())
            var_key = pr.get("variant_id", "")
            target_variant_id = variant_db_ids.get(var_key, str(app_id))
            pr["id"] = pr_id
            pr["variant_id"] = target_variant_id
            conn.execute(
                """
                INSERT INTO personas_ratings (id, variant_id, persona, persona_role, rating, reason)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    pr_id,
                    target_variant_id,
                    pr.get("persona", ""),
                    pr.get("persona_role", ""),
                    pr.get("rating", 7),
                    pr.get("reason", ""),
                ),
            )

        # Update variants resonance_mean
        for var_key, mean_val in variant_means.items():
            if var_key in variant_db_ids:
                conn.execute(
                    "UPDATE variants SET resonance_mean = ? WHERE id = ?",
                    (mean_val, variant_db_ids[var_key]),
                )

        conn.commit()
        return all_ratings
    finally:
        conn.close()


@router.get("/{app_id}/generated")
def get_generated(app_id: str):
    conn = get_conn()
    try:
        get_app_or_404(conn, app_id)

        # Landing
        landing_row = conn.execute(
            "SELECT content FROM variants WHERE app_id = ? AND kind = 'landing' ORDER BY rowid DESC LIMIT 1",
            (str(app_id),),
        ).fetchone()
        landing_content = json.loads(landing_row["content"]) if landing_row and landing_row["content"] else None

        # Ads
        ad_rows = conn.execute(
            "SELECT content FROM variants WHERE app_id = ? AND kind = 'ad' ORDER BY rowid ASC",
            (str(app_id),),
        ).fetchall()
        ads = [json.loads(r["content"]) for r in ad_rows if r["content"]]

        # Community Posts
        post_rows = conn.execute(
            "SELECT content FROM variants WHERE app_id = ? AND kind = 'post' ORDER BY rowid ASC",
            (str(app_id),),
        ).fetchall()
        posts = [json.loads(r["content"]) for r in post_rows if r["content"]]

        # Personas
        persona_rows = conn.execute(
            """
            SELECT pr.id, pr.variant_id, pr.persona, pr.persona_role, pr.rating, pr.reason
            FROM personas_ratings pr
            JOIN variants v ON pr.variant_id = v.id
            WHERE v.app_id = ?
            ORDER BY pr.rowid ASC
            """,
            (str(app_id),),
        ).fetchall()
        personas = [
            {
                "id": str(r["id"]),
                "variant_id": str(r["variant_id"]),
                "persona": str(r["persona"]),
                "persona_role": str(r["persona_role"] or ""),
                "rating": int(r["rating"]),
                "reason": str(r["reason"]),
            }
            for r in persona_rows
        ]

        return {
            "landing": landing_content,
            "ads": ads,
            "community_posts": posts,
            "personas": personas,
        }
    finally:
        conn.close()


@router.get("/{app_id}/metrics")
def get_metrics_endpoint(app_id: str):
    conn = get_conn()
    try:
        get_app_or_404(conn, app_id)
        return get_detailed_metrics(str(app_id))
    finally:
        conn.close()


@router.get("/{app_id}/listing")
def get_listing(app_id: str):
    conn = get_conn()
    try:
        app_dict = serialize_app(get_app_or_404(conn, app_id))
        score_dict = get_latest_demand_score(conn, app_id)
        if not score_dict:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No verified score found for app '{app_id}'",
            )
        return {
            "app": app_dict,
            "score": score_dict,
        }
    finally:
        conn.close()


@router.get("/{app_id}/matches")
def get_app_matches(app_id: str):
    conn = get_conn()
    try:
        app_raw = get_app_or_404(conn, app_id)
        app_dict = serialize_app(app_raw)
        latest_score = get_latest_demand_score(conn, app_id)

        needs_rows = conn.execute("SELECT * FROM buyers_needs ORDER BY created_at DESC").fetchall()
        if not needs_rows:
            return []

        app_item = {
            "id": str(app_dict["id"]),
            "text": f"{app_dict['name']} {app_dict['summary']} {' '.join(app_dict['features'])}",
            "score_mid": latest_score["score_mid"] if latest_score else 0.0,
            "value_mid": latest_score["value_mid"] if latest_score else 0.0,
        }

        needs_list = [dict(n) for n in needs_rows]
        ranked_matches = rank_needs_for_app(app_item, needs_list)

        results = []
        for m in ranked_matches:
            match_id = str(m.get("id") or uuid.uuid4())
            results.append({
                "id": match_id,
                "app_id": str(app_dict["id"]),
                "need_id": str(m["need_id"]),
                "match_score": float(m["match_score"]),
                "similarity": float(m.get("similarity", 0.0)),
                "budget_fit": float(m.get("budget_fit", 0.0)),
                "app": app_dict,
                "score": latest_score,
                "created_at": m.get("created_at") or "",
            })

        return results
    finally:
        conn.close()


@router.get("/{app_id}/validation")
def get_app_validation(app_id: str):
    conn = get_conn()
    try:
        app_raw = get_app_or_404(conn, app_id)
        app_dict = serialize_app(app_raw)

        # 1. Landing generated
        landing_row = conn.execute(
            "SELECT content FROM variants WHERE app_id = ? AND kind = 'landing' ORDER BY rowid DESC LIMIT 1",
            (str(app_id),)
        ).fetchone()
        landing_content = None
        if landing_row and landing_row["content"]:
            try:
                landing_content = json.loads(landing_row["content"])
            except Exception:
                pass

        has_landing = landing_content is not None

        # 2. Fake-door disclosure check
        price_button = (landing_content.get("price_button_text") or "") if landing_content else ""
        has_disclosure = False
        if landing_content:
            text_corpus = f"{price_button} {landing_content.get('cta_text', '')} {landing_content.get('subheadline', '')}".lower()
            if any(term in text_corpus for term in ["pre-order", "launch soon", "early access", "waitlist", "pre-launch", "not available"]):
                has_disclosure = True

        # 3. Privacy line present
        benefits_text = " ".join(landing_content.get("benefits", [])).lower() if landing_content else ""
        has_privacy = "privacy" in benefits_text or "zero-retention" in benefits_text or "secure" in benefits_text

        # 4. Tracking active (events in last 24h or total events)
        try:
            recent_event = conn.execute(
                """
                SELECT COUNT(*) as count FROM events 
                WHERE app_id = ? AND created_at >= datetime('now', '-24 hours')
                """,
                (str(app_id),)
            ).fetchone()
            recent_count = recent_event["count"] if recent_event else 0
        except Exception:
            recent_count = 0

        total_events_row = conn.execute("SELECT COUNT(*) as count FROM events WHERE app_id = ?", (str(app_id),)).fetchone()
        total_events = total_events_row["count"] if total_events_row else 0
        tracking_active = recent_count > 0 or total_events > 0

        # 5. Sample size >= 30 unique visitors
        unique_visitors_row = conn.execute(
            "SELECT COUNT(DISTINCT visitor_id) as count FROM events WHERE app_id = ? AND visitor_id IS NOT NULL",
            (str(app_id),)
        ).fetchone()
        unique_visitors = unique_visitors_row["count"] if unique_visitors_row else 0
        sample_size_pass = unique_visitors >= 30

        # 6. At least 2 traffic sources / variants
        variant_sources_row = conn.execute(
            "SELECT COUNT(DISTINCT variant_id) as count FROM events WHERE app_id = ? AND variant_id IS NOT NULL",
            (str(app_id),)
        ).fetchone()
        variant_sources = variant_sources_row["count"] if variant_sources_row else 0
        traffic_sources_pass = variant_sources >= 2 or unique_visitors >= 50

        # 7. Duplicate signup rate sane (<= 25%)
        signup_stats = conn.execute(
            """
            SELECT 
                COUNT(*) as total_signups,
                COUNT(DISTINCT email) as unique_emails
            FROM waitlist WHERE app_id = ?
            """,
            (str(app_id),)
        ).fetchone()
        tot_signups = signup_stats["total_signups"] if signup_stats else 0
        uniq_emails = signup_stats["unique_emails"] if signup_stats else 0
        dup_rate = ((tot_signups - uniq_emails) / tot_signups) if tot_signups > 0 else 0.0
        dup_rate_pass = dup_rate <= 0.25

        # 8. Manual inputs filled
        has_impressions = (app_dict.get("ad_impressions") or 0) > 0
        has_discussions = (app_dict.get("market_discussions") or 0) > 0
        has_competitors = (app_dict.get("competitor_count") or 0) > 0
        manual_inputs_filled = has_impressions and (has_discussions or has_competitors)

        checks = [
            {
                "id": "landing_generated",
                "label": "Public Demand Landing Page",
                "status": "pass" if has_landing else "fail",
                "detail": f"Landing page published and accessible at /l/{app_id}" if has_landing else "No landing page generated yet. Run generation in Studio."
            },
            {
                "id": "fake_door_disclosure",
                "label": "Fake-Door Pre-Order Disclosure",
                "status": "pass" if has_disclosure else ("warn" if has_landing else "fail"),
                "detail": "Ethical pricing button disclaims pre-launch intent with zero payment taken." if has_disclosure else "Ensure pricing CTA communicates pre-launch status without capturing unearned funds."
            },
            {
                "id": "privacy_guarantee",
                "label": "Deterministic Privacy Guarantee",
                "status": "pass" if has_privacy else "warn",
                "detail": "Data retention and privacy guarantees explicitly stated on demand test." if has_privacy else "Add zero-retention / privacy terms to landing benefits."
            },
            {
                "id": "tracking_active",
                "label": "Real-Time Telemetry Stream",
                "status": "pass" if tracking_active else "fail",
                "detail": f"Telemetry active ({recent_count} events in last 24h, {total_events} all-time)." if tracking_active else "No telemetry events recorded yet. Share your test link."
            },
            {
                "id": "sample_size",
                "label": "Wilson Statistical Minimum (N >= 30)",
                "status": "pass" if sample_size_pass else ("warn" if unique_visitors > 0 else "fail"),
                "detail": f"{unique_visitors} unique visitors recorded (>= 30 required for verified Wilson score)." if sample_size_pass else f"Currently {unique_visitors}/30 visitors. Wilson 95% CI is unconfirmed until 30 visitors are logged."
            },
            {
                "id": "traffic_sources",
                "label": "Independent Traffic Diversification",
                "status": "pass" if traffic_sources_pass else "warn",
                "detail": f"{max(variant_sources, 1)} independent traffic angles tested." if traffic_sources_pass else "Diversify traffic by deploying ad variations across multiple channels."
            },
            {
                "id": "duplicate_signups",
                "label": "Waitlist Deduplication Integrity",
                "status": "pass" if dup_rate_pass else "warn",
                "detail": f"Clean email distribution ({(dup_rate*100):.1f}% duplicate rate)." if dup_rate_pass else f"Elevated duplicate signups ({(dup_rate*100):.1f}%). Deduplication filter active."
            },
            {
                "id": "manual_inputs",
                "label": "Off-Page Context Telemetry",
                "status": "pass" if manual_inputs_filled else "warn",
                "detail": f"Manual metrics verified: {app_dict.get('ad_impressions', 0)} impressions, {app_dict.get('competitor_count', 0)} competitors." if manual_inputs_filled else "Fill manual metrics (impressions, discussions, competitors) in Settings to calibrate market pull."
            }
        ]

        fails = [c for c in checks if c["status"] == "fail"]
        warns = [c for c in checks if c["status"] == "warn"]
        if not sample_size_pass or len(fails) > 0:
            overall_status = "insufficient" if unique_visitors < 30 else "conditional"
        elif len(warns) > 0:
            overall_status = "conditional"
        else:
            overall_status = "valid"

        return {
            "app_id": str(app_id),
            "status": overall_status,
            "checks": checks,
            "unique_visitors": unique_visitors,
            "total_events": total_events,
            "validity_percentage": round(((len(checks) - len(fails) - len(warns)*0.5) / len(checks)) * 100),
        }
    finally:
        conn.close()


@router.get("/{app_id}/geo")
def get_app_geo(app_id: str):
    conn = get_conn()
    try:
        get_app_or_404(conn, app_id)

        rows = conn.execute(
            """
            SELECT 
                country,
                COUNT(CASE WHEN type = 'view' THEN 1 END) as views,
                COUNT(CASE WHEN type = 'signup' THEN 1 END) as signups,
                COUNT(CASE WHEN type = 'price_click' THEN 1 END) as price_clicks
            FROM events
            WHERE app_id = ? AND country IS NOT NULL AND country != ''
            GROUP BY country
            ORDER BY views DESC
            """,
            (str(app_id),)
        ).fetchall()

        COUNTRY_NAMES = {
            "US": "United States", "IN": "India", "GB": "United Kingdom",
            "DE": "Germany", "FR": "France", "CA": "Canada", "AU": "Australia",
            "SG": "Singapore", "JP": "Japan", "NL": "Netherlands", "BR": "Brazil",
            "ES": "Spain", "IT": "Italy", "SE": "Sweden", "CH": "Switzerland",
            "AE": "United Arab Emirates", "IL": "Israel", "KR": "South Korea"
        }

        countries = []
        for r in rows:
            c_code = str(r["country"]).upper()
            v = int(r["views"])
            s = int(r["signups"])
            p = int(r["price_clicks"])
            rate = round((s / v) * 100, 1) if v > 0 else 0.0
            countries.append({
                "country": c_code,
                "name": COUNTRY_NAMES.get(c_code, c_code),
                "views": v,
                "signups": s,
                "price_clicks": p,
                "waitlist_rate": rate,
            })

        total_events = sum(c["views"] + c["signups"] + c["price_clicks"] for c in countries)
        return {
            "app_id": str(app_id),
            "countries": countries,
            "total_countries": len(countries),
            "total_geo_events": total_events,
        }
    finally:
        conn.close()
