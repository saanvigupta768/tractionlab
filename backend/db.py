"""
db.py — Dual-mode database layer for TractionLab.

If DATABASE_URL or POSTGRES_URL is set  → PostgreSQL via psycopg.
Otherwise                               → SQLite3 (local development).

Exports:
    get_conn()     → connection (sqlite3.Connection | psycopg.Connection)
    init_db()      → runs the appropriate schema DDL
    placeholder    → "?" for SQLite, "%s" for Postgres
    is_postgres    → bool
    now_expr()     → SQL fragment for current timestamp
    dict_row(row)  → turns any row into a plain dict
"""

import os
import sqlite3
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

# ---------------------------------------------------------------------------
# Detect mode
# ---------------------------------------------------------------------------
_pg_url: str | None = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")

is_postgres: bool = _pg_url is not None
placeholder: str = "%s" if is_postgres else "?"


def q(query: str) -> str:
    """Translate standard '?' placeholders to active dialect placeholder ('%s' for Postgres)."""
    if is_postgres:
        return query.replace("?", "%s")
    return query


def now_expr() -> str:
    """Return the SQL expression for 'current timestamp' in the active dialect."""
    return "now()" if is_postgres else "datetime('now')"


# ---------------------------------------------------------------------------
# dict_row helper
# ---------------------------------------------------------------------------
def dict_row(row) -> dict | None:
    """Convert a database row to a plain dict regardless of backend."""
    if row is None:
        return None
    if isinstance(row, dict):
        return row
    if isinstance(row, sqlite3.Row):
        return dict(row)
    # psycopg dict-row is already a dict, but handle RealDictRow too
    if hasattr(row, "_asdict"):
        return row._asdict()
    if hasattr(row, "keys"):
        return {k: row[k] for k in row.keys()}
    return dict(row)


# ---------------------------------------------------------------------------
# Connection factories
# ---------------------------------------------------------------------------
DEFAULT_DB_PATH = os.getenv("DB_PATH", "tractionlab.db")


def _get_pg_conn():
    """Return a new psycopg connection with dict-row factory."""
    import psycopg
    from psycopg.rows import dict_row as pg_dict_row

    conn = psycopg.connect(_pg_url, row_factory=pg_dict_row, autocommit=False)
    return conn


def _get_sqlite_conn(db_path: str | None = None):
    """Return a new sqlite3 connection with Row factory."""
    path = db_path or os.getenv("DB_PATH", DEFAULT_DB_PATH)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    if path != ":memory:":
        conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def get_conn(db_path: str | None = None):
    """Return a database connection for the active backend.

    For Postgres the *db_path* parameter is ignored.
    """
    if is_postgres:
        return _get_pg_conn()
    return _get_sqlite_conn(db_path)


# ---------------------------------------------------------------------------
# Schema initialisation
# ---------------------------------------------------------------------------
def _ensure_columns_sqlite(conn: sqlite3.Connection) -> None:
    """Idempotent column additions for SQLite (migration compat)."""

    def add_col_if_missing(table: str, col: str, col_type: str):
        try:
            cursor = conn.execute(f"PRAGMA table_info({table})")
            existing_cols = [row[1] for row in cursor.fetchall()]
            if col not in existing_cols:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}")
        except Exception:
            pass

    add_col_if_missing("apps", "category", "TEXT")
    add_col_if_missing("apps", "created_at", "TEXT")
    add_col_if_missing("apps", "ad_impressions", "INTEGER")
    add_col_if_missing("apps", "outreach_sent", "INTEGER")
    add_col_if_missing("apps", "outreach_replies", "INTEGER")
    add_col_if_missing("apps", "market_discussions", "INTEGER")
    add_col_if_missing("apps", "competitor_count", "INTEGER")
    add_col_if_missing("personas_ratings", "persona_role", "TEXT")
    add_col_if_missing("matches", "similarity", "REAL")
    add_col_if_missing("matches", "budget_fit", "REAL")
    add_col_if_missing("buyers_needs", "created_at", "TEXT")
    add_col_if_missing("events", "country", "TEXT")

    try:
        conn.execute("UPDATE apps SET created_at = datetime('now') WHERE created_at IS NULL")
        conn.execute("UPDATE buyers_needs SET created_at = datetime('now') WHERE created_at IS NULL")
    except Exception:
        pass

    try:
        cursor = conn.execute("SELECT sql FROM sqlite_master WHERE name='events'")
        row = cursor.fetchone()
        if row and row[0] and "'inquiry'" not in row[0]:
            conn.execute("ALTER TABLE events RENAME TO _events_old")
            conn.execute("""
            CREATE TABLE events (
                id TEXT PRIMARY KEY,
                app_id TEXT NOT NULL,
                variant_id TEXT,
                visitor_id TEXT,
                type TEXT NOT NULL CHECK(type IN ('view', 'signup', 'ad_click', 'price_click', 'reply', 'inquiry')),
                country TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """)
            conn.execute("INSERT OR IGNORE INTO events (id, app_id, variant_id, visitor_id, type, created_at) SELECT id, app_id, variant_id, visitor_id, type, created_at FROM _events_old")
            conn.execute("DROP TABLE _events_old")
    except Exception:
        pass

    try:
        cursor = conn.execute("SELECT sql FROM sqlite_master WHERE name='variants'")
        row = cursor.fetchone()
        if row and row[0] and "'post'" not in row[0]:
            conn.execute("ALTER TABLE variants RENAME TO _variants_old")
            conn.execute("""
            CREATE TABLE variants (
                id TEXT PRIMARY KEY,
                app_id TEXT NOT NULL,
                kind TEXT NOT NULL CHECK(kind IN ('landing', 'ad', 'post')),
                content TEXT,
                resonance_mean REAL
            )
            """)
            conn.execute("INSERT OR IGNORE INTO variants (id, app_id, kind, content, resonance_mean) SELECT id, app_id, kind, content, resonance_mean FROM _variants_old")
            conn.execute("DROP TABLE _variants_old")
    except Exception:
        pass


def init_db(db_path: str | None = None) -> None:
    """Run schema DDL against the active backend.

    For SQLite: reads schema.sql and runs column migrations.
    For Postgres: reads schema_postgres.sql.
    """
    if is_postgres:
        schema_file = Path(__file__).parent / "schema_postgres.sql"
        schema_sql = schema_file.read_text(encoding="utf-8")
        conn = get_conn()
        try:
            with conn.cursor() as cur:
                cur.execute(schema_sql)
            conn.commit()
        finally:
            conn.close()
    else:
        schema_file = Path(__file__).parent / "schema.sql"
        schema_sql = schema_file.read_text(encoding="utf-8")
        conn = get_conn(db_path)
        try:
            conn.executescript(schema_sql)
            _ensure_columns_sqlite(conn)
            conn.commit()
        finally:
            conn.close()
