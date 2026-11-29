-- schema_postgres.sql — PostgreSQL dialect for TractionLab
-- Equivalent to schema.sql but uses Postgres types and syntax.

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK(role IN ('builder', 'buyer')),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS apps (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    url TEXT,
    summary TEXT,
    target_user TEXT,
    features TEXT,
    price DOUBLE PRECISION NOT NULL DEFAULT 0,
    reachable_audience INTEGER NOT NULL DEFAULT 0,
    margin DOUBLE PRECISION NOT NULL DEFAULT 0.60,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'testing', 'scored', 'listed')),
    category TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ad_impressions INTEGER,
    outreach_sent INTEGER,
    outreach_replies INTEGER,
    market_discussions INTEGER,
    competitor_count INTEGER
);

CREATE TABLE IF NOT EXISTS variants (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK(kind IN ('landing', 'ad', 'post')),
    content TEXT,
    resonance_mean DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    variant_id TEXT,
    visitor_id TEXT,
    type TEXT NOT NULL CHECK(type IN ('view', 'signup', 'ad_click', 'price_click', 'reply', 'inquiry')),
    country TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS personas_ratings (
    id TEXT PRIMARY KEY,
    variant_id TEXT NOT NULL,
    persona TEXT,
    persona_role TEXT,
    rating DOUBLE PRECISION,
    reason TEXT
);

CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    computed_at TEXT NOT NULL,
    score_low DOUBLE PRECISION,
    score_mid DOUBLE PRECISION,
    score_high DOUBLE PRECISION,
    confidence TEXT,
    inputs TEXT,
    revenue_low DOUBLE PRECISION,
    revenue_mid DOUBLE PRECISION,
    revenue_high DOUBLE PRECISION,
    value_low DOUBLE PRECISION,
    value_mid DOUBLE PRECISION,
    value_high DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS buyers_needs (
    id TEXT PRIMARY KEY,
    buyer_id TEXT,
    text TEXT NOT NULL,
    budget_min DOUBLE PRECISION,
    budget_max DOUBLE PRECISION,
    category TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    need_id TEXT NOT NULL,
    match_score DOUBLE PRECISION,
    similarity DOUBLE PRECISION,
    budget_fit DOUBLE PRECISION,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS outcomes (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    sold INTEGER DEFAULT 0,
    price DOUBLE PRECISION,
    users_after INTEGER
);

CREATE TABLE IF NOT EXISTS waitlist (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    visitor_id TEXT,
    email TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS watchlist (
    id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL,
    app_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    score_mid_at_save DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    buyer_id TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_app_type ON events(app_id, type);
CREATE INDEX IF NOT EXISTS idx_events_visitor_id ON events(visitor_id);
