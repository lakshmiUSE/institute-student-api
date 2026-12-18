def test_health_and_auth_boundaries(client):
    assert client.get("/health").status_code == 200
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/student/dashboard").status_code == 401


def test_full_certification_portal_workflow(client, admin_headers):
    # 1. Admin creates Category, Courses (no batch needed), Lessons, and Certification Program
    cat_res = client.post(
        "/api/admin/categories",
        headers=admin_headers,
        json={"name": "Programming", "description": "Languages"},
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["id"]

    py_course = client.post(
        "/api/admin/courses",
        headers=admin_headers,
        json={"code": "PY101", "name": "Python Programming", "category_id": cat_id},
    )
    assert py_course.status_code == 201
    py_id = py_course.json()["id"]

    unassigned_course = client.post(
        "/api/admin/courses",
        headers=admin_headers,
        json={"code": "JAVA101", "name": "Java Programming", "category_id": cat_id},
    )
    assert unassigned_course.status_code == 201
    java_id = unassigned_course.json()["id"]

    l1_res = client.post(
        f"/api/admin/courses/{py_id}/lessons",
        headers=admin_headers,
        json={
            "title": "Intro to Python",
            "video_url": "https://www.youtube.com/watch?v=kqtD5dpn9C8",
            "sort_order": 1,
        },
    )
    assert l1_res.json()["video_url"] == "https://www.youtube.com/embed/kqtD5dpn9C8"
    assert l1_res.json()["duration_minutes"] >= 1
    l1 = l1_res.json()["id"]
    l2_res = client.post(
        f"/api/admin/courses/{py_id}/lessons",
        headers=admin_headers,
        json={
            "title": "Variables",
            "video_url": "https://youtu.be/cQT33yu9pY8",
            "duration_minutes": 2,
            "sort_order": 2,
        },
    )
    assert l2_res.json()["video_url"] == "https://www.youtube.com/embed/cQT33yu9pY8"
    l2 = l2_res.json()["id"]

    prog_res = client.post(
        "/api/admin/programs",
        headers=admin_headers,
        json={"code": "FSD-CERT", "name": "Full Stack Certification"},
    )
    assert prog_res.status_code == 201
    prog_id = prog_res.json()["id"]

    assert (
        client.post(
            f"/api/admin/programs/{prog_id}/courses",
            headers=admin_headers,
            json={"course_id": py_id, "sort_order": 1},
        ).status_code
        == 201
    )

    # 2. Public candidate submits enrollment request (no auth, no login created)
    enroll_res = client.post(
        "/api/enrollments",
        json={
            "first_name": "Kavya",
            "last_name": "Rao",
            "email": "kavya@gmail.com",
            "phone": "9876543210",
            "category_id": cat_id,
            "program_id": prog_id,
            "comments": "Weekday batch preferred",
        },
    )
    assert enroll_res.status_code == 201
    req_id = enroll_res.json()["id"]

    # Cannot approve or create account before payment verification
    assert (
        client.patch(
            f"/api/admin/enrollments/{req_id}/status",
            headers=admin_headers,
            json={"status": "approved"},
        ).status_code
        == 400
    )

    # 3. Admin records manual payment and verifies it
    pay_res = client.post(
        "/api/admin/payments",
        headers=admin_headers,
        json={
            "enrollment_request_id": req_id,
            "amount": 15000.0,
            "payment_method": "upi",
            "transaction_reference": "UPI-KAVYA-01",
        },
    )
    assert pay_res.status_code == 201
    pay_id = pay_res.json()["id"]

    assert (
        client.patch(
            f"/api/admin/payments/{pay_id}/status",
            headers=admin_headers,
            json={"payment_status": "verified"},
        ).status_code
        == 200
    )

    # Now admin can approve and create student account
    assert (
        client.patch(
            f"/api/admin/enrollments/{req_id}/status",
            headers=admin_headers,
            json={"status": "approved", "follow_up_notes": "Payment verified"},
        ).status_code
        == 200
    )

    acc_res = client.post(
        f"/api/admin/enrollments/{req_id}/create-account",
        headers=admin_headers,
        json={"initial_password": "KavyaPass123", "program_id": prog_id},
    )
    assert acc_res.status_code == 201
    student_code = acc_res.json()["student_code"]
    student_id = acc_res.json()["student_id"]

    # 4. Student logs in and completes Python lesson 1 (50% progress, idempotent)
    login_res = client.post(
        "/api/auth/login",
        data={"username": student_code, "password": "KavyaPass123", "role": "student"},
    )
    assert login_res.status_code == 200
    st_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    # Unassigned course is forbidden (BR-06)
    assert client.get(f"/api/student/courses/{java_id}", headers=st_headers).status_code == 403

    # Mark lesson 1 complete twice -> idempotent 50%
    p1 = client.put(
        f"/api/student/lessons/{l1}/progress",
        headers=st_headers,
        json={"is_completed": True},
    )
    assert p1.status_code == 200
    assert p1.json()["course_progress"]["completion_percentage"] == 50.0

    p1_repeat = client.put(
        f"/api/student/lessons/{l1}/progress",
        headers=st_headers,
        json={"is_completed": True},
    )
    assert p1_repeat.json()["course_progress"]["completed_lessons"] == 1

    # Mark lesson 2 complete -> 100%
    p2 = client.put(
        f"/api/student/lessons/{l2}/progress",
        headers=st_headers,
        json={"is_completed": True},
    )
    assert p2.json()["course_progress"]["completion_percentage"] == 100.0
    assert p2.json()["course_progress"]["status"] == "completed"

    dash = client.get("/api/student/dashboard", headers=st_headers).json()
    assert dash["summary"]["completed_courses"] == 1
    assert dash["summary"]["overall_progress"] == 100.0

    # 5. Groups & Mentors
    mentor_id = client.post(
        "/api/admin/mentors",
        headers=admin_headers,
        json={
            "first_name": "Priya",
            "last_name": "Nair",
            "email": "priya@gmail.com",
            "phone": "9876500111",
            "specialization": "Python",
        },
    ).json()["id"]

    grp_res = client.post(
        "/api/admin/groups",
        headers=admin_headers,
        json={"name": "Cohort Alpha", "mentor_id": mentor_id, "student_ids": [student_id]},
    )
    assert grp_res.status_code == 201
    assert len(grp_res.json()["members"]) == 1

    # Verify enrollment timestamps in Admin Student Management
    students_list = client.get("/api/admin/students", headers=admin_headers)
    assert students_list.status_code == 200
    assert students_list.json()[0]["enrolled_at"] is not None
    assert students_list.json()[0]["programs"][0]["assigned_date"] is not None
