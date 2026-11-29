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
    features TEXT, -- JSON array of strings
    price REAL NOT NULL DEFAULT 0,
    reachable_audience INTEGER NOT NULL DEFAULT 0,
    margin REAL NOT NULL DEFAULT 0.60,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'testing', 'scored', 'listed')),
    category TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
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
    content TEXT, -- JSON
    resonance_mean REAL
);

CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    variant_id TEXT,
    visitor_id TEXT,
    type TEXT NOT NULL CHECK(type IN ('view', 'signup', 'ad_click', 'price_click', 'reply', 'inquiry')),
    country TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS personas_ratings (
    id TEXT PRIMARY KEY,
    variant_id TEXT NOT NULL,
    persona TEXT,
    persona_role TEXT,
    rating REAL,
    reason TEXT
);

CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    computed_at TEXT NOT NULL,
    score_low REAL,
    score_mid REAL,
    score_high REAL,
    confidence TEXT,
    inputs TEXT, -- JSON
    revenue_low REAL,
    revenue_mid REAL,
    revenue_high REAL,
    value_low REAL,
    value_mid REAL,
    value_high REAL
);

CREATE TABLE IF NOT EXISTS buyers_needs (
    id TEXT PRIMARY KEY,
    buyer_id TEXT,
    text TEXT NOT NULL,
    budget_min REAL,
    budget_max REAL,
    category TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    need_id TEXT NOT NULL,
    match_score REAL,
    similarity REAL,
    budget_fit REAL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS outcomes (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    sold INTEGER DEFAULT 0,
    price REAL,
    users_after INTEGER
);

CREATE TABLE IF NOT EXISTS waitlist (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    visitor_id TEXT,
    email TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS watchlist (
    id TEXT PRIMARY KEY,
    buyer_id TEXT NOT NULL,
    app_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    score_mid_at_save REAL
);

CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    buyer_id TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_app_type ON events(app_id, type);
CREATE INDEX IF NOT EXISTS idx_events_visitor_id ON events(visitor_id);
