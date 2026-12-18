"""Back up existing Supabase tables to JSON and align schema to the v2 MVC tables."""

import json
from datetime import date, datetime
from sqlalchemy import inspect, text

from app.database import Base, engine
from app.model import models  # noqa: F401


def _json_default(obj):
    if isinstance(obj, (date, datetime)):
        return obj.isoformat()
    return str(obj)


def main():
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()

    # 1. Backup existing tables
    backup = {}
    with engine.connect() as conn:
        for tbl in existing_tables:
            rows = conn.execute(text(f'SELECT * FROM "{tbl}"')).mappings().all()
            backup[tbl] = [dict(r) for r in rows]

    with open("supabase_backup.json", "w", encoding="utf-8") as f:
        json.dump(backup, f, indent=2, default=_json_default)
    print(f"Backed up {len(existing_tables)} tables to backend/supabase_backup.json")

    # 2. Rebuild v2 schema cleanly (existing data is backed up in supabase_backup.json)
    with engine.begin() as conn:
        for tbl in [
            "exam_marks",
            "examinations",
            "fee_payments",
            "attendances",
            "enrollments",
            "batches",
            "admin_users",
            "lesson_progress",
            "lessons",
            "program_courses",
            "student_enrollments",
            "group_members",
            "groups",
            "mentors",
            "payments",
            "enrollment_requests",
            "courses",
            "certification_programs",
            "course_categories",
            "students",
            "users",
        ]:
            if tbl in existing_tables:
                conn.execute(text(f'DROP TABLE IF EXISTS "{tbl}" CASCADE'))

    Base.metadata.create_all(bind=engine)
    print("Created all 14 v2 MVC tables in Supabase.")


if __name__ == "__main__":
    main()
