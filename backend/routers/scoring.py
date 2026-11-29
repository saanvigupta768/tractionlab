from datetime import datetime, timezone
import json
from typing import Any, Dict, Optional, Tuple
import uuid
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from db import get_conn
from services.metrics import get_app_metrics
from config import (
    SCORE_THRESHOLDS,
    DEFAULT_PRICE,
    DEFAULT_AUDIENCE,
    DEFAULT_MARGIN,
    MIN_VISITORS,
)

# Use Saanvi's real scoring module
from scoring.result import build_result

router = APIRouter(tags=["scoring"])


def derive_recommendation(
    score_mid: float,
    score_low: float,
    is_insufficient: bool = False,
    visitors: int = 0,
) -> Tuple[str, str]:
    """
    Derives recommendation ('Push' | 'Pivot' | 'Consider listing for sale') and reason.
    Thresholds are defined in SCORE_THRESHOLDS.
    """
    if is_insufficient:
        needed = max(0, MIN_VISITORS - visitors)
        return (
            "Consider listing for sale",
            f"Sample size ({visitors} visitors) is below the minimum threshold of {MIN_VISITORS} visitors. "
            f"{needed} more visitors are needed before a demand score can be reliably trusted.",
        )

    if score_mid >= SCORE_THRESHOLDS["PUSH_MIN_MID"] and score_low >= SCORE_THRESHOLDS["PUSH_MIN_LOW"]:
        return (
            "Push",
            f"Strong demand score ({score_mid:.0f}/100) with solid lower-bound support ({score_low:.0f}). "
            "High conversion signals indicate readiness to push to market.",
        )

    if score_mid < SCORE_THRESHOLDS["PIVOT_MAX_MID"]:
        return (
            "Pivot",
            f"Weak conversion signals ({score_mid:.0f}/100). Consider pivoting the core feature set, "
            "refining the target audience persona, or revising pricing strategy.",
        )

    return (
        "Consider listing for sale",
        f"Moderate demand score ({score_mid:.0f}/100). The app shows healthy niche appeal "
        "and may represent an attractive acquisition target for strategic portfolio buyers.",
    )


def map_to_demand_score_result(
    app_id: str,
    raw_result: Dict[str, Any],
    inputs: Dict[str, Any],
    score_id: Optional[str] = None,
    computed_at: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Maps scorer output into the exact DemandScoreResult schema expected by the frontend.
    """
    sid = str(score_id or raw_result.get("id") or f"score-{app_id}")
    cat = str(computed_at or raw_result.get("computed_at") or datetime.now(timezone.utc).isoformat())

    visitors = int(inputs.get("visitors", 0))
    is_insufficient = bool(visitors < MIN_VISITORS or raw_result.get("is_insufficient_data", False))

    conf = raw_result.get("confidence", "Low")
    if conf not in ("High", "Medium", "Low"):
        conf = "Low"

    score_low = float(raw_result.get("score_low", 0.0)) if not is_insufficient else 0.0
    score_mid = float(raw_result.get("score_mid", 0.0)) if not is_insufficient else 0.0
    score_high = float(raw_result.get("score_high", 0.0)) if not is_insufficient else 0.0

    rev_low = float(raw_result.get("revenue_low", 0.0)) if not is_insufficient else 0.0
    rev_mid = float(raw_result.get("revenue_mid", 0.0)) if not is_insufficient else 0.0
    rev_high = float(raw_result.get("revenue_high", 0.0)) if not is_insufficient else 0.0

    val_low = float(raw_result.get("value_low", 0.0)) if not is_insufficient else 0.0
    val_mid = float(raw_result.get("value_mid", 0.0)) if not is_insufficient else 0.0
    val_high = float(raw_result.get("value_high", 0.0)) if not is_insufficient else 0.0

    comps = raw_result.get("components") or {}
    zero_comp = {"score": 0.0, "weight": 0.0, "contribution": 0.0}

    real_intent = comps.get("real_intent", zero_comp)
    willingness_to_pay = comps.get("willingness_to_pay", zero_comp)
    market_pull = comps.get("market_pull", zero_comp)
    message_resonance = comps.get("message_resonance", zero_comp)
    comp_factor = float(comps.get("competition_factor", 0.0))

    rec, rec_reason = derive_recommendation(
        score_mid=score_mid,
        score_low=score_low,
        is_insufficient=is_insufficient,
        visitors=visitors,
    )

    formatted_inputs = {
        "visitors": visitors,
        "signups": int(inputs.get("signups", 0)),
        "price_clicks": int(inputs.get("price_clicks", 0)),
        "ad_impressions": int(inputs.get("ad_impressions", 0)),
        "ad_clicks": int(inputs.get("ad_clicks", 0)),
        "outreach_sent": int(inputs.get("outreach_sent", 0)),
        "outreach_replies": int(inputs.get("outreach_replies", 0)),
        "market_discussions": int(inputs.get("market_discussions", 0)),
        "persona_mean_rating": float(inputs.get("persona_mean_rating", 1.0)),
        "competitor_count": int(inputs.get("competitor_count", 0)),
        "k_assumption": float(inputs.get("k_assumption", 0.25)),
        "margin_assumption": float(inputs.get("margin_assumption", inputs.get("margin", 0.60))),
        "discount_assumption": float(inputs.get("discount_assumption", 0.50)),
        "multiple_low_mid": float(inputs.get("multiple_low_mid", 2.62)),
        "multiple_high": float(inputs.get("multiple_high", 5.46)),
    }

    return {
        "id": sid,
        "app_id": str(app_id),
        "computed_at": cat,
        "score_low": score_low,
        "score_mid": score_mid,
        "score_high": score_high,
        "confidence": conf,
        "inputs": formatted_inputs,
        "revenue_low": rev_low,
        "revenue_mid": rev_mid,
        "revenue_high": rev_high,
        "value_low": val_low,
        "value_mid": val_mid,
        "value_high": val_high,
        "components": {
            "real_intent": {
                "score": float(real_intent.get("score", 0.0)),
                "weight": float(real_intent.get("weight", 0.40)),
                "contribution": float(real_intent.get("contribution", 0.0)),
            },
            "willingness_to_pay": {
                "score": float(willingness_to_pay.get("score", 0.0)),
                "weight": float(willingness_to_pay.get("weight", 0.30)),
                "contribution": float(willingness_to_pay.get("contribution", 0.0)),
            },
            "market_pull": {
                "score": float(market_pull.get("score", 0.0)),
                "weight": float(market_pull.get("weight", 0.20)),
                "contribution": float(market_pull.get("contribution", 0.0)),
            },
            "message_resonance": {
                "score": float(message_resonance.get("score", 0.0)),
                "weight": float(message_resonance.get("weight", 0.10)),
                "contribution": float(message_resonance.get("contribution", 0.0)),
            },
            "competition_factor": comp_factor,
        },
        "recommendation": rec,
        "recommendation_reason": rec_reason,
        "is_insufficient_data": is_insufficient,
    }


def get_latest_demand_score(conn, app_id: str) -> Optional[Dict[str, Any]]:
    """
    Fetches and reconstructs the latest DemandScoreResult from scores table.
    """
    row = conn.execute(
        """
        SELECT * FROM scores
        WHERE app_id = ?
        ORDER BY computed_at DESC
        LIMIT 1
        """,
        (str(app_id),),
    ).fetchone()

    if not row:
        return None

    inputs = {}
    if row["inputs"]:
        try:
            inputs = json.loads(row["inputs"])
        except Exception:
            inputs = {}

    raw_result = {
        "id": row["id"],
        "app_id": row["app_id"],
        "computed_at": row["computed_at"],
        "score_low": row["score_low"],
        "score_mid": row["score_mid"],
        "score_high": row["score_high"],
        "confidence": row["confidence"],
        "revenue_low": row["revenue_low"],
        "revenue_mid": row["revenue_mid"],
        "revenue_high": row["revenue_high"],
        "value_low": row["value_low"],
        "value_mid": row["value_mid"],
        "value_high": row["value_high"],
    }

    return map_to_demand_score_result(
        app_id=str(app_id),
        raw_result=raw_result,
        inputs=inputs,
        score_id=str(row["id"]),
        computed_at=row["computed_at"],
    )


class ScoreRequest(BaseModel):
    ad_impressions: Optional[int] = None
    ad_clicks: Optional[int] = None
    outreach_sent: Optional[int] = None
    messages_sent: Optional[int] = None
    outreach_replies: Optional[int] = None
    replies: Optional[int] = None
    market_discussions: Optional[int] = None
    market_pull_discussions: Optional[int] = None
    competitor_count: Optional[int] = None
    persona_mean_rating: Optional[float] = None
    resonance_mean: Optional[float] = None


@router.post("/apps/{app_id}/score")
def score_app(app_id: str, body: Optional[ScoreRequest] = None):
    conn = get_conn()
    try:
        app_row = conn.execute("SELECT * FROM apps WHERE id = ?", (str(app_id),)).fetchone()
        if not app_row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"App with id '{app_id}' not found",
            )
        app = dict(app_row)

        # 1. Build inputs from the events table using FRONTEND names
        metrics = get_app_metrics(str(app_id))
        visitors = metrics["visitors"]
        signups = metrics["signups"]
        price_clicks = metrics["price_clicks"]
        ad_clicks = metrics["ad_clicks"]
        replies = metrics["replies"]

        # Fallback persona resonance from variants table if not provided
        persona_fallback = 1.0
        rating_row = conn.execute(
            """
            SELECT AVG(resonance_mean) AS mean_res
            FROM variants
            WHERE app_id = ? AND resonance_mean IS NOT NULL
            """,
            (str(app_id),),
        ).fetchone()
        if rating_row and rating_row["mean_res"] is not None:
            persona_fallback = float(rating_row["mean_res"])

        inputs: Dict[str, Any] = {
            "visitors": visitors,
            "signups": signups,
            "price_clicks": price_clicks,
            "ad_impressions": int(app.get("ad_impressions") or 0),
            "ad_clicks": ad_clicks,
            "outreach_sent": int(app.get("outreach_sent") or 0),
            "outreach_replies": int(app.get("outreach_replies")) if app.get("outreach_replies") is not None else replies,
            "market_discussions": int(app.get("market_discussions") or 0),
            "persona_mean_rating": persona_fallback,
            "competitor_count": int(app.get("competitor_count") or 0),
            "price": float(app.get("price") if app.get("price") is not None else DEFAULT_PRICE),
            "reachable_audience": int(app.get("reachable_audience") if app.get("reachable_audience") is not None else DEFAULT_AUDIENCE),
            "margin": float(app.get("margin") if app.get("margin") is not None else DEFAULT_MARGIN),
        }

        # 2. Overwrite with manual overrides if provided
        if body:
            if body.ad_impressions is not None:
                inputs["ad_impressions"] = body.ad_impressions
            if body.ad_clicks is not None:
                inputs["ad_clicks"] = body.ad_clicks
            if body.messages_sent is not None:
                inputs["outreach_sent"] = body.messages_sent
            elif body.outreach_sent is not None:
                inputs["outreach_sent"] = body.outreach_sent
            if body.replies is not None:
                inputs["outreach_replies"] = body.replies
            elif body.outreach_replies is not None:
                inputs["outreach_replies"] = body.outreach_replies
            if body.market_pull_discussions is not None:
                inputs["market_discussions"] = body.market_pull_discussions
            elif body.market_discussions is not None:
                inputs["market_discussions"] = body.market_discussions
            if body.competitor_count is not None:
                inputs["competitor_count"] = body.competitor_count
            if body.resonance_mean is not None:
                inputs["persona_mean_rating"] = body.resonance_mean
            elif body.persona_mean_rating is not None:
                inputs["persona_mean_rating"] = body.persona_mean_rating

        # 3. Call Saanvi's real scoring module build_result
        price = inputs["price"]
        audience = inputs["reachable_audience"]
        margin = inputs["margin"]

        raw_result = build_result(
            app_id=str(app_id),
            data=inputs,
            reachable_audience=audience,
            price=price,
            margin=margin,
        )

        score_id = str(uuid.uuid4())
        computed_at = datetime.now(timezone.utc).isoformat()

        # 4. Map to exact DemandScoreResult shape
        final_result = map_to_demand_score_result(
            app_id=str(app_id),
            raw_result=raw_result,
            inputs=inputs,
            score_id=score_id,
            computed_at=computed_at,
        )

        # 5. Save in scores table
        conn.execute(
            """
            INSERT INTO scores (
                id, app_id, computed_at, score_low, score_mid, score_high,
                confidence, inputs, revenue_low, revenue_mid, revenue_high,
                value_low, value_mid, value_high
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                score_id,
                str(app_id),
                computed_at,
                final_result["score_low"],
                final_result["score_mid"],
                final_result["score_high"],
                final_result["confidence"],
                json.dumps(final_result["inputs"]),
                final_result["revenue_low"],
                final_result["revenue_mid"],
                final_result["revenue_high"],
                final_result["value_low"],
                final_result["value_mid"],
                final_result["value_high"],
            ),
        )

        # 6. Update apps status to 'scored'
        conn.execute("UPDATE apps SET status = 'scored' WHERE id = ?", (str(app_id),))
        conn.commit()

        return final_result
    finally:
        conn.close()
