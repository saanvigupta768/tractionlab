"""
config.py — Single source of truth for all TractionLab assumptions and constants.

These values are documented here for transparency and are exposed via GET /api/config.
The scoring/ module uses its OWN copies of these constants internally (DO NOT modify scoring/).
This file exists so the rest of the backend (routers, stubs) can import from one place,
and so the frontend can query them at runtime.
"""

# ---------------------------------------------------------------------------
# Scoring weights (from scoring/score.py — DO NOT MODIFY scoring/)
# ---------------------------------------------------------------------------
WEIGHTS = {"intent": 0.40, "wtp": 0.30, "market": 0.20, "resonance": 0.10}
TARGETS = {"waitlist": 0.10, "ad_ctr": 0.02, "reply": 0.10, "price_click": 0.20}
MIN_VISITORS = 30
COMPETITION_PENALTY = 0.30

# ---------------------------------------------------------------------------
# Financial model (from scoring/finance.py — DO NOT MODIFY scoring/)
# ---------------------------------------------------------------------------
K_FACTOR = 0.25
DEFAULT_MARGIN = 0.60
MULTIPLE_LOW_MID = 2.62
MULTIPLE_HIGH = 5.46
PRE_REVENUE_DISCOUNT = 0.50

# ---------------------------------------------------------------------------
# Decision thresholds (from scoring/result.py — DO NOT MODIFY scoring/)
# ---------------------------------------------------------------------------
PUSH_MIN_MID = 60
PUSH_MIN_LOW = 45
PIVOT_MAX_MID = 40

SCORE_THRESHOLDS = {
    "PUSH_MIN_MID": PUSH_MIN_MID,
    "PUSH_MIN_LOW": PUSH_MIN_LOW,
    "PIVOT_MAX_MID": PIVOT_MAX_MID,
}

# ---------------------------------------------------------------------------
# App defaults
# ---------------------------------------------------------------------------
DEFAULT_PRICE = 499.0
DEFAULT_AUDIENCE = 5000
DEFAULT_CATEGORY = "Productivity & SaaS"


def get_all_config() -> dict:
    """Return every documented constant as a JSON-safe dict."""
    return {
        "scoring_weights": WEIGHTS,
        "scoring_targets": TARGETS,
        "min_visitors": MIN_VISITORS,
        "competition_penalty": COMPETITION_PENALTY,
        "k_factor": K_FACTOR,
        "default_margin": DEFAULT_MARGIN,
        "multiple_low_mid": MULTIPLE_LOW_MID,
        "multiple_high": MULTIPLE_HIGH,
        "pre_revenue_discount": PRE_REVENUE_DISCOUNT,
        "score_thresholds": SCORE_THRESHOLDS,
        "default_price": DEFAULT_PRICE,
        "default_audience": DEFAULT_AUDIENCE,
        "default_category": DEFAULT_CATEGORY,
    }
