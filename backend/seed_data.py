"""Seed VDAC Certification & Learning Portal data (categories, courses, 10 Python lessons, programs, mentors, groups, admins, and demo student)."""

from app.auth.auth_service import hash_password
from app.database import Base, SessionLocal, engine
from app.model.models import (
    CertificationProgram,
    Course,
    CourseCategory,
    EnrollmentRequest,
    EnrollmentRequestStatus,
    Group,
    GroupMember,
    Lesson,
    LessonProgress,
    Mentor,
    Payment,
    PaymentStatus,
    ProgramCourse,
    Student,
    StudentEnrollment,
    User,
    UserRole,
)

PYTHON_LESSONS = [
    ("Introduction to Python", "Overview of Python syntax, setup, and writing your first script.", "https://www.youtube.com/embed/kqtD5dpn9C8", 2),
    ("Variables and Data Types", "Strings, integers, floats, booleans, and dynamic typing.", "https://www.youtube.com/embed/cQT33yu9pY8", 2),
    ("Operators", "Arithmetic, comparison, logical, and assignment operators.", "https://www.youtube.com/embed/v5MR5JnKcZI", 2),
    ("Conditional Statements", "Using if, elif, and else blocks for decision making.", "https://www.youtube.com/embed/DZwmZ8Usvnk", 2),
    ("Loops", "for loops, while loops, break, and continue statements.", "https://www.youtube.com/embed/6iF8Xb7Z3wQ", 2),
    ("Functions", "Defining reusable functions, parameters, and return values.", "https://www.youtube.com/embed/9Os0o3wzS_I", 2),
    ("Lists, Tuples, Sets and Dictionaries", "Core Python collection types and when to use each.", "https://www.youtube.com/embed/W8KRzm-HUcc", 2),
    ("Object-Oriented Programming", "Classes, objects, __init__, methods, and inheritance.", "https://www.youtube.com/embed/JeznW_7DlB0", 2),
    ("Exception Handling", "try, except, else, finally, and raising custom exceptions.", "https://www.youtube.com/embed/NIWwJbo-9_8", 2),
    ("File Handling", "Reading and writing text/JSON files safely with context managers.", "https://www.youtube.com/embed/Uh2ebFW8OYM", 2),
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Admin users
        for username, email in [("admin1", "admin1@gmail.com"), ("admin2", "admin2@gmail.com")]:
            if not db.query(User).filter(User.username == username).first():
                db.add(
                    User(
                        username=username,
                        email=email,
                        hashed_password=hash_password("AdminPass123"),
                        role=UserRole.ADMIN,
                    )
                )
        db.commit()

        # 2. Course Categories
        category_names = [
            ("Programming", "Core software programming languages"),
            ("Database", "Relational and NoSQL database systems"),
            ("Cloud", "Cloud platforms and infrastructure fundamentals"),
            ("API Development", "RESTful API design and backend frameworks"),
            ("Frontend Development", "Modern web UI and ReactJS"),
            ("Automation", "UI and API test automation"),
        ]
        categories: dict[str, CourseCategory] = {}
        for name, desc in category_names:
            cat = db.query(CourseCategory).filter(CourseCategory.name == name).first()
            if not cat:
                cat = CourseCategory(name=name, description=desc)
                db.add(cat)
                db.commit()
                db.refresh(cat)
            categories[name] = cat

        # 3. Courses
        courses_data = [
            ("PY101", "Python Programming", "Programming", "Complete Python programming fundamentals with 10 recorded lessons.", "/courses/python.svg"),
            ("JAVA101", "Java Programming", "Programming", "Object-oriented Java development.", "/courses/java.svg"),
            ("API101", "FastAPI Development", "API Development", "Build fast REST APIs with FastAPI and Pydantic.", "/courses/fastapi.svg"),
            ("SQL101", "SQL Fundamentals", "Database", "Relational modeling, joins, and SQL queries.", "/courses/sql.svg"),
            ("FE101", "ReactJS Development", "Frontend Development", "Component-based frontend apps with React.", "/courses/react.svg"),
            ("CLD101", "Cloud Fundamentals", "Cloud", "AWS, Azure, and cloud deployment basics.", "/courses/cloud.svg"),
        ]
        courses: dict[str, Course] = {}
        for code, name, cat_name, desc, thumb in courses_data:
            c = db.query(Course).filter(Course.code == code).first()
            if not c:
                c = Course(
                    code=code,
                    name=name,
                    category_id=categories[cat_name].id,
                    description=desc,
                    thumbnail_url=thumb,
                )
                db.add(c)
                db.commit()
                db.refresh(c)
            elif c.thumbnail_url != thumb:
                c.thumbnail_url = thumb
                db.commit()
            courses[code] = c

        # 4. Python 10 Sample Lessons
        py_course = courses["PY101"]
        if db.query(Lesson).filter(Lesson.course_id == py_course.id).count() == 0:
            for idx, (title, desc, url, mins) in enumerate(PYTHON_LESSONS, start=1):
                db.add(
                    Lesson(
                        course_id=py_course.id,
                        title=title,
                        description=desc,
                        video_url=url,
                        duration_minutes=mins,
                        sort_order=idx,
                    )
                )
            db.commit()

        # 5. Certification Program
        prog = db.query(CertificationProgram).filter(CertificationProgram.code == "FSD-CERT").first()
        if not prog:
            prog = CertificationProgram(
                code="FSD-CERT",
                name="Full Stack Development Engineer Certification",
                description="End-to-end pathway covering Python, FastAPI, SQL, ReactJS, and Cloud.",
            )
            db.add(prog)
            db.commit()
            db.refresh(prog)

        for order, code in enumerate(["PY101", "JAVA101", "API101", "SQL101", "FE101", "CLD101"], start=1):
            c = courses[code]
            if not db.query(ProgramCourse).filter(ProgramCourse.program_id == prog.id, ProgramCourse.course_id == c.id).first():
                db.add(ProgramCourse(program_id=prog.id, course_id=c.id, sort_order=order))
        db.commit()

        # 6. Mentors
        mentor1 = db.query(Mentor).filter(Mentor.email == "priya.mentor@gmail.com").first()
        if not mentor1:
            mentor1 = Mentor(
                first_name="Priya",
                last_name="Nair",
                email="priya.mentor@gmail.com",
                phone="9876500101",
                specialization="Python & Backend APIs",
            )
            db.add(mentor1)
            db.commit()
            db.refresh(mentor1)

        if not db.query(Mentor).filter(Mentor.email == "arjun.mentor@gmail.com").first():
            db.add(
                Mentor(
                    first_name="Arjun",
                    last_name="Mehta",
                    email="arjun.mentor@gmail.com",
                    phone="9876500102",
                    specialization="ReactJS & Cloud",
                )
            )
            db.commit()

        # 7. Demo Student (Rahul Kumar)
        demo_email = "rahul.kumar@gmail.com"
        demo_user = db.query(User).filter(User.email == demo_email).first()
        if not demo_user:
            demo_user = User(
                username=demo_email,
                email=demo_email,
                hashed_password=hash_password("StudentPass123"),
                role=UserRole.STUDENT,
            )
            db.add(demo_user)
            db.flush()

        demo_student = db.query(Student).filter(Student.email == demo_email).first()
        if not demo_student:
            demo_student = Student(
                user_id=demo_user.id,
                first_name="Rahul",
                last_name="Kumar",
                email=demo_email,
                phone="9876543210",
                address="Bengaluru",
            )
            db.add(demo_student)
            db.flush()
            demo_student.student_code = f"STU-{demo_student.id:04d}"
            demo_user.username = demo_student.student_code
            db.commit()
            db.refresh(demo_student)
        elif not demo_student.user_id:
            demo_student.user_id = demo_user.id
            if not demo_student.student_code:
                demo_student.student_code = f"STU-{demo_student.id:04d}"
            demo_user.username = demo_student.student_code
            db.commit()

        if not db.query(StudentEnrollment).filter(
            StudentEnrollment.student_id == demo_student.id,
            StudentEnrollment.program_id == prog.id,
        ).first():
            db.add(StudentEnrollment(student_id=demo_student.id, program_id=prog.id))
            db.commit()

        # Mark first 2 Python lessons complete for demo student
        py_lessons = db.query(Lesson).filter(Lesson.course_id == py_course.id).order_by(Lesson.sort_order).all()
        for lesson in py_lessons[:2]:
            if not db.query(LessonProgress).filter(
                LessonProgress.student_id == demo_student.id,
                LessonProgress.lesson_id == lesson.id,
            ).first():
                db.add(LessonProgress(student_id=demo_student.id, lesson_id=lesson.id, is_completed=True))
        db.commit()

        # 8. Group
        grp = db.query(Group).filter(Group.name == "Group A").first()
        if not grp:
            grp = Group(name="Group A", description="Full Stack Learner Cohort", mentor_id=mentor1.id)
            db.add(grp)
            db.commit()
            db.refresh(grp)
        if not db.query(GroupMember).filter(GroupMember.group_id == grp.id, GroupMember.student_id == demo_student.id).first():
            db.add(GroupMember(group_id=grp.id, student_id=demo_student.id))
            db.commit()

        # 9. Sample Pending Enrollment Request
        if not db.query(EnrollmentRequest).filter(EnrollmentRequest.email == "sneha.candidate@gmail.com").first():
            req = EnrollmentRequest(
                first_name="Sneha",
                last_name="Reddy",
                email="sneha.candidate@gmail.com",
                phone="9876512345",
                category_id=categories["Programming"].id,
                program_id=prog.id,
                comments="Interested in Full Stack Certification with Python.",
                status=EnrollmentRequestStatus.PENDING,
            )
            db.add(req)
            db.flush()
            db.add(
                Payment(
                    enrollment_request_id=req.id,
                    amount=15000.0,
                    payment_method="upi",
                    transaction_reference="UPI-CAND-101",
                    payment_status=PaymentStatus.PAID,
                )
            )
            db.commit()

        print("Seeded VDAC MVC portal data successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
