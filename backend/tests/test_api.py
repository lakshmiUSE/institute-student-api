def test_health_and_auth_required(client):
    assert client.get("/health").status_code == 200
    assert client.get("/api/v1/students").status_code == 401


def test_student_crud_and_deactivation(client, auth_headers):
    res = client.post(
        "/api/v1/students",
        headers=auth_headers,
        json={
            "first_name": "Aarav",
            "last_name": "Sharma",
            "email": "aarav@example.com",
            "phone": "9876543210",
            "address": "Bengaluru",
        },
    )
    assert res.status_code == 201
    sid = res.json()["id"]

    assert client.get(f"/api/v1/students/{sid}", headers=auth_headers).status_code == 200
    assert (
        client.put(
            f"/api/v1/students/{sid}", headers=auth_headers, json={"phone": "9111122222"}
        ).json()["phone"]
        == "9111122222"
    )
    assert client.delete(f"/api/v1/students/{sid}", headers=auth_headers).status_code == 200
    assert client.get("/api/v1/students?active_only=true", headers=auth_headers).json() == []


def test_end_to_end_institute_workflow(client, auth_headers):
    sid = client.post(
        "/api/v1/students",
        headers=auth_headers,
        json={
            "first_name": "Diya",
            "last_name": "Patel",
            "email": "diya@example.com",
            "phone": "9876500001",
        },
    ).json()["id"]

    cid = client.post(
        "/api/v1/courses",
        headers=auth_headers,
        json={"code": "PY101", "name": "Python FastAPI", "duration_weeks": 8, "fee_amount": 10000.0},
    ).json()["id"]

    bid = client.post(
        "/api/v1/batches",
        headers=auth_headers,
        json={
            "course_id": cid,
            "name": "Morning A",
            "trainer_name": "Priya Nair",
            "schedule": "Mon-Fri 09:00-11:00",
            "start_date": "2026-01-15",
            "max_capacity": 20,
        },
    ).json()["id"]

    eid = client.post(
        "/api/v1/enrollments",
        headers=auth_headers,
        json={"student_id": sid, "course_id": cid, "batch_id": bid},
    ).json()["id"]

    # Attendance: 1 present, 1 absent => 50%
    assert (
        client.post(
            "/api/v1/attendance",
            headers=auth_headers,
            json={"student_id": sid, "batch_id": bid, "date": "2026-01-20", "status": "present"},
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/attendance",
            headers=auth_headers,
            json={"student_id": sid, "batch_id": bid, "date": "2026-01-21", "status": "absent"},
        ).status_code
        == 201
    )

    # Fees: pay 4000 out of 10000 => partial, pending 6000
    pay_res = client.post(
        "/api/v1/fees/payments",
        headers=auth_headers,
        json={
            "enrollment_id": eid,
            "amount_paid": 4000.0,
            "payment_method": "upi",
            "transaction_number": "UPI-99887766",
        },
    )
    assert pay_res.status_code == 201
    assert pay_res.json()["transaction_number"] == "UPI-99887766"

    payments_list = client.get(f"/api/v1/fees/payments?enrollment_id={eid}", headers=auth_headers)
    assert payments_list.status_code == 200
    assert payments_list.json()[0]["transaction_number"] == "UPI-99887766"

    assert (
        client.post(
            "/api/v1/fees/payments",
            headers=auth_headers,
            json={"enrollment_id": eid, "amount_paid": 7000.0},
        ).status_code
        == 400
    )

    # Exam & marks: 85 / 100 => Grade A, pass
    exam_id = client.post(
        "/api/v1/examinations",
        headers=auth_headers,
        json={
            "course_id": cid,
            "title": "Mid-Term",
            "exam_date": "2026-02-20",
            "max_marks": 100.0,
            "passing_marks": 40.0,
        },
    ).json()["id"]

    mark = client.post(
        f"/api/v1/examinations/{exam_id}/marks",
        headers=auth_headers,
        json={"student_id": sid, "marks_obtained": 85.0},
    )
    assert mark.status_code == 201
    assert mark.json()["grade"] == "A"
    assert mark.json()["result_status"] == "pass"

    # Combined student report
    report = client.get(f"/api/v1/students/{sid}/report", headers=auth_headers)
    assert report.status_code == 200
    data = report.json()
    assert data["attendance_summary"]["attendance_percentage"] == 50.0
    assert data["fee_summary"][0]["pending_fee"] == 6000.0
    assert data["exam_performance"][0]["grade"] == "A"

