"""
TractionLab Integration Layer for AI Generation Modules.
Serves as the single import point for backend/generation.
"""

import concurrent.futures
import json
import os
from typing import Any, Dict, List, Optional, Tuple

from generation.advertisements import generate_ad_variants
from generation.community import generate_community_posts
from generation.intake import extract_app_profile, is_safe_url
from generation.landing import generate_landing_page
from generation.personas import evaluate_with_personas
from generation.schemas import AppIntakeExtracted


def get_public_base_url() -> str:
    """Resolve base URL according to fallback order."""
    if os.getenv("PUBLIC_BASE_URL"):
        return os.getenv("PUBLIC_BASE_URL").rstrip("/")
    if os.getenv("VERCEL_PROJECT_PRODUCTION_URL"):
        return f"https://{os.getenv('VERCEL_PROJECT_PRODUCTION_URL')}".rstrip("/")
    if os.getenv("VERCEL_URL"):
        return f"https://{os.getenv('VERCEL_URL')}".rstrip("/")
    return "http://localhost:3000"


class UnsafeURLError(ValueError):
    """Raised when an intake URL fails SSRF safety validation."""
    pass


class LLMServiceError(Exception):
    """Raised when upstream LLM inference fails."""
    pass


def extract_intake(url: Optional[str] = None, description: Optional[str] = None) -> Dict[str, Any]:
    """
    Extracts structured application profile with SSRF validation.
    Returns: name, category, summary, target_user, features, price, reachable_audience, margin.
    """
    if url:
        clean_url = url.strip()
        if clean_url and not is_safe_url(clean_url):
            raise UnsafeURLError(f"The URL '{clean_url}' is not permitted due to SSRF security policies.")

    try:
        profile: AppIntakeExtracted = extract_app_profile(url=url, description=description)
        return {
            "name": profile.name,
            "category": profile.category,
            "summary": profile.summary,
            "target_user": profile.target_user,
            "features": profile.features,
            "price": profile.proposed_price,
            "reachable_audience": profile.reachable_audience,
            "margin": 0.60,
        }
    except UnsafeURLError:
        raise
    except Exception as exc:
        raise LLMServiceError(f"Intake extraction failed: {str(exc)}") from exc


def generate_marketing(app: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generates landing page, 3 ad variants, and community posts.
    """
    name = app.get("name") or "Untitled App"
    summary = app.get("summary") or ""
    raw_features = app.get("features") or []
    if isinstance(raw_features, str):
        try:
            features = json.loads(raw_features)
        except Exception:
            features = [raw_features]
    else:
        features = list(raw_features)

    target_user = app.get("target_user") or "Prospective customers"
    price = float(app.get("price") or 499.0)

    public_base = get_public_base_url()
    landing_url = f"{public_base}/l/{app.get('id', 'unknown')}"

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
            future_landing = executor.submit(
                generate_landing_page,
                name=name,
                summary=summary,
                features=features,
                target_user=target_user,
                price=price,
            )
            future_ads = executor.submit(
                generate_ad_variants,
                name=name,
                summary=summary,
                target_user=target_user,
            )
            future_posts = executor.submit(
                generate_community_posts,
                name=name,
                summary=summary,
                landing_url=landing_url,
            )

            landing = future_landing.result(timeout=30)
            ads = future_ads.result(timeout=30)
            posts = future_posts.result(timeout=30)

        return {
            "landing": landing.model_dump(),
            "ads": [a.model_dump() for a in ads[:3]],
            "community_posts": [p.model_dump() for p in posts],
        }
    except Exception as exc:
        raise LLMServiceError(f"Marketing material generation failed: {str(exc)}") from exc


def run_resonance(app: Dict[str, Any], ads: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], Dict[str, float]]:
    """
    Runs synthetic persona evaluations across all ad variants.
    Returns:
        all_ratings: list of persona rating dicts
        variant_means: dict mapping variant_id -> mean_resonance
    """
    target_user = app.get("target_user") or "Early adopters"
    all_ratings: List[Dict[str, Any]] = []
    variant_means: Dict[str, float] = {}

    try:
        for idx, ad in enumerate(ads[:3]):
            variant_id = str(ad.get("id") or f"ad-variant-{idx + 1}")
            headline = ad.get("headline") or ""
            supporting_copy = ad.get("supporting_copy") or ""

            eval_res = evaluate_with_personas(
                target_user=target_user,
                ad_headline=headline,
                ad_copy=supporting_copy,
                variant_id=variant_id,
            )

            variant_means[variant_id] = eval_res.mean_resonance
            for r in eval_res.ratings:
                all_ratings.append(r.model_dump())

        return all_ratings, variant_means
    except Exception as exc:
        raise LLMServiceError(f"Persona resonance evaluation failed: {str(exc)}") from exc
