import os
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

# Ensure backend directory is in python path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from db import get_conn, init_db
from main import app
from services.metrics import get_app_metrics


@pytest.fixture(autouse=True)
def setup_db():
    init_db()


@pytest.fixture
def client():
    return TestClient(app, raise_server_exceptions=False)


def create_test_app(client, name="Test App", price=15.0, audience=5000):
    res = client.post(
        "/api/apps",
        json={
            "owner_id": "builder-test-user",
            "name": name,
            "url": "https://example.com",
            "price": price,
            "reachable_audience": audience,
            "margin": 0.70,
            "category": "Developer Tools",
        },
    )
    assert res.status_code == 201
    app_data = res.json()
    assert isinstance(app_data["id"], str)
    return app_data["id"]


def test_root_and_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    assert res.json()["database"] == "connected"

    res_api_health = client.get("/api/health")
    assert res_api_health.status_code == 200


def test_create_app_returns_app_product_with_string_id(client):
    res = client.post(
        "/api/apps",
        json={
            "name": "DocuFlow AI",
            "price": 499.0,
            "category": "Productivity & Finance",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert isinstance(data["id"], str)
    assert isinstance(data["owner_id"], str)
    assert data["name"] == "DocuFlow AI"
    assert isinstance(data["features"], list)
    assert data["category"] == "Productivity & Finance"


def test_unknown_app_returns_404(client):
    res_landing = client.get("/api/l/unknown-app-1234")
    assert res_landing.status_code == 404
    assert "error" in res_landing.json()

    res_signup = client.post("/api/l/unknown-app-1234/signup", json={"email": "test@test.com"})
    assert res_signup.status_code == 404
    assert "error" in res_signup.json()

    res_price = client.post("/api/l/unknown-app-1234/price-click", json={})
    assert res_price.status_code == 404
    assert "error" in res_price.json()

    res_listing = client.get("/api/apps/unknown-app-1234/listing")
    assert res_listing.status_code == 404
    assert "error" in res_listing.json()


def test_visitor_cookie_is_set_once(client):
    app_id = create_test_app(client, "Cookie Test App")

    # First visit: cookie should be issued
    res1 = client.get(f"/api/l/{app_id}")
    assert res1.status_code == 200
    assert "visitor_id" in res1.cookies
    vid1 = res1.cookies["visitor_id"]
    assert vid1

    # Second visit: cookie remains present
    res2 = client.get(f"/api/l/{app_id}")
    assert res2.status_code == 200
    assert client.cookies.get("visitor_id") == vid1


def test_view_signup_and_price_click_events_recorded(client):
    app_id = create_test_app(client, "Demand Funnel App")

    # 1. View
    res_view = client.get(f"/api/l/{app_id}")
    assert res_view.status_code == 200
    assert "visitor_id" in res_view.cookies
    vid = res_view.cookies["visitor_id"]

    # 2. Signup
    res_signup = client.post(
        f"/api/l/{app_id}/signup",
        json={"email": "founder@startup.io"},
    )
    assert res_signup.status_code == 200
    assert res_signup.json()["success"] is True

    # 3. Fake-door price click
    res_price = client.post(
        f"/api/l/{app_id}/price-click",
        json={"visitor_id": vid},
    )
    assert res_price.status_code == 200
    assert res_price.json()["success"] is True
    assert "not available yet" in res_price.json()["message"]
    assert "no payment has been taken" in res_price.json()["message"].lower()

    # Verify metrics aggregate
    metrics = get_app_metrics(app_id)
    assert metrics["visitors"] >= 1
    assert metrics["signups"] >= 1
    assert metrics["price_clicks"] >= 1


def test_duplicate_signup_is_deduped(client):
    app_id = create_test_app(client, "Dedup Test App")
    email = "repeat@builder.com"

    # First signup
    res1 = client.post(f"/api/l/{app_id}/signup", json={"email": email})
    assert res1.status_code == 200
    assert res1.json()["success"] is True
    assert res1.json()["already_registered"] is False

    # Second signup with same email
    res2 = client.post(f"/api/l/{app_id}/signup", json={"email": email})
    assert res2.status_code == 200
    assert res2.json()["success"] is True
    assert res2.json()["already_registered"] is True

    # Check database waitlist count for this email
    conn = get_conn()
    try:
        count = conn.execute(
            "SELECT COUNT(*) FROM waitlist WHERE app_id = ? AND email = ?",
            (app_id, email),
        ).fetchone()[0]
        assert count == 1
    finally:
        conn.close()


def test_intake_and_ssrf_safety(client):
    app_id = create_test_app(client, "Intake Safety App")

    # Unsafe URL must return 400
    res_unsafe = client.post(
        f"/api/apps/{app_id}/intake",
        json={"url": "http://127.0.0.1:8000/secret"},
    )
    assert res_unsafe.status_code == 400
    assert "error" in res_unsafe.json()

    # Valid description
    res_intake = client.post(
        f"/api/apps/{app_id}/intake",
        json={"description": "An autonomous document extraction and invoice reconciliation API for SMB finance teams."},
    )
    assert res_intake.status_code == 200
    data = res_intake.json()
    assert "name" in data
    assert "category" in data
    assert "summary" in data
    assert "features" in data
    assert "price" in data


def test_generate_returns_exactly_three_ads_and_persists(client):
    app_id = create_test_app(client, "Marketing Generation App")

    # Run intake first to give it features and summary
    client.post(
        f"/api/apps/{app_id}/intake",
        json={"description": "Automated invoice reconciliation API"},
    )

    res_gen = client.post(f"/api/apps/{app_id}/generate")
    assert res_gen.status_code == 200
    data = res_gen.json()
    assert "landing" in data
    assert "ads" in data
    assert len(data["ads"]) == 3  # Exactly 3 ads
    assert "community_posts" in data

    # Verify GET /api/apps/{id}/generated persists them
    res_saved = client.get(f"/api/apps/{app_id}/generated")
    assert res_saved.status_code == 200
    saved = res_saved.json()
    assert saved["landing"] is not None
    assert len(saved["ads"]) == 3
    assert len(saved["community_posts"]) >= 1


def test_resonance_returns_persona_ratings(client):
    app_id = create_test_app(client, "Resonance App")
    client.post(f"/api/apps/{app_id}/generate")

    res_res = client.post(f"/api/apps/{app_id}/resonance")
    assert res_res.status_code == 200
    ratings = res_res.json()
    assert isinstance(ratings, list)
    assert len(ratings) > 0
    first = ratings[0]
    assert "persona" in first
    assert "persona_role" in first
    assert "rating" in first
    assert "reason" in first


def test_score_thin_app_gives_is_insufficient_data(client):
    app_id = create_test_app(client, "Thin App")
    # App has 0 events (< 30 visitors)
    res = client.post(f"/api/apps/{app_id}/score")
    assert res.status_code == 200
    data = res.json()
    assert data["is_insufficient_data"] is True
    assert data["score_mid"] == 0.0
    assert data["score_low"] == 0.0
    assert data["score_high"] == 0.0
    assert data["confidence"] in ["High", "Medium", "Low"]


def test_score_response_contains_every_demand_score_result_key(client):
    app_id = create_test_app(client, "Scored App")

    # Add 40 visitors, 8 signups, 2 price clicks
    conn = get_conn()
    try:
        import uuid
        for i in range(40):
            vid = f"vis-score-{i}"
            conn.execute(
                "INSERT INTO events (id, app_id, visitor_id, type) VALUES (?, ?, ?, 'view')",
                (str(uuid.uuid4()), app_id, vid),
            )
        for i in range(8):
            vid = f"vis-score-{i}"
            conn.execute(
                "INSERT INTO events (id, app_id, visitor_id, type) VALUES (?, ?, ?, 'signup')",
                (str(uuid.uuid4()), app_id, vid),
            )
        for i in range(2):
            vid = f"vis-score-{i}"
            conn.execute(
                "INSERT INTO events (id, app_id, visitor_id, type) VALUES (?, ?, ?, 'price_click')",
                (str(uuid.uuid4()), app_id, vid),
            )
        conn.commit()
    finally:
        conn.close()

    # Compute score with optional parameters
    body = {
        "ad_impressions": 1000,
        "ad_clicks": 40,
        "outreach_sent": 30,
        "outreach_replies": 5,
        "market_discussions": 8,
        "persona_mean_rating": 7.5,
        "competitor_count": 3,
    }
    res_score = client.post(f"/api/apps/{app_id}/score", json=body)
    assert res_score.status_code == 200
    score_data = res_score.json()

    # Check EVERY key required by DemandScoreResult interface
    required_keys = [
        "id", "app_id", "computed_at", "score_low", "score_mid", "score_high",
        "confidence", "inputs", "revenue_low", "revenue_mid", "revenue_high",
        "value_low", "value_mid", "value_high", "components", "recommendation",
        "recommendation_reason", "is_insufficient_data"
    ]
    for key in required_keys:
        assert key in score_data, f"Missing required DemandScoreResult key: '{key}'"

    assert isinstance(score_data["id"], str)
    assert isinstance(score_data["app_id"], str)
    assert score_data["confidence"] in ["High", "Medium", "Low"]
    assert score_data["recommendation"] in ["Push", "Pivot", "Consider listing for sale"]
    assert score_data["is_insufficient_data"] is False
    assert score_data["score_mid"] > 0

    # Components check
    comps = score_data["components"]
    for c_key in ["real_intent", "willingness_to_pay", "market_pull", "message_resonance"]:
        assert c_key in comps
        assert "score" in comps[c_key]
        assert "weight" in comps[c_key]
        assert "contribution" in comps[c_key]
    assert "competition_factor" in comps


def test_get_app_metrics_endpoint(client):
    app_id = create_test_app(client, "Detailed Metrics App")
    client.get(f"/api/l/{app_id}")
    client.post(f"/api/l/{app_id}/signup", json={"email": "met@test.com"})
    client.post(f"/api/l/{app_id}/price-click", json={})

    res = client.get(f"/api/apps/{app_id}/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "visitors" in data
    assert "signups" in data
    assert "price_clicks" in data
    assert "waitlist_rate" in data
    assert "price_click_rate" in data
    assert "daily" in data
    assert len(data["daily"]) == 14
    assert "recent_events" in data


def test_buyer_needs_and_matching(client):
    # 1. Create a buyer need
    res_need = client.post(
        "/api/needs",
        json={
            "text": "Autonomous document extraction and invoice reconciliation API",
            "budget_min": 100000.0,
            "budget_max": 500000.0,
            "category": "Productivity & Finance",
        },
    )
    assert res_need.status_code == 201
    need = res_need.json()
    assert isinstance(need["id"], str)
    assert isinstance(need["buyer_id"], str)
    need_id = need["id"]

    # 2. Query needs
    res_list_needs = client.get("/api/needs")
    assert res_list_needs.status_code == 200
    assert len(res_list_needs.json()) >= 1

    # 3. Create app and score it
    app_id = create_test_app(client, "DocuMatch App")
    client.post(f"/api/apps/{app_id}/score")

    # 4. Matches for need
    res_matches = client.get(f"/api/needs/{need_id}/matches")
    assert res_matches.status_code == 200
    matches = res_matches.json()
    assert isinstance(matches, list)
    if matches:
        first = matches[0]
        assert "similarity" in first
        assert "budget_fit" in first
        assert "match_score" in first
        assert "app" in first
        assert "score" in first


def test_api_routes_not_shadowed_by_catch_all(client):
    # Valid API route
    res_valid = client.get("/api/health")
    assert res_valid.status_code == 200

    # Non-existent API route must return 404 JSON, NOT index.html
    res_missing_api = client.get("/api/nonexistent-route-xyz")
    assert res_missing_api.status_code == 404
    assert res_missing_api.headers.get("content-type", "").startswith("application/json")
    assert "error" in res_missing_api.json()


def test_get_config_endpoint(client):
    res = client.get("/api/config")
    assert res.status_code == 200
    data = res.json()
    assert "scoring_weights" in data
    assert "scoring_targets" in data
    assert "min_visitors" in data
    assert data["min_visitors"] == 30
    assert "k_factor" in data
    assert "score_thresholds" in data


def test_manual_scoring_fields_and_patch(client):
    res = client.post(
        "/api/apps",
        json={
            "owner_id": "builder-manual",
            "name": "Manual Metrics App",
            "url": "https://manual.example.com",
            "price": 29.0,
            "reachable_audience": 3000,
            "margin": 0.8,
            "category": "Productivity",
            "ad_impressions": 500,
            "outreach_sent": 50,
            "outreach_replies": 10,
            "market_discussions": 5,
            "competitor_count": 2,
        },
    )
    assert res.status_code == 201
    app_data = res.json()
    assert app_data["ad_impressions"] == 500
    assert app_data["outreach_sent"] == 50
    assert app_data["outreach_replies"] == 10
    assert app_data["market_discussions"] == 5
    assert app_data["competitor_count"] == 2
    app_id = app_data["id"]

    # Patch fields
    patch_res = client.patch(
        f"/api/apps/{app_id}",
        json={"ad_impressions": 1200, "outreach_replies": 18},
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()
    assert patched["ad_impressions"] == 1200
    assert patched["outreach_replies"] == 18
    assert patched["outreach_sent"] == 50


def test_validation_and_geo_endpoints(client):
    app_id = create_test_app(client, "Validation Test App")

    # Validation checks endpoint
    val_res = client.get(f"/api/apps/{app_id}/validation")
    assert val_res.status_code == 200
    val_data = val_res.json()
    assert "status" in val_data
    assert "checks" in val_data
    assert isinstance(val_data["checks"], list)
    assert len(val_data["checks"]) >= 6

    # Geo endpoint (should return empty countries list when no geo events yet)
    geo_res = client.get(f"/api/apps/{app_id}/geo")
    assert geo_res.status_code == 200
    geo_data = geo_res.json()
    assert "countries" in geo_data
    assert isinstance(geo_data["countries"], list)

    # Post an event with country header
    client.post(
        "/api/events",
        json={"app_id": app_id, "type": "view"},
        headers={"x-vercel-ip-country": "US"},
    )
    geo_res2 = client.get(f"/api/apps/{app_id}/geo")
    assert geo_res2.status_code == 200
    geo_data2 = geo_res2.json()
    assert len(geo_data2["countries"]) >= 1
    assert any(c["country"] == "US" for c in geo_data2["countries"])


def test_watchlist_and_inquiries(client):
    app_id = create_test_app(client, "Deal App")
    buyer_id = "buyer-test-123"

    # Add to watchlist
    wl_post = client.post("/api/watchlist", json={"buyer_id": buyer_id, "app_id": app_id})
    assert wl_post.status_code == 201
    wl_item = wl_post.json()
    assert wl_item["buyer_id"] == buyer_id
    assert wl_item["app_id"] == app_id
    wl_id = wl_item["id"]

    # Query watchlist
    wl_get = client.get(f"/api/watchlist?buyer_id={buyer_id}")
    assert wl_get.status_code == 200
    assert len(wl_get.json()) >= 1

    # Send inquiry
    inq_res = client.post(
        f"/api/apps/{app_id}/inquiries",
        json={"buyer_id": buyer_id, "message": "Interested in evaluating your metrics."},
    )
    assert inq_res.status_code == 201
    assert inq_res.json()["success"] is True

    # List inquiries
    inq_list = client.get(f"/api/inquiries?buyer_id={buyer_id}")
    assert inq_list.status_code == 200
    assert len(inq_list.json()) >= 1

    # Buyer overview KPIs
    bo_res = client.get(f"/api/buyers/{buyer_id}/overview")
    assert bo_res.status_code == 200
    bo_data = bo_res.json()
    assert "kpis" in bo_data
    assert bo_data["kpis"]["watchlisted_apps"] >= 1
    assert bo_data["kpis"]["inquiries_sent"] >= 1

    # Delete from watchlist
    del_res = client.delete(f"/api/watchlist/{wl_id}")
    assert del_res.status_code == 200


def test_users_me_and_stats(client):
    # Test /users/me builder
    me_builder = client.get("/api/users/me?role=builder")
    assert me_builder.status_code == 200
    assert me_builder.json()["role"] == "builder"

    # Test /users/me buyer
    me_buyer = client.get("/api/users/me?role=buyer")
    assert me_buyer.status_code == 200
    assert me_buyer.json()["role"] == "buyer"

    # Test /stats
    stats_res = client.get("/api/stats")
    assert stats_res.status_code == 200
    stats = stats_res.json()
    assert "total_apps" in stats
    assert "total_events" in stats
    assert "total_signups" in stats
    assert "total_visitors" in stats
