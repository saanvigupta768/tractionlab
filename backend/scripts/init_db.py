#!/usr/bin/env python3
"""
scripts/init_db.py — Idempotent database schema initialization.
Usage:
    python backend/scripts/init_db.py
"""

import sys
from pathlib import Path

# Ensure backend directory is in sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from db import get_conn, init_db, is_postgres  # noqa: E402


def main():
    backend_name = "PostgreSQL" if is_postgres else "SQLite"
    print(f"[*] Initializing TractionLab database schema for {backend_name}...")
    try:
        init_db()
        # Verify tables exist
        conn = get_conn()
        try:
            if is_postgres:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT table_name FROM information_schema.tables WHERE table_schema='public'"
                    )
                    tables = [row["table_name"] if isinstance(row, dict) else row[0] for row in cur.fetchall()]
            else:
                rows = conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                tables = [r["name"] for r in rows]
            print(f"[+] Success! Active tables ({len(tables)}): {', '.join(sorted(tables))}")
        finally:
            conn.close()
    except Exception as exc:
        print(f"[-] Database initialization failed: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
