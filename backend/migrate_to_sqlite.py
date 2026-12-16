"""Migrate data from Supabase PostgreSQL to local SQLite 3 (backend/vdac.db) and validate row counts."""

import json
import os
from datetime import date, datetime
from dotenv import load_dotenv
from sqlalchemy import create_engine, event, text

from app.database import Base
from app.model import models  # noqa: F401

load_dotenv()

TABLES_IN_ORDER = [
    "users",
    "course_categories",
    "certification_programs",
    "courses",
    "program_courses",
    "students",
    "enrollment_requests",
    "student_enrollments",
    "lessons",
    "lesson_progress",
    "mentors",
    "groups",
    "group_members",
    "payments",
]


def _json_default(obj):
    if isinstance(obj, (date, datetime)):
        return obj.isoformat()
    return str(obj)


def migrate(sqlite_path: str = "vdac.db") -> None:
    supabase_url = os.getenv("DATABASE_URL", "")
    if not supabase_url.startswith("postgres"):
        raise RuntimeError("DATABASE_URL in .env must point to Supabase PostgreSQL before running migration.")

    pg_engine = create_engine(supabase_url, pool_pre_ping=True)

    if os.path.exists(sqlite_path):
        os.remove(sqlite_path)

    sqlite_engine = create_engine(f"sqlite:///{sqlite_path}", connect_args={"check_same_thread": False})

    @event.listens_for(sqlite_engine, "connect")
    def _enable_fk(dbapi_conn, _):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(bind=sqlite_engine)

    backup = {}
    with pg_engine.connect() as pg_conn, sqlite_engine.begin() as sq_conn:
        for tbl in TABLES_IN_ORDER:
            rows = pg_conn.execute(text(f'SELECT * FROM "{tbl}" ORDER BY id')).mappings().all()
            row_dicts = [dict(r) for r in rows]
            backup[tbl] = row_dicts
            if row_dicts:
                cols = list(row_dicts[0].keys())
                col_list = ", ".join(f'"{c}"' for c in cols)
                param_list = ", ".join(f":{c}" for c in cols)
                sq_conn.execute(text(f'INSERT INTO "{tbl}" ({col_list}) VALUES ({param_list})'), row_dicts)

    with open("supabase_v2_backup.json", "w", encoding="utf-8") as f:
        json.dump(backup, f, indent=2, default=_json_default)

    # Validate counts
    with sqlite_engine.connect() as sq_conn:
        for tbl in TABLES_IN_ORDER:
            sq_count = sq_conn.execute(text(f'SELECT COUNT(*) FROM "{tbl}"')).scalar_one()
            pg_count = len(backup[tbl])
            assert sq_count == pg_count, f"Mismatch in {tbl}: sqlite={sq_count}, supabase={pg_count}"
            print(f"  {tbl}: {sq_count} rows migrated")

    print(f"Migration to {sqlite_path} completed and validated.")


if __name__ == "__main__":
    migrate()
