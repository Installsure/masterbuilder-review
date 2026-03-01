#!/usr/bin/env python3
"""
MasterBuilder - SQLite to PostgreSQL Migration Script
Exports all data from SQLite and imports into PostgreSQL.
Run AFTER setting POSTGRES_URL in your environment.

Usage:
  set POSTGRES_URL=postgresql://masterbuilder:PASSWORD@HOST:5432/masterbuilder
  python migrate_to_postgres.py
"""
import os, sys, json
import sqlite3
from datetime import datetime

SQLITE_PATH = os.path.join(os.path.dirname(__file__), "data", "masterbuilder.db")

TABLES = [
    "projects", "employees", "tasks", "rfis", "change_orders",
    "time_entries", "safety_incidents", "plan_sheets", "plan_tags",
    "estimates", "daily_reports", "chat_messages", "message_channels",
    "messages", "training_courses", "training_records", "site_photos",
    "invoices", "submittals", "materials", "memory_records",
]

def export_sqlite():
    """Export all data from SQLite to a dict."""
    if not os.path.exists(SQLITE_PATH):
        print(f"ERROR: SQLite DB not found at {SQLITE_PATH}")
        sys.exit(1)

    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    data = {}
    for table in TABLES:
        try:
            cursor.execute(f"SELECT * FROM {table}")
            rows = [dict(r) for r in cursor.fetchall()]
            data[table] = rows
            print(f"  Exported {table}: {len(rows)} rows")
        except Exception as e:
            print(f"  Skipped {table}: {e}")
            data[table] = []

    conn.close()
    return data

def import_postgres(data, postgres_url):
    """Import all data into PostgreSQL."""
    from sqlalchemy import create_engine, text
    from sqlalchemy.orm import sessionmaker

    print(f"\nConnecting to PostgreSQL...")
    engine = create_engine(postgres_url, pool_pre_ping=True)

    # Create all tables using our models
    sys.path.insert(0, os.path.dirname(__file__))
    os.environ["DATABASE_URL"] = postgres_url

    from app.models import Base
    print("Creating tables in PostgreSQL...")
    Base.metadata.create_all(bind=engine)
    print("Tables created.")

    Session = sessionmaker(bind=engine)
    db = Session()

    total_imported = 0
    for table, rows in data.items():
        if not rows:
            continue
        try:
            # Use INSERT ... ON CONFLICT DO NOTHING for idempotent runs
            cols = list(rows[0].keys())
            col_str = ", ".join(f'"{c}"' for c in cols)
            val_str = ", ".join(f":{c}" for c in cols)
            stmt = text(f'INSERT INTO {table} ({col_str}) VALUES ({val_str}) ON CONFLICT (id) DO NOTHING')
            for row in rows:
                # Convert None bytes / ensure types
                clean = {}
                for k, v in row.items():
                    if isinstance(v, bytes):
                        clean[k] = v.decode("utf-8", errors="replace")
                    else:
                        clean[k] = v
                db.execute(stmt, clean)
            db.commit()
            print(f"  Imported {table}: {len(rows)} rows")
            total_imported += len(rows)
        except Exception as e:
            db.rollback()
            print(f"  ERROR importing {table}: {e}")

    db.close()
    print(f"\nDone. {total_imported} total rows imported into PostgreSQL.")

def main():
    postgres_url = os.environ.get("POSTGRES_URL")
    if not postgres_url:
        print("ERROR: Set POSTGRES_URL environment variable first.")
        print("Example: set POSTGRES_URL=postgresql://masterbuilder:PASSWORD@HOST:5432/masterbuilder")
        sys.exit(1)

    print("=== MasterBuilder: SQLite → PostgreSQL Migration ===\n")
    print("Step 1: Exporting from SQLite...")
    data = export_sqlite()

    total = sum(len(v) for v in data.values())
    print(f"\nTotal rows to migrate: {total}")

    print("\nStep 2: Importing into PostgreSQL...")
    import_postgres(data, postgres_url)

    print("\n=== Migration complete! ===")
    print("Update your .env: DATABASE_URL=" + postgres_url)

if __name__ == "__main__":
    main()
