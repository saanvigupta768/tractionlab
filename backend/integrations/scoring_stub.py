# REPLACE WITH SAANVI'S MODULE
"""
Scoring and matching stub for TractionLab.
Integrates with Saanvi's scoring module when available,
providing deterministic fallback values for standalone testing.
"""

from typing import Any, Dict, List
import math

try:
    from scoring.score import compute_score as saanvi_compute_score, MIN_VISITORS
    from scoring.finance import revenue_and_value, DEFAULT_MARGIN
    from scoring.matching import rank_apps_for_need
    HAS_SAANVI_MODULE = True
except ImportError:
    HAS_SAANVI_MODULE = False
    MIN_VISITORS = 30
    DEFAULT_MARGIN = 0.60

import os

if not HAS_SAANVI_MODULE and (os.getenv("VERCEL") or os.getenv("ENV") == "production"):
    raise RuntimeError("Scoring module missing: Real scoring module is strictly required in production.")


def compute_score(inputs: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes demand score and estimated revenue/value ranges.
    Returns:
        score_low, score_mid, score_high, confidence,
        revenue_low, revenue_mid, revenue_high,
        value_low, value_mid, value_high, inputs
    """
    visitors = inputs.get("visitors", 0)
    if visitors < MIN_VISITORS:
        return {
            "score_low": 0.0,
            "score_mid": 0.0,
            "score_high": 0.0,
            "confidence": "Insufficient data",
            "revenue_low": 0.0,
            "revenue_mid": 0.0,
            "revenue_high": 0.0,
            "value_low": 0.0,
            "value_mid": 0.0,
            "value_high": 0.0,
            "status": "insufficient_data",
            "inputs": inputs,
        }

    signups = inputs.get("signups", 0)
    price_clicks = inputs.get("price_clicks", 0)
    reachable_audience = inputs.get("reachable_audience", 5000)
    price = inputs.get("price", 10.0)
    margin = inputs.get("margin", DEFAULT_MARGIN)

    data = {
        "visitors": visitors,
        "signups": signups,
        "price_clicks": price_clicks,
        "ad_impressions": inputs.get("ad_impressions", 0),
        "ad_clicks": inputs.get("ad_clicks", 0),
        "outreach_sent": inputs.get("messages_sent", inputs.get("outreach_sent", 0)),
        "outreach_replies": inputs.get("replies", inputs.get("outreach_replies", 0)),
        "market_discussions": inputs.get("market_pull_discussions", inputs.get("market_discussions", 0)),
        "persona_mean_rating": inputs.get("resonance_mean", inputs.get("persona_mean_rating", 1.0)),
        "competitor_count": inputs.get("competitor_count", 0),
    }

    if HAS_SAANVI_MODULE:
        score_res = saanvi_compute_score(data)
        if score_res.get("status") == "insufficient_data":
            return {
                "score_low": 0.0,
                "score_mid": 0.0,
                "score_high": 0.0,
                "confidence": "Insufficient data",
                "revenue_low": 0.0,
                "revenue_mid": 0.0,
                "revenue_high": 0.0,
                "value_low": 0.0,
                "value_mid": 0.0,
                "value_high": 0.0,
                "status": "insufficient_data",
                "inputs": inputs,
            }
        fin_res = revenue_and_value(data, reachable_audience, price, margin)
        return {
            "score_low": score_res["score_low"],
            "score_mid": score_res["score_mid"],
            "score_high": score_res["score_high"],
            "confidence": score_res["confidence"],
            "revenue_low": fin_res["revenue_low"],
            "revenue_mid": fin_res["revenue_mid"],
            "revenue_high": fin_res["revenue_high"],
            "value_low": fin_res["value_low"],
            "value_mid": fin_res["value_mid"],
            "value_high": fin_res["value_high"],
            "status": "ok",
            "inputs": inputs,
        }

    # Deterministic fallback calculation
    waitlist_rate = min(1.0, (signups / max(1, visitors)) / 0.10)
    wtp_rate = min(1.0, (price_clicks / max(1, signups)) / 0.20) if signups else 0.0
    mid_score = round(100.0 * (0.4 * waitlist_rate + 0.3 * wtp_rate + 0.2 * 0.5 + 0.1 * 0.5), 1)
    score_low = max(0.0, round(mid_score - 10.0, 1))
    score_high = min(100.0, round(mid_score + 10.0, 1))
    confidence = "Medium" if (score_high - score_low) <= 30 else "Low"

    monthly_mid = round(reachable_audience * (signups / visitors) * ((price_clicks / signups) if signups else 0) * 0.25 * price)
    monthly_low = round(monthly_mid * 0.5)
    monthly_high = round(monthly_mid * 2.0)

    annual_profit_mid = monthly_mid * 12 * margin
    val_mid = round(annual_profit_mid * 2.62 * 0.5)
    val_low = round(monthly_low * 12 * margin * 2.62 * 0.5)
    val_high = round(monthly_high * 12 * margin * 5.46 * 0.5)

    return {
        "score_low": score_low,
        "score_mid": mid_score,
        "score_high": score_high,
        "confidence": confidence,
        "revenue_low": monthly_low,
        "revenue_mid": monthly_mid,
        "revenue_high": monthly_high,
        "value_low": val_low,
        "value_mid": val_mid,
        "value_high": val_high,
        "status": "ok",
        "inputs": inputs,
    }


def rank_matches(need: Dict[str, Any], apps: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Ranks apps against a buyer need.
    """
    if HAS_SAANVI_MODULE and apps:
        return rank_apps_for_need(need, apps)

    # Dummy ranked list fallback
    results = []
    for app in apps:
        results.append({
            "id": f"match-{app.get('id', 'unknown')}-{need.get('id', 'unknown')}",
            "app_id": app.get("id"),
            "need_id": need.get("id"),
            "match_score": 75.0,
            "similarity": 0.8,
            "budget_fit": 0.9,
        })
    return sorted(results, key=lambda x: x["match_score"], reverse=True)
