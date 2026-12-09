"""Seed simple dummy admins, students, courses, batches, enrollments, attendance, fees, and exams."""

from datetime import date, timedelta

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import (
    AdminUser,
    Attendance,
    AttendanceStatus,
    Batch,
    Course,
    Enrollment,
    ExamMark,
    Examination,
    FeePayment,
    Student,
)


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Remove old @vdac.edu demo records if any exist
        db.query(AdminUser).filter(AdminUser.email.like("%@vdac.edu")).delete(synchronize_session=False)
        db.query(Student).filter(Student.email.like("%@vdac.edu")).delete(synchronize_session=False)
        db.commit()

        # 1. Admins (3 admins)
        admins_data = [
            ("admin1", "admin1@gmail.com", "AdminPass123"),
            ("admin2", "admin2@gmail.com", "AdminPass123"),
            ("admin3", "admin3@gmail.com", "AdminPass123"),
        ]
        for username, email, raw_pw in admins_data:
            exists = db.query(AdminUser).filter(AdminUser.username == username).first()
            if not exists:
                db.add(
                    AdminUser(
                        username=username,
                        email=email,
                        hashed_password=hash_password(raw_pw),
                    )
                )
        db.commit()

        # 2. Students (3 simple students)
        students_data = [
            ("Rahul", "Kumar", "rahul.kumar@gmail.com", "9876543210", "Bengaluru"),
            ("Ananya", "Sharma", "ananya.sharma@gmail.com", "9876543211", "Hyderabad"),
            ("Vikram", "Patel", "vikram.patel@gmail.com", "9876543212", "Ahmedabad"),
        ]
        students_by_email: dict[str, Student] = {}
        for first, last, email, phone, address in students_data:
            st = db.query(Student).filter(Student.email == email).first()
            if not st:
                st = Student(
                    first_name=first,
                    last_name=last,
                    email=email,
                    phone=phone,
                    address=address,
                    hashed_password=hash_password("StudentPass123"),
                )
                db.add(st)
                db.flush()
                st.student_code = f"STU-{st.id:04d}"
                db.commit()
                db.refresh(st)
            students_by_email[email] = st

        # 3. Courses (2 courses)
        courses_data = [
            ("PY101", "Python Programming", 12, 15000.0),
            ("WD201", "Web Development", 10, 12000.0),
        ]
        courses_by_code: dict[str, Course] = {}
        for code, name, weeks, fee in courses_data:
            co = db.query(Course).filter(Course.code == code).first()
            if not co:
                co = Course(code=code, name=name, duration_weeks=weeks, fee_amount=fee)
                db.add(co)
                db.commit()
                db.refresh(co)
            courses_by_code[code] = co

        # 4. Batches (2 batches)
        batches_data = [
            ("PY101", "PY-01", "Priya Nair", "Mon-Fri 09:00-11:00", date(2026, 1, 10), 30),
            ("WD201", "WD-01", "Arjun Mehta", "Mon-Fri 18:00-20:00", date(2026, 1, 15), 25),
        ]
        batches_by_name: dict[str, Batch] = {}
        for course_code, bname, trainer, schedule, start_dt, cap in batches_data:
            co = courses_by_code[course_code]
            ba = (
                db.query(Batch)
                .filter(Batch.course_id == co.id, Batch.name == bname)
                .first()
            )
            if not ba:
                ba = Batch(
                    course_id=co.id,
                    name=bname,
                    trainer_name=trainer,
                    schedule=schedule,
                    start_date=start_dt,
                    max_capacity=cap,
                )
                db.add(ba)
                db.commit()
                db.refresh(ba)
            batches_by_name[bname] = ba

        # 5. Enrollments
        enroll_pairs = [
            ("rahul.kumar@gmail.com", "PY101", "PY-01"),
            ("rahul.kumar@gmail.com", "WD201", "WD-01"),
            ("ananya.sharma@gmail.com", "PY101", "PY-01"),
            ("vikram.patel@gmail.com", "WD201", "WD-01"),
        ]
        enrollments: list[Enrollment] = []
        for email, ccode, bname in enroll_pairs:
            st = students_by_email[email]
            co = courses_by_code[ccode]
            ba = batches_by_name[bname]
            en = (
                db.query(Enrollment)
                .filter(Enrollment.student_id == st.id, Enrollment.batch_id == ba.id)
                .first()
            )
            if not en:
                en = Enrollment(student_id=st.id, course_id=co.id, batch_id=ba.id)
                db.add(en)
                db.commit()
                db.refresh(en)
            enrollments.append(en)

        # 6. Attendance (last 2 days)
        today = date.today()
        for en in enrollments:
            for offset, st_val in enumerate([AttendanceStatus.PRESENT, AttendanceStatus.PRESENT]):
                att_date = today - timedelta(days=offset + 1)
                exists = (
                    db.query(Attendance)
                    .filter(
                        Attendance.student_id == en.student_id,
                        Attendance.batch_id == en.batch_id,
                        Attendance.date == att_date,
                    )
                    .first()
                )
                if not exists:
                    db.add(
                        Attendance(
                            student_id=en.student_id,
                            batch_id=en.batch_id,
                            date=att_date,
                            status=st_val,
                        )
                    )
        db.commit()

        # 7. Fee Payments
        sample_payments = [
            (0, 10000.0, "upi", "UPI-1001"),
            (1, 12000.0, "card", "CARD-2002"),
            (2, 15000.0, "bank_transfer", "NEFT-3003"),
        ]
        for idx, amount, method, txn in sample_payments:
            if idx < len(enrollments):
                en = enrollments[idx]
                if not en.fee_payments:
                    db.add(
                        FeePayment(
                            enrollment_id=en.id,
                            student_id=en.student_id,
                            amount_paid=amount,
                            payment_method=method,
                            transaction_number=txn,
                        )
                    )
        db.commit()

        # 8. Examinations & Exam Marks
        exams_data = [
            ("PY101", "Python Mid-Term", date(2026, 2, 15), 100.0, 40.0),
            ("WD201", "Frontend Quiz", date(2026, 2, 20), 100.0, 40.0),
        ]
        exams_by_title: dict[str, Examination] = {}
        for ccode, title, ex_date, max_m, pass_m in exams_data:
            co = courses_by_code[ccode]
            ex = (
                db.query(Examination)
                .filter(Examination.course_id == co.id, Examination.title == title)
                .first()
            )
            if not ex:
                ex = Examination(
                    course_id=co.id,
                    title=title,
                    exam_date=ex_date,
                    max_marks=max_m,
                    passing_marks=pass_m,
                )
                db.add(ex)
                db.commit()
                db.refresh(ex)
            exams_by_title[title] = ex

        marks_data = [
            ("Python Mid-Term", "rahul.kumar@gmail.com", 85.0),
            ("Python Mid-Term", "ananya.sharma@gmail.com", 92.0),
            ("Frontend Quiz", "rahul.kumar@gmail.com", 88.0),
            ("Frontend Quiz", "vikram.patel@gmail.com", 67.0),
        ]
        for ex_title, email, score in marks_data:
            ex = exams_by_title[ex_title]
            st = students_by_email[email]
            exists = (
                db.query(ExamMark)
                .filter(ExamMark.examination_id == ex.id, ExamMark.student_id == st.id)
                .first()
            )
            if not exists:
                db.add(ExamMark(examination_id=ex.id, student_id=st.id, marks_obtained=score))
        db.commit()

        print("Seeded 3 admins and 3 simple students (@gmail.com) into Supabase.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
