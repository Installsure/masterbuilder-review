"""
Schema migration — adds columns that exist in ORM models but missing from SQLite DB.
Safe to run multiple times (skips already-existing columns).
"""
import sqlite3
from pathlib import Path

DB = Path(__file__).parent / "data" / "masterbuilder.db"

def migrate():
    conn = sqlite3.connect(str(DB))
    cur = conn.cursor()
    
    def cols(table):
        cur.execute(f"PRAGMA table_info({table})")
        return [r[1] for r in cur.fetchall()]
    
    # RFIs — add columns added in later model updates
    rfi_cols = cols("rfis")
    additions = [
        ("rfis", "responded_by", "TEXT DEFAULT ''"),
        ("rfis", "cost_impact", "BOOLEAN DEFAULT 0"),
        ("rfis", "schedule_impact", "BOOLEAN DEFAULT 0"),
        ("rfis", "answered_date", "TEXT DEFAULT ''"),
    ]
    
    # Employees — any missing columns
    emp_additions = [
        ("employees", "active", "BOOLEAN DEFAULT 1"),
        ("employees", "certifications", "TEXT DEFAULT '[]'"),
    ]
    
    # Time entries
    time_additions = [
        ("time_entries", "approved", "BOOLEAN DEFAULT 0"),
        ("time_entries", "approved_by", "TEXT DEFAULT ''"),
        ("time_entries", "gps_lat", "REAL"),
        ("time_entries", "gps_lng", "REAL"),
    ]

    all_additions = additions + emp_additions + time_additions
    
    for table, col, coldef in all_additions:
        try:
            existing = cols(table)
        except:
            print(f"  SKIP: table {table} not found")
            continue
        if col not in existing:
            try:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {coldef}")
                print(f"  ADDED: {table}.{col}")
            except Exception as e:
                print(f"  ERROR {table}.{col}: {e}")
        else:
            print(f"  OK: {table}.{col} already exists")
    
    conn.commit()
    conn.close()
    print("\nMigration complete.")

if __name__ == "__main__":
    print(f"Migrating: {DB}")
    migrate()
