# DEPRECATED: Do not use in production routes. Use integrations/generators.py instead.
"""
LLM and Variant Generator stubs for TractionLab.
Returns realistic hardcoded data for offline testing only. Disabled in production.
"""

from typing import Any, Dict, List
import json
import os

if os.getenv("VERCEL") or os.getenv("ENV") == "production":
    raise RuntimeError("generators_stub is disabled in production. Use integrations.generators instead.")


def extract_intake(raw_text: str, app_name: str = "") -> Dict[str, Any]:
    """
    Extracts summary, target_user, and features from a description or URL.
    REPLACE WITH BASANT'S MODULE
    """
    name = app_name or "The App"
    summary = (
        f"{name} is an AI-powered demand validation platform that lets creators test "
        f"real market interest before writing production code. It drives lean experimentation "
        f"through automated waitlists and pre-order signal tracking."
    )
    target_user = "Early-stage founders, indie builders, and product teams launching new software."
    features = [
        "Instant landing page with high-converting waitlist capture",
        "Fake-door pre-order CTA to gauge true willingness to pay",
        "Deterministic demand score calculation and confidence interval",
        "Audience resonance ratings across synthetic customer personas",
        "Automated buyer-need matching engine"
    ]
    return {
        "summary": summary,
        "target_user": target_user,
        "features": json.dumps(features),
    }


def generate_variants(app_id: str, app_name: str, summary: str = "", target_user: str = "") -> List[Dict[str, Any]]:
    """
    Generates landing page and ad copy variants.
    REPLACE WITH BASANT'S MODULE
    """
    name = app_name or "Your App"
    headline = f"Stop Guessing. Validate {name} With Real Buyers First."
    subheadline = summary or "Prove customer willingness to pay before writing a single line of backend code."
    benefits = [
        "Measure real conversion intent with frictionless waitlist signups",
        "Test price points safely with clear, honest fake-door pre-orders",
        "Receive an objective Demand Score benchmarked against proven apps",
    ]

    landing_content = {
        "headline": headline,
        "subheadline": subheadline,
        "benefits": benefits,
        "cta_waitlist": "Request Early Access",
        "cta_preorder": "Pre-order Now",
        "price_display": "Early Adopter Pricing",
    }

    ad_content = {
        "headline": f"Don't build {name} in the dark.",
        "body": "Launch a verified demand test in 5 minutes and see real conversion rates today.",
        "cta": "Start Free Demand Test",
        "target": target_user or "Founders & Makers",
    }

    return [
        {
            "kind": "landing",
            "content": json.dumps(landing_content),
            "resonance_mean": 8.2,
        },
        {
            "kind": "ad",
            "content": json.dumps(ad_content),
            "resonance_mean": 7.8,
        },
    ]
