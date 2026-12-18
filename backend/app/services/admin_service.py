import math
import re
from urllib.parse import parse_qs, urlparse
import httpx
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.model.models import (
    CertificationProgram,
    Course,
    CourseCategory,
    EnrollmentRequest,
    EnrollmentRequestStatus,
    Group,
    GroupMember,
    Lesson,
    Mentor,
    ProgramCourse,
    Student,
    StudentEnrollment,
)
from app.schemas import (
    CategoryCreate,
    CategoryUpdate,
    CourseCreate,
    CourseUpdate,
    GroupCreate,
    GroupMembersAdd,
    GroupMentorAssign,
    GroupUpdate,
    LessonCreate,
    LessonUpdate,
    MentorCreate,
    MentorUpdate,
    ProgramCourseAssign,
    ProgramCreate,
    ProgramUpdate,
    StudentUpdate,
)
from app.services.learning_service import calculate_course_progress, get_student_courses, get_student_programs


def _get_or_404(db: Session, model, item_id: int, label: str):
    obj = db.query(model).filter(model.id == item_id).first()
    if not obj:
        raise HTTPException(status_code=404, detail=f"{label} {item_id} not found")
    return obj


# --- Admin Dashboard ---
def get_admin_dashboard(db: Session) -> dict:
    students = db.query(Student).filter(Student.is_active.is_(True)).all()
    total_courses = db.query(Course).filter(Course.is_active.is_(True)).count()
    total_programs = db.query(CertificationProgram).filter(CertificationProgram.is_active.is_(True)).count()
    pending_enrollments = (
        db.query(EnrollmentRequest)
        .filter(EnrollmentRequest.status == EnrollmentRequestStatus.PENDING)
        .count()
    )
    approved_enrollments = (
        db.query(EnrollmentRequest)
        .filter(
            EnrollmentRequest.status.in_(
                [EnrollmentRequestStatus.APPROVED, EnrollmentRequestStatus.ACCOUNT_CREATED]
            )
        )
        .count()
    )
    total_groups = db.query(Group).filter(Group.is_active.is_(True)).count()
    active_mentors = db.query(Mentor).filter(Mentor.is_active.is_(True)).count()

    courses_in_progress = 0
    completed_courses = 0
    completed_programs = 0

    for st in students:
        st_courses = get_student_courses(db, st.id)
        courses_in_progress += sum(1 for c in st_courses if c["status"] == "in_progress")
        completed_courses += sum(1 for c in st_courses if c["status"] == "completed")
        st_programs = get_student_programs(db, st.id)
        completed_programs += sum(1 for p in st_programs if p["total_courses"] > 0 and p["overall_progress"] >= 100.0)

    return {
        "total_students": len(students),
        "total_courses": total_courses,
        "total_certification_programs": total_programs,
        "pending_enrollment_requests": pending_enrollments,
        "approved_enrollment_requests": approved_enrollments,
        "total_groups": total_groups,
        "active_mentors": active_mentors,
        "courses_in_progress": courses_in_progress,
        "completed_courses": completed_courses,
        "completed_certification_programs": completed_programs,
    }


# --- Categories ---
def list_categories(db: Session) -> list[CourseCategory]:
    return db.query(CourseCategory).order_by(CourseCategory.id).all()


def create_category(db: Session, payload: CategoryCreate) -> CourseCategory:
    if db.query(CourseCategory).filter(CourseCategory.name == payload.name).first():
        raise HTTPException(status_code=409, detail="Category name already exists")
    cat = CourseCategory(**payload.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


def update_category(db: Session, cat_id: int, payload: CategoryUpdate) -> CourseCategory:
    cat = _get_or_404(db, CourseCategory, cat_id, "Category")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


def delete_category(db: Session, cat_id: int) -> dict:
    cat = _get_or_404(db, CourseCategory, cat_id, "Category")
    cat.is_active = False
    db.commit()
    return {"message": f"Category {cat_id} deactivated"}


# --- Courses ---
def _format_course(c: Course) -> dict:
    return {
        "id": c.id,
        "code": c.code,
        "name": c.name,
        "category_id": c.category_id,
        "category_name": c.category.name if c.category else None,
        "description": c.description,
        "thumbnail_url": c.thumbnail_url,
        "is_active": c.is_active,
        "lesson_count": len(c.lessons),
    }


def list_courses(db: Session, category_id: int | None = None) -> list[dict]:
    q = db.query(Course)
    if category_id is not None:
        q = q.filter(Course.category_id == category_id)
    return [_format_course(c) for c in q.order_by(Course.id).all()]


def create_course(db: Session, payload: CourseCreate) -> dict:
    if db.query(Course).filter(Course.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Course code already exists")
    _get_or_404(db, CourseCategory, payload.category_id, "Category")
    c = Course(**payload.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return _format_course(c)


def get_course(db: Session, course_id: int) -> dict:
    return _format_course(_get_or_404(db, Course, course_id, "Course"))


def update_course(db: Session, course_id: int, payload: CourseUpdate) -> dict:
    c = _get_or_404(db, Course, course_id, "Course")
    updates = payload.model_dump(exclude_unset=True)
    if "category_id" in updates:
        _get_or_404(db, CourseCategory, updates["category_id"], "Category")
    for k, v in updates.items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return _format_course(c)


def delete_course(db: Session, course_id: int) -> dict:
    c = _get_or_404(db, Course, course_id, "Course")
    c.is_active = False
    db.commit()
    return {"message": f"Course {course_id} deactivated"}


# --- Certification Programs ---
def _format_program(p: CertificationProgram) -> dict:
    return {
        "id": p.id,
        "code": p.code,
        "name": p.name,
        "description": p.description,
        "is_active": p.is_active,
        "created_at": p.created_at,
        "updated_at": p.updated_at,
        "courses": [
            {
                "id": pc.course.id,
                "code": pc.course.code,
                "name": pc.course.name,
                "category_name": pc.course.category.name if pc.course.category else None,
                "sort_order": pc.sort_order,
            }
            for pc in p.program_courses
            if pc.course
        ],
        "enrolled_students_count": sum(1 for se in p.student_enrollments if se.is_active),
    }


def list_programs(db: Session) -> list[dict]:
    return [_format_program(p) for p in db.query(CertificationProgram).order_by(CertificationProgram.id).all()]


def create_program(db: Session, payload: ProgramCreate) -> dict:
    if db.query(CertificationProgram).filter(CertificationProgram.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Program code already exists")
    p = CertificationProgram(**payload.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return _format_program(p)


def get_program(db: Session, program_id: int) -> dict:
    return _format_program(_get_or_404(db, CertificationProgram, program_id, "Certification Program"))


def update_program(db: Session, program_id: int, payload: ProgramUpdate) -> dict:
    p = _get_or_404(db, CertificationProgram, program_id, "Certification Program")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return _format_program(p)


def delete_program(db: Session, program_id: int) -> dict:
    p = _get_or_404(db, CertificationProgram, program_id, "Certification Program")
    p.is_active = False
    db.commit()
    return {"message": f"Program {program_id} deactivated"}


def add_course_to_program(db: Session, program_id: int, payload: ProgramCourseAssign) -> dict:
    p = _get_or_404(db, CertificationProgram, program_id, "Certification Program")
    _get_or_404(db, Course, payload.course_id, "Course")
    exists = (
        db.query(ProgramCourse)
        .filter(ProgramCourse.program_id == program_id, ProgramCourse.course_id == payload.course_id)
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Course is already associated with this program")
    db.add(ProgramCourse(program_id=program_id, course_id=payload.course_id, sort_order=payload.sort_order))
    db.commit()
    db.refresh(p)
    return _format_program(p)


def remove_course_from_program(db: Session, program_id: int, course_id: int) -> dict:
    link = (
        db.query(ProgramCourse)
        .filter(ProgramCourse.program_id == program_id, ProgramCourse.course_id == course_id)
        .first()
    )
    if not link:
        raise HTTPException(status_code=404, detail="Course association not found")
    db.delete(link)
    db.commit()
    return {"message": f"Course {course_id} removed from program {program_id}"}


# --- Lessons ---
def normalize_video_url(raw_url: str) -> str:
    """Convert standard YouTube or Google Drive links into embeddable URLs."""
    url = raw_url.strip()
    try:
        parsed = urlparse(url)
        host = parsed.netloc.lower().removeprefix("www.")
        if host == "youtu.be":
            video_id = parsed.path.strip("/").split("/")[0]
            if video_id:
                return f"https://www.youtube.com/embed/{video_id}"
        elif host in ("youtube.com", "m.youtube.com"):
            if parsed.path.startswith("/embed/"):
                return url
            qs = parse_qs(parsed.query)
            if "v" in qs and qs["v"]:
                return f"https://www.youtube.com/embed/{qs['v'][0]}"
            parts = [p for p in parsed.path.split("/") if p]
            if len(parts) >= 2 and parts[0] in ("shorts", "live"):
                return f"https://www.youtube.com/embed/{parts[1]}"
        elif host == "drive.google.com" and "/file/d/" in parsed.path:
            parts = parsed.path.split("/")
            idx = parts.index("d")
            if idx + 1 < len(parts) and parts[idx + 1]:
                return f"https://drive.google.com/file/d/{parts[idx + 1]}/preview"
    except Exception:
        return url
    return url


def extract_video_duration_minutes(embed_url: str) -> int:
    """Extract duration in minutes from a YouTube video page; fallback to 2 if unavailable."""
    try:
        parsed = urlparse(embed_url)
        if "youtube.com" in parsed.netloc and "/embed/" in parsed.path:
            video_id = parsed.path.split("/embed/")[-1].split("/")[0]
            if video_id:
                res = httpx.get(
                    f"https://www.youtube.com/watch?v={video_id}",
                    headers={"User-Agent": "Mozilla/5.0"},
                    timeout=5.0,
                    follow_redirects=True,
                )
                match = re.search(r'"lengthSeconds":"(\d+)"', res.text)
                if match:
                    seconds = int(match.group(1))
                    return max(1, math.ceil(seconds / 60))
    except Exception:
        pass
    return 2


def list_course_lessons(db: Session, course_id: int) -> list[Lesson]:
    _get_or_404(db, Course, course_id, "Course")
    return db.query(Lesson).filter(Lesson.course_id == course_id).order_by(Lesson.sort_order, Lesson.id).all()


def create_course_lesson(db: Session, course_id: int, payload: LessonCreate) -> Lesson:
    _get_or_404(db, Course, course_id, "Course")
    data = payload.model_dump()
    data["video_url"] = normalize_video_url(data["video_url"])
    if data.get("duration_minutes") is None:
        data["duration_minutes"] = extract_video_duration_minutes(data["video_url"])
    lesson = Lesson(course_id=course_id, **data)
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    return lesson


def update_lesson(db: Session, lesson_id: int, payload: LessonUpdate) -> Lesson:
    lesson = _get_or_404(db, Lesson, lesson_id, "Lesson")
    updates = payload.model_dump(exclude_unset=True)
    if "video_url" in updates and updates["video_url"]:
        updates["video_url"] = normalize_video_url(updates["video_url"])
        if "duration_minutes" not in updates:
            updates["duration_minutes"] = extract_video_duration_minutes(updates["video_url"])
    for k, v in updates.items():
        setattr(lesson, k, v)
    db.commit()
    db.refresh(lesson)
    return lesson


def delete_lesson(db: Session, lesson_id: int) -> dict:
    lesson = _get_or_404(db, Lesson, lesson_id, "Lesson")
    db.delete(lesson)
    db.commit()
    return {"message": f"Lesson {lesson_id} deleted"}


# --- Students (Admin) ---
def _format_student(db: Session, st: Student) -> dict:
    programs = get_student_programs(db, st.id)
    courses = get_student_courses(db, st.id)
    enrolled_dates = [p["assigned_date"] for p in programs if p.get("assigned_date")]
    enrolled_at = min(enrolled_dates) if enrolled_dates else st.created_at
    return {
        "id": st.id,
        "student_code": st.student_code,
        "first_name": st.first_name,
        "last_name": st.last_name,
        "email": st.email,
        "phone": st.phone,
        "address": st.address,
        "is_active": st.is_active,
        "created_at": st.created_at,
        "enrolled_at": enrolled_at,
        "programs": programs,
        "courses_count": len(courses),
        "overall_progress": round(sum(c["completion_percentage"] for c in courses) / len(courses), 1)
        if courses
        else 0.0,
    }


def list_students(db: Session) -> list[dict]:
    rows = db.query(Student).order_by(Student.id).all()
    return [_format_student(db, s) for s in rows]


def get_student_detail(db: Session, student_id: int) -> dict:
    st = _get_or_404(db, Student, student_id, "Student")
    data = _format_student(db, st)
    data["courses"] = get_student_courses(db, st.id)
    data["groups"] = [
        {"id": gm.group.id, "name": gm.group.name}
        for gm in st.group_memberships
        if gm.group and gm.group.is_active
    ]
    return data


def update_student(db: Session, student_id: int, payload: StudentUpdate) -> dict:
    st = _get_or_404(db, Student, student_id, "Student")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(st, k, v)
    if st.user and payload.is_active is not None:
        st.user.is_active = payload.is_active
    db.commit()
    db.refresh(st)
    return _format_student(db, st)


def assign_program_to_student(db: Session, student_id: int, program_id: int) -> dict:
    _get_or_404(db, Student, student_id, "Student")
    _get_or_404(db, CertificationProgram, program_id, "Certification Program")
    exists = (
        db.query(StudentEnrollment)
        .filter(StudentEnrollment.student_id == student_id, StudentEnrollment.program_id == program_id)
        .first()
    )
    if exists:
        raise HTTPException(status_code=409, detail="Student is already assigned to this program")
    db.add(StudentEnrollment(student_id=student_id, program_id=program_id))
    db.commit()
    return get_student_detail(db, student_id)


# --- Mentors ---
def list_mentors(db: Session) -> list[dict]:
    mentors = db.query(Mentor).order_by(Mentor.id).all()
    return [
        {
            "id": m.id,
            "first_name": m.first_name,
            "last_name": m.last_name,
            "email": m.email,
            "phone": m.phone,
            "specialization": m.specialization,
            "is_active": m.is_active,
            "groups_count": sum(1 for g in m.groups if g.is_active),
        }
        for m in mentors
    ]


def create_mentor(db: Session, payload: MentorCreate) -> Mentor:
    if db.query(Mentor).filter(Mentor.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Mentor email already exists")
    m = Mentor(**payload.model_dump())
    db.add(m)
    db.commit()
    db.refresh(m)
    return m


def get_mentor(db: Session, mentor_id: int) -> Mentor:
    return _get_or_404(db, Mentor, mentor_id, "Mentor")


def update_mentor(db: Session, mentor_id: int, payload: MentorUpdate) -> Mentor:
    m = _get_or_404(db, Mentor, mentor_id, "Mentor")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(m, k, v)
    db.commit()
    db.refresh(m)
    return m


def delete_mentor(db: Session, mentor_id: int) -> dict:
    m = _get_or_404(db, Mentor, mentor_id, "Mentor")
    m.is_active = False
    db.commit()
    return {"message": f"Mentor {mentor_id} deactivated"}


# --- Groups ---
def _format_group(g: Group) -> dict:
    return {
        "id": g.id,
        "name": g.name,
        "description": g.description,
        "mentor_id": g.mentor_id,
        "mentor_name": f"{g.mentor.first_name} {g.mentor.last_name}" if g.mentor else None,
        "is_active": g.is_active,
        "created_at": g.created_at,
        "members": [
            {
                "student_id": gm.student.id,
                "student_code": gm.student.student_code,
                "name": f"{gm.student.first_name} {gm.student.last_name}",
                "email": gm.student.email,
            }
            for gm in g.members
            if gm.student
        ],
    }


def list_groups(db: Session) -> list[dict]:
    return [_format_group(g) for g in db.query(Group).order_by(Group.id).all()]


def create_group(db: Session, payload: GroupCreate) -> dict:
    if db.query(Group).filter(Group.name == payload.name).first():
        raise HTTPException(status_code=409, detail="Group name already exists")
    if payload.mentor_id is not None:
        _get_or_404(db, Mentor, payload.mentor_id, "Mentor")

    g = Group(name=payload.name, description=payload.description, mentor_id=payload.mentor_id)
    db.add(g)
    db.flush()

    for sid in set(payload.student_ids):
        _get_or_404(db, Student, sid, "Student")
        db.add(GroupMember(group_id=g.id, student_id=sid))

    db.commit()
    db.refresh(g)
    return _format_group(g)


def get_group(db: Session, group_id: int) -> dict:
    return _format_group(_get_or_404(db, Group, group_id, "Group"))


def update_group(db: Session, group_id: int, payload: GroupUpdate) -> dict:
    g = _get_or_404(db, Group, group_id, "Group")
    updates = payload.model_dump(exclude_unset=True)
    if updates.get("mentor_id") is not None:
        _get_or_404(db, Mentor, updates["mentor_id"], "Mentor")
    for k, v in updates.items():
        setattr(g, k, v)
    db.commit()
    db.refresh(g)
    return _format_group(g)


def delete_group(db: Session, group_id: int) -> dict:
    g = _get_or_404(db, Group, group_id, "Group")
    g.is_active = False
    db.commit()
    return {"message": f"Group {group_id} deactivated"}


def add_group_members(db: Session, group_id: int, payload: GroupMembersAdd) -> dict:
    g = _get_or_404(db, Group, group_id, "Group")
    for sid in set(payload.student_ids):
        _get_or_404(db, Student, sid, "Student")
        exists = (
            db.query(GroupMember)
            .filter(GroupMember.group_id == group_id, GroupMember.student_id == sid)
            .first()
        )
        if not exists:
            db.add(GroupMember(group_id=group_id, student_id=sid))
    db.commit()
    db.refresh(g)
    return _format_group(g)


def remove_group_member(db: Session, group_id: int, student_id: int) -> dict:
    member = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.student_id == student_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Group member not found")
    db.delete(member)
    db.commit()
    return {"message": f"Student {student_id} removed from group {group_id}"}


def assign_group_mentor(db: Session, group_id: int, payload: GroupMentorAssign) -> dict:
    g = _get_or_404(db, Group, group_id, "Group")
    if payload.mentor_id is not None:
        _get_or_404(db, Mentor, payload.mentor_id, "Mentor")
    g.mentor_id = payload.mentor_id
    db.commit()
    db.refresh(g)
    return _format_group(g)
