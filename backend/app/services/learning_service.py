from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.model.models import (
    Course,
    Lesson,
    LessonProgress,
    Student,
    StudentEnrollment,
)
from app.schemas import StudentProfileUpdate


def _assigned_program_enrollments(db: Session, student_id: int) -> list[StudentEnrollment]:
    return (
        db.query(StudentEnrollment)
        .filter(StudentEnrollment.student_id == student_id, StudentEnrollment.is_active.is_(True))
        .all()
    )


def _assigned_course_ids(db: Session, student_id: int) -> list[int]:
    enrollments = _assigned_program_enrollments(db, student_id)
    seen: set[int] = set()
    ordered_ids: list[int] = []
    for en in enrollments:
        if not en.program or not en.program.is_active:
            continue
        for pc in en.program.program_courses:
            if pc.course and pc.course.is_active and pc.course_id not in seen:
                seen.add(pc.course_id)
                ordered_ids.append(pc.course_id)
    return ordered_ids


def calculate_course_progress(db: Session, student_id: int, course_id: int) -> dict:
    lessons = (
        db.query(Lesson)
        .filter(Lesson.course_id == course_id, Lesson.is_active.is_(True))
        .order_by(Lesson.sort_order, Lesson.id)
        .all()
    )
    total = len(lessons)
    if total == 0:
        return {
            "total_lessons": 0,
            "completed_lessons": 0,
            "completion_percentage": 0.0,
            "status": "not_started",
        }

    lesson_ids = [l.id for l in lessons]
    completed_count = (
        db.query(LessonProgress)
        .filter(
            LessonProgress.student_id == student_id,
            LessonProgress.lesson_id.in_(lesson_ids),
            LessonProgress.is_completed.is_(True),
        )
        .count()
    )
    pct = round((completed_count / total) * 100, 1)
    if completed_count == 0:
        status = "not_started"
    elif completed_count >= total:
        status = "completed"
    else:
        status = "in_progress"

    return {
        "total_lessons": total,
        "completed_lessons": completed_count,
        "completion_percentage": pct,
        "status": status,
    }


def get_student_programs(db: Session, student_id: int) -> list[dict]:
    enrollments = _assigned_program_enrollments(db, student_id)
    result = []
    for en in enrollments:
        p = en.program
        if not p:
            continue
        course_ids = [pc.course_id for pc in p.program_courses if pc.course and pc.course.is_active]
        if course_ids:
            pcts = [calculate_course_progress(db, student_id, cid)["completion_percentage"] for cid in course_ids]
            overall_pct = round(sum(pcts) / len(pcts), 1)
        else:
            overall_pct = 0.0
        result.append(
            {
                "id": p.id,
                "code": p.code,
                "name": p.name,
                "description": p.description,
                "assigned_date": en.assigned_date,
                "total_courses": len(course_ids),
                "overall_progress": overall_pct,
            }
        )
    return result


def get_student_courses(db: Session, student_id: int) -> list[dict]:
    course_ids = _assigned_course_ids(db, student_id)
    if not course_ids:
        return []
    courses_by_id = {
        c.id: c
        for c in db.query(Course).filter(Course.id.in_(course_ids), Course.is_active.is_(True)).all()
    }
    items = []
    for cid in course_ids:
        c = courses_by_id.get(cid)
        if not c:
            continue
        prog = calculate_course_progress(db, student_id, c.id)
        items.append(
            {
                "id": c.id,
                "code": c.code,
                "name": c.name,
                "description": c.description,
                "thumbnail_url": c.thumbnail_url,
                "category_id": c.category_id,
                "category_name": c.category.name if c.category else "General",
                **prog,
            }
        )
    return items


def _ensure_course_assigned(db: Session, student_id: int, course_id: int) -> Course:
    course = db.query(Course).filter(Course.id == course_id, Course.is_active.is_(True)).first()
    if not course:
        raise HTTPException(status_code=404, detail=f"Course {course_id} not found")
    if course_id not in _assigned_course_ids(db, student_id):
        raise HTTPException(status_code=403, detail="You do not have access to this course")
    return course


def get_student_course_detail(db: Session, student_id: int, course_id: int) -> dict:
    c = _ensure_course_assigned(db, student_id, course_id)
    prog = calculate_course_progress(db, student_id, c.id)
    return {
        "id": c.id,
        "code": c.code,
        "name": c.name,
        "description": c.description,
        "thumbnail_url": c.thumbnail_url,
        "category_id": c.category_id,
        "category_name": c.category.name if c.category else "General",
        **prog,
    }


def get_student_course_lessons(db: Session, student_id: int, course_id: int) -> list[dict]:
    _ensure_course_assigned(db, student_id, course_id)
    lessons = (
        db.query(Lesson)
        .filter(Lesson.course_id == course_id, Lesson.is_active.is_(True))
        .order_by(Lesson.sort_order, Lesson.id)
        .all()
    )
    progress_map = {
        lp.lesson_id: lp
        for lp in db.query(LessonProgress)
        .filter(LessonProgress.student_id == student_id, LessonProgress.lesson_id.in_([l.id for l in lessons]))
        .all()
    } if lessons else {}

    return [
        {
            "id": l.id,
            "course_id": l.course_id,
            "title": l.title,
            "description": l.description,
            "video_url": l.video_url,
            "duration_minutes": l.duration_minutes,
            "sort_order": l.sort_order,
            "is_completed": bool(progress_map.get(l.id) and progress_map[l.id].is_completed),
            "completed_at": progress_map[l.id].completed_at if l.id in progress_map else None,
        }
        for l in lessons
    ]


def update_student_lesson_progress(
    db: Session, student_id: int, lesson_id: int, is_completed: bool
) -> dict:
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id, Lesson.is_active.is_(True)).first()
    if not lesson:
        raise HTTPException(status_code=404, detail=f"Lesson {lesson_id} not found")
    _ensure_course_assigned(db, student_id, lesson.course_id)

    record = (
        db.query(LessonProgress)
        .filter(LessonProgress.student_id == student_id, LessonProgress.lesson_id == lesson_id)
        .first()
    )
    if record:
        record.is_completed = is_completed
        if is_completed:
            record.completed_at = datetime.now(timezone.utc)
    else:
        record = LessonProgress(
            student_id=student_id,
            lesson_id=lesson_id,
            is_completed=is_completed,
        )
        db.add(record)
    db.commit()

    course_progress = calculate_course_progress(db, student_id, lesson.course_id)
    return {
        "lesson_id": lesson.id,
        "course_id": lesson.course_id,
        "is_completed": is_completed,
        "course_progress": course_progress,
    }


def get_student_dashboard(db: Session, student: Student) -> dict:
    programs = get_student_programs(db, student.id)
    courses = get_student_courses(db, student.id)

    not_started = sum(1 for c in courses if c["status"] == "not_started")
    in_progress = sum(1 for c in courses if c["status"] == "in_progress")
    completed = sum(1 for c in courses if c["status"] == "completed")

    overall_pct = round(sum(c["completion_percentage"] for c in courses) / len(courses), 1) if courses else 0.0
    continue_course = next((c for c in courses if c["status"] == "in_progress"), None) or (
        next((c for c in courses if c["status"] == "not_started"), None)
    )

    recent_progress = (
        db.query(LessonProgress)
        .filter(LessonProgress.student_id == student.id, LessonProgress.is_completed.is_(True))
        .order_by(LessonProgress.completed_at.desc())
        .limit(6)
        .all()
    )
    recent_activity = [
        {
            "lesson_id": lp.lesson_id,
            "lesson_title": lp.lesson.title if lp.lesson else "Lesson",
            "course_name": lp.lesson.course.name if lp.lesson and lp.lesson.course else "Course",
            "completed_at": lp.completed_at,
        }
        for lp in recent_progress
    ]

    return {
        "student": {
            "id": student.id,
            "student_code": student.student_code,
            "name": f"{student.first_name} {student.last_name}",
            "email": student.email,
        },
        "assigned_programs": programs,
        "summary": {
            "assigned_program_name": programs[0]["name"] if programs else "Not Assigned",
            "total_courses": len(courses),
            "not_started_courses": not_started,
            "in_progress_courses": in_progress,
            "completed_courses": completed,
            "overall_progress": overall_pct,
        },
        "continue_learning": continue_course,
        "courses": courses,
        "recent_activity": recent_activity,
    }


def update_student_profile(db: Session, student: Student, payload: StudentProfileUpdate) -> Student:
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(student, k, v)
    db.commit()
    db.refresh(student)
    return student
