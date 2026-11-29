#!/usr/bin/env python3
"""
scripts/seed.py - Seed TractionLab database with canonical apps, events, and buyer needs.
Works with both PostgreSQL and SQLite.

Usage:
    python backend/scripts/seed.py
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import uuid

# Ensure backend directory is in sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from db import get_conn, init_db, is_postgres, q
from integrations.generators import generate_marketing, run_resonance
from routers.scoring import map_to_demand_score_result
from scoring.result import build_result


def execute_sql(conn, sql: str, params: tuple = ()):
    """Execute SQL using the dialect-appropriate placeholder."""
    transformed = q(sql)
    if is_postgres:
        with conn.cursor() as cur:
            cur.execute(transformed, params)
    else:
        conn.execute(transformed, params)


def seed():
    backend_name = "PostgreSQL" if is_postgres else "SQLite"
    print(f"[*] Initializing and seeding TractionLab database ({backend_name})...")
    init_db()

    conn = get_conn()
    try:
        # Clear existing seed data for clean reproducibility
        tables_to_clear = [
            "matches", "buyers_needs", "personas_ratings", "variants",
            "waitlist", "events", "scores", "apps", "users"
        ]
        for tbl in tables_to_clear:
            execute_sql(conn, f"DELETE FROM {tbl}")
        conn.commit()

        # 1. Seed Demo Users
        builder_id = "user-builder-1"
        buyer_ids = ["buyer-investor-1", "buyer-investor-2", "buyer-investor-3"]

        users = [
            (builder_id, "builder", "Krishika (Indie Builder)", "krishika@tractionlab.internal"),
            (buyer_ids[0], "buyer", "Aryan Capital / Dealflow Lead", "aryan@acquisitionfund.example"),
            (buyer_ids[1], "buyer", "Samantha Growth / Micro PE", "samantha@microacquisitions.example"),
            (buyer_ids[2], "buyer", "Devika Tech Ventures", "devika@indieholdings.example"),
        ]

        for uid, role, name, email in users:
            execute_sql(
                conn,
                "INSERT INTO users (id, role, name, email) VALUES (?, ?, ?, ?)",
                (uid, role, name, email),
            )

        # 2. Seed 3 Apps
        apps_data = [
            {
                "id": "app-strong-demand",
                "name": "DocuFlow AI",
                "url": "https://docuflow.ai",
                "summary": "Autonomous document extraction and invoice reconciliation API for SMB finance teams.",
                "target_user": "B2B finance managers, accounting firms, and freelance bookkeepers",
                "features": [
                    "Multi-format PDF & invoice OCR extraction",
                    "Automated reconciliation with QuickBooks & Xero",
                    "Natural language audit query engine",
                    "Zero-retention private data compliance"
                ],
                "price": 499.0,
                "reachable_audience": 5000,
                "margin": 0.60,
                "status": "scored",
                "category": "Productivity & Finance",
                "created_at": "2026-11-20T10:00:00Z",
                "ad_impressions": 1200,
                "outreach_sent": 50,
                "outreach_replies": 7,
                "market_discussions": 10,
                "competitor_count": 4,
                "funnel": {
                    "visitors": 200,
                    "signups": 24,
                    "price_clicks": 6,
                    "ad_impressions": 1200,
                    "ad_clicks": 48,
                    "outreach_sent": 50,
                    "outreach_replies": 7,
                    "market_discussions": 10,
                    "persona_mean_rating": 7.3,
                    "competitor_count": 4,
                },
            },
            {
                "id": "app-weak-demand",
                "name": "CryptoPrompt Genie",
                "url": "https://cryptoprompt.xyz",
                "summary": "AI-generated Telegram prompts for meme coin trend analysis and sentiment alerts.",
                "target_user": "Retail crypto traders and speculative Web3 degens",
                "features": [
                    "Automated sentiment crawler across Telegram & X",
                    "Hourly trading prompt summaries",
                    "Alert bot for high-frequency token mentions"
                ],
                "price": 999.0,
                "reachable_audience": 3000,
                "margin": 0.60,
                "status": "scored",
                "category": "Crypto & Web3",
                "created_at": "2026-11-22T14:30:00Z",
                "ad_impressions": 800,
                "outreach_sent": 30,
                "outreach_replies": 0,
                "market_discussions": 2,
                "competitor_count": 8,
                "funnel": {
                    "visitors": 140,
                    "signups": 3,
                    "price_clicks": 0,
                    "ad_impressions": 800,
                    "ad_clicks": 8,
                    "outreach_sent": 30,
                    "outreach_replies": 0,
                    "market_discussions": 2,
                    "persona_mean_rating": 4.2,
                    "competitor_count": 8,
                },
            },
            {
                "id": "app-insufficient-data",
                "name": "DevPulse Monitor",
                "url": "https://devpulse.sh",
                "summary": "Lightweight background terminal daemon measuring developer flow state without webcam tracking.",
                "target_user": "Indie developers and remote software engineers",
                "features": [
                    "Terminal keystroke rhythm analytics (no content logging)",
                    "Smart break nudge based on fatigue patterns",
                    "Local-only SQLite telemetry"
                ],
                "price": 299.0,
                "reachable_audience": 8000,
                "margin": 0.60,
                "status": "testing",
                "category": "Developer Tools",
                "created_at": "2026-11-27T08:15:00Z",
                "ad_impressions": 120,
                "outreach_sent": 10,
                "outreach_replies": 1,
                "market_discussions": 3,
                "competitor_count": 2,
                "funnel": {
                    "visitors": 14,
                    "signups": 2,
                    "price_clicks": 1,
                    "ad_impressions": 120,
                    "ad_clicks": 3,
                    "outreach_sent": 10,
                    "outreach_replies": 1,
                    "market_discussions": 3,
                    "persona_mean_rating": 6.8,
                    "competitor_count": 2,
                },
            },
        ]

        for app in apps_data:
            aid = app["id"]
            execute_sql(
                conn,
                """
                INSERT INTO apps (
                    id, owner_id, name, url, summary, target_user,
                    features, price, reachable_audience, margin, status, category, created_at,
                    ad_impressions, outreach_sent, outreach_replies, market_discussions, competitor_count
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    aid,
                    builder_id,
                    app["name"],
                    app["url"],
                    app["summary"],
                    app["target_user"],
                    json.dumps(app["features"]),
                    app["price"],
                    app["reachable_audience"],
                    app["margin"],
                    app["status"],
                    app["category"],
                    app["created_at"],
                    app.get("ad_impressions", 0),
                    app.get("outreach_sent", 0),
                    app.get("outreach_replies", 0),
                    app.get("market_discussions", 0),
                    app.get("competitor_count", 0),
                ),
            )

            # Generate marketing materials (landing, ads, community posts)
            mktg = generate_marketing(app)

            # Insert Landing variant
            landing_var_id = f"var-{aid}-landing"
            execute_sql(
                conn,
                "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'landing', ?)",
                (landing_var_id, aid, json.dumps(mktg["landing"])),
            )

            # Insert Ads
            variant_db_ids = {}
            for idx, ad in enumerate(mktg["ads"]):
                var_id = f"var-{aid}-ad-{idx + 1}"
                ad["id"] = f"ad-variant-{idx + 1}"
                variant_db_ids[ad["id"]] = var_id
                execute_sql(
                    conn,
                    "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'ad', ?)",
                    (var_id, aid, json.dumps(ad)),
                )

            # Insert Community Posts
            for idx, post in enumerate(mktg["community_posts"]):
                post_var_id = f"var-{aid}-post-{idx + 1}"
                execute_sql(
                    conn,
                    "INSERT INTO variants (id, app_id, kind, content) VALUES (?, ?, 'post', ?)",
                    (post_var_id, aid, json.dumps(post)),
                )

            # Run persona resonance
            ratings, variant_means = run_resonance(app, mktg["ads"])
            for r in ratings:
                pr_id = str(uuid.uuid4())
                var_key = r.get("variant_id", "")
                target_var_id = variant_db_ids.get(var_key, landing_var_id)
                execute_sql(
                    conn,
                    """
                    INSERT INTO personas_ratings (id, variant_id, persona, persona_role, rating, reason)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        pr_id,
                        target_var_id,
                        r.get("persona", ""),
                        r.get("persona_role", ""),
                        r.get("rating", 7),
                        r.get("reason", ""),
                    ),
                )

            # Update resonance_mean on ad variants
            for ad_key, mean_score in variant_means.items():
                if ad_key in variant_db_ids:
                    execute_sql(
                        conn,
                        "UPDATE variants SET resonance_mean = ? WHERE id = ?",
                        (mean_score, variant_db_ids[ad_key]),
                    )

            # Insert synthetic events
            funnel = app["funnel"]
            for i in range(funnel["visitors"]):
                visitor_id = f"vis-{aid}-{i:04d}"
                execute_sql(
                    conn,
                    "INSERT INTO events (id, app_id, variant_id, visitor_id, type) VALUES (?, ?, ?, ?, 'view')",
                    (str(uuid.uuid4()), aid, landing_var_id, visitor_id),
                )

            for i in range(funnel["signups"]):
                visitor_id = f"vis-{aid}-{i:04d}"
                execute_sql(
                    conn,
                    "INSERT INTO events (id, app_id, variant_id, visitor_id, type) VALUES (?, ?, ?, ?, 'signup')",
                    (str(uuid.uuid4()), aid, landing_var_id, visitor_id),
                )
                execute_sql(
                    conn,
                    "INSERT INTO waitlist (id, app_id, visitor_id, email) VALUES (?, ?, ?, ?)",
                    (str(uuid.uuid4()), aid, visitor_id, f"lead{i}@{aid}.internal"),
                )

            for i in range(funnel["price_clicks"]):
                visitor_id = f"vis-{aid}-{i:04d}"
                execute_sql(
                    conn,
                    "INSERT INTO events (id, app_id, variant_id, visitor_id, type) VALUES (?, ?, ?, ?, 'price_click')",
                    (str(uuid.uuid4()), aid, landing_var_id, visitor_id),
                )

            for i in range(funnel["ad_clicks"]):
                execute_sql(
                    conn,
                    "INSERT INTO events (id, app_id, variant_id, visitor_id, type) VALUES (?, ?, ?, NULL, 'ad_click')",
                    (str(uuid.uuid4()), aid, f"var-{aid}-ad-1"),
                )

            for i in range(funnel["outreach_replies"]):
                execute_sql(
                    conn,
                    "INSERT INTO events (id, app_id, variant_id, visitor_id, type) VALUES (?, ?, NULL, NULL, 'reply')",
                    (str(uuid.uuid4()), aid),
                )

            # Compute and store official DemandScoreResult
            score_inputs = {
                "visitors": funnel["visitors"],
                "signups": funnel["signups"],
                "price_clicks": funnel["price_clicks"],
                "ad_impressions": funnel["ad_impressions"],
                "ad_clicks": funnel["ad_clicks"],
                "outreach_sent": funnel["outreach_sent"],
                "outreach_replies": funnel["outreach_replies"],
                "market_discussions": funnel["market_discussions"],
                "persona_mean_rating": funnel["persona_mean_rating"],
                "competitor_count": funnel["competitor_count"],
                "price": app["price"],
                "reachable_audience": app["reachable_audience"],
                "margin": app["margin"],
            }

            raw_score = build_result(
                app_id=aid,
                data=score_inputs,
                reachable_audience=app["reachable_audience"],
                price=app["price"],
                margin=app["margin"],
            )

            score_id = f"score-{aid}"
            computed_at = datetime.now(timezone.utc).isoformat()
            final_score = map_to_demand_score_result(
                app_id=aid,
                raw_result=raw_score,
                inputs=score_inputs,
                score_id=score_id,
                computed_at=computed_at,
            )

            execute_sql(
                conn,
                """
                INSERT INTO scores (
                    id, app_id, computed_at, score_low, score_mid, score_high,
                    confidence, inputs, revenue_low, revenue_mid, revenue_high,
                    value_low, value_mid, value_high
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    score_id,
                    aid,
                    computed_at,
                    final_score["score_low"],
                    final_score["score_mid"],
                    final_score["score_high"],
                    final_score["confidence"],
                    json.dumps(final_score["inputs"]),
                    final_score["revenue_low"],
                    final_score["revenue_mid"],
                    final_score["revenue_high"],
                    final_score["value_low"],
                    final_score["value_mid"],
                    final_score["value_high"],
                ),
            )

        # 3. Seed Buyer Needs
        needs_data = [
            (
                "need-1",
                buyer_ids[0],
                "Acquiring micro-SaaS in productivity, developer tooling, or automated accounting with proven waitlist conversion >10% and clear pricing interest.",
                200000.0,
                1000000.0,
                "Productivity & Finance",
                "2026-11-24T09:00:00Z",
            ),
            (
                "need-2",
                buyer_ids[1],
                "Looking for pre-revenue B2B workflow or content automation tools with high buyer intent and verified Demand Score >70.",
                300000.0,
                600000.0,
                "Productivity & Finance",
                "2026-11-25T11:30:00Z",
            ),
            (
                "need-3",
                buyer_ids[2],
                "Seeking indie developer utility or terminal developer tools with organic community pull and high developer resonance.",
                50000.0,
                250000.0,
                "Developer Tools",
                "2026-11-26T16:45:00Z",
            ),
        ]

        for nid, buyer_id, text, bmin, bmax, cat, cat_at in needs_data:
            execute_sql(
                conn,
                """
                INSERT INTO buyers_needs (id, buyer_id, text, budget_min, budget_max, category, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (nid, buyer_id, text, bmin, bmax, cat, cat_at),
            )

        conn.commit()
        print("[+] TractionLab database seeded successfully:")
        print("  - Users: 1 builder, 3 buyers")
        print("  - Apps: DocuFlow AI, CryptoPrompt Genie, DevPulse Monitor")
        print("  - Variants & Persona Ratings generated")
        print("  - Demand Scores & Buyer Needs verified")
    finally:
        conn.close()


if __name__ == "__main__":
    seed()
