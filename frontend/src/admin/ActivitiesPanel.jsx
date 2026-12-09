import { useState } from "react";
import { api } from "../api.js";

export default function ActivitiesPanel({
  students,
  courses,
  batches,
  enrollments,
  attendance,
  feePayments = [],
  onRefresh,
  onError,
  onNotice,
}) {
  const [attBatchId, setAttBatchId] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [feeForm, setFeeForm] = useState({
    enrollment_id: "",
    amount_paid: "",
    payment_method: "upi",
    transaction_number: "",
  });
  const [feeSummary, setFeeSummary] = useState(null);
  const needsTransactionNumber = ["upi", "card", "bank_transfer"].includes(
    feeForm.payment_method
  );

  const [examForm, setExamForm] = useState({
    course_id: "",
    title: "",
    exam_date: new Date().toISOString().slice(0, 10),
    max_marks: "100",
    passing_marks: "40",
  });
  const [markForm, setMarkForm] = useState({
    exam_id: "",
    student_id: "",
    marks_obtained: "",
  });
  const [examResults, setExamResults] = useState([]);

  const batchEnrollments = enrollments.filter(
    (en) => String(en.batch_id) === String(attBatchId)
  );
  const studentsById = Object.fromEntries(students.map((s) => [s.id, s]));

  function getAttendanceStatus(studentId) {
    const match = attendance.find(
      (a) =>
        String(a.batch_id) === String(attBatchId) &&
        a.student_id === studentId &&
        a.date === attDate
    );
    return match ? match.status : null;
  }

  async function handleQuickAttendance(studentId, status) {
    try {
      await api.markAttendance({
        student_id: studentId,
        batch_id: Number(attBatchId),
        date: attDate,
        status,
      });
      onNotice(`Marked ${status.toUpperCase()} for student #${studentId}.`);
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleFeePayment(e) {
    e.preventDefault();
    try {
      await api.recordFeePayment({
        enrollment_id: Number(feeForm.enrollment_id),
        amount_paid: Number(feeForm.amount_paid),
        payment_method: feeForm.payment_method,
        transaction_number: needsTransactionNumber
          ? feeForm.transaction_number.trim()
          : null,
      });
      const summary = await api.getFeeSummary(Number(feeForm.enrollment_id));
      setFeeSummary(summary);
      setFeeForm({ ...feeForm, amount_paid: "", transaction_number: "" });
      onNotice("Fee payment recorded.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleCheckFee(enrollmentId) {
    if (!enrollmentId) return;
    try {
      setFeeSummary(await api.getFeeSummary(Number(enrollmentId)));
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleCreateExam(e) {
    e.preventDefault();
    try {
      const created = await api.createExam({
        ...examForm,
        course_id: Number(examForm.course_id),
        max_marks: Number(examForm.max_marks),
        passing_marks: Number(examForm.passing_marks),
      });
      setMarkForm({ ...markForm, exam_id: String(created.id) });
      onNotice(`Exam #${created.id} created.`);
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleRecordMark(e) {
    e.preventDefault();
    try {
      await api.addExamMark(Number(markForm.exam_id), {
        student_id: Number(markForm.student_id),
        marks_obtained: Number(markForm.marks_obtained),
      });
      const results = await api.listExamResults(Number(markForm.exam_id));
      setExamResults(results);
      onNotice("Exam marks recorded.");
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Record Attendance (By Batch)</span></div>
          <div className="form-stack">
            <div className="field">
              <label>Batch</label>
              <select
                value={attBatchId}
                onChange={(e) => setAttBatchId(e.target.value)}
              >
                <option value="">Select batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>#{b.id} {b.name} ({b.schedule})</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
              />
            </div>

            {attBatchId && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Student</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {batchEnrollments.map((en) => {
                      const st = studentsById[en.student_id];
                      const existing = getAttendanceStatus(en.student_id);
                      return (
                        <tr key={en.id}>
                          <td>
                            {st ? `${st.first_name} ${st.last_name}` : `Student #${en.student_id}`}
                            <div className="topbar-sub mono">{st?.student_code || `#${en.student_id}`}</div>
                          </td>
                          <td>
                            {existing ? (
                              <span
                                className={`tag ${
                                  existing === "present"
                                    ? "tag-present"
                                    : existing === "absent"
                                    ? "tag-absent"
                                    : ""
                                }`}
                              >
                                {existing.toUpperCase()}
                              </span>
                            ) : (
                              <div className="row-actions">
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => handleQuickAttendance(en.student_id, "present")}
                                >
                                  Present
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleQuickAttendance(en.student_id, "absent")}
                                >
                                  Absent
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleQuickAttendance(en.student_id, "leave")}
                                >
                                  Leave
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {batchEnrollments.length === 0 && (
                      <tr><td colSpan="2" className="topbar-sub">No students enrolled in this batch.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Attendance Log</span>
            <span className="mono" style={{ fontSize: 12 }}>{attendance.length} entries</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Student</th><th>Batch</th><th>Status</th></tr>
              </thead>
              <tbody>
                {attendance.slice(0, 10).map((a) => (
                  <tr key={a.id}>
                    <td className="mono">{a.date}</td>
                    <td className="mono">#{a.student_id}</td>
                    <td className="mono">#{a.batch_id}</td>
                    <td>
                      <span
                        className={`tag ${
                          a.status === "present"
                            ? "tag-present"
                            : a.status === "absent"
                            ? "tag-absent"
                            : ""
                        }`}
                      >
                        {a.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr><td colSpan="4" style={{ color: "#737373" }}>No attendance recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Fee Payment</span></div>
          <form className="form-stack" onSubmit={handleFeePayment}>
            <div className="field">
              <label>Enrollment</label>
              <select
                value={feeForm.enrollment_id}
                onChange={(e) => {
                  setFeeForm({ ...feeForm, enrollment_id: e.target.value });
                  handleCheckFee(e.target.value);
                }}
                required
              >
                <option value="">Select enrollment</option>
                {enrollments.map((en) => (
                  <option key={en.id} value={en.id}>
                    Enrollment #{en.id} (Student #{en.student_id})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Amount Paid</label>
              <input
                type="number"
                step="0.01"
                value={feeForm.amount_paid}
                onChange={(e) => setFeeForm({ ...feeForm, amount_paid: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Method</label>
              <select
                value={feeForm.payment_method}
                onChange={(e) =>
                  setFeeForm({
                    ...feeForm,
                    payment_method: e.target.value,
                    transaction_number:
                      e.target.value === "cash" ? "" : feeForm.transaction_number,
                  })
                }
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            {needsTransactionNumber && (
              <div className="field">
                <label>Transaction Number</label>
                <input
                  type="text"
                  value={feeForm.transaction_number}
                  onChange={(e) =>
                    setFeeForm({ ...feeForm, transaction_number: e.target.value })
                  }
                  placeholder="Enter UPI / Card / Bank transaction number"
                  maxLength={100}
                  required
                />
              </div>
            )}
            <button type="submit" className="btn">Record Payment</button>
          </form>

          {feeSummary && (
            <div style={{ marginTop: 14, borderTop: "1px solid #d9d9d9", paddingTop: 12 }}>
              <div className="mono" style={{ fontSize: 12 }}>
                Course: {feeSummary.course_name} | Total: {feeSummary.total_fee} | Paid:{" "}
                {feeSummary.total_paid} | Pending: {feeSummary.pending_fee} ({feeSummary.payment_status.toUpperCase()})
              </div>
            </div>
          )}

          <div className="table-wrap" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Enrollment</th>
                  <th>Student</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Transaction Number</th>
                </tr>
              </thead>
              <tbody>
                {feePayments.slice(0, 10).map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.payment_date}</td>
                    <td className="mono">#{p.enrollment_id}</td>
                    <td className="mono">#{p.student_id}</td>
                    <td className="mono">{p.amount_paid}</td>
                    <td><span className="tag">{p.payment_method.toUpperCase()}</span></td>
                    <td className="mono">{p.transaction_number || "—"}</td>
                  </tr>
                ))}
                {feePayments.length === 0 && (
                  <tr><td colSpan="6" style={{ color: "#737373" }}>No fee payments recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header"><span className="panel-title">Examinations & Marks</span></div>
          <form className="form-stack" onSubmit={handleCreateExam} style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Course</label>
              <select
                value={examForm.course_id}
                onChange={(e) => setExamForm({ ...examForm, course_id: e.target.value })}
                required
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Exam Title</label>
              <input
                value={examForm.title}
                onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                placeholder="Mid-Term Assessment"
                required
              />
            </div>
            <button type="submit" className="btn btn-secondary">Create Exam</button>
          </form>

          <form className="form-stack" onSubmit={handleRecordMark}>
            <div className="field">
              <label>Exam ID</label>
              <input
                type="number"
                value={markForm.exam_id}
                onChange={(e) => setMarkForm({ ...markForm, exam_id: e.target.value })}
                placeholder="1"
                required
              />
            </div>
            <div className="field">
              <label>Student</label>
              <select
                value={markForm.student_id}
                onChange={(e) => setMarkForm({ ...markForm, student_id: e.target.value })}
                required
              >
                <option value="">Select student</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>#{s.id} {s.first_name} {s.last_name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Marks Obtained</label>
              <input
                type="number"
                step="0.5"
                value={markForm.marks_obtained}
                onChange={(e) => setMarkForm({ ...markForm, marks_obtained: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn">Record Marks</button>
          </form>

          {examResults.length > 0 && (
            <div className="table-wrap" style={{ marginTop: 14 }}>
              <table>
                <thead>
                  <tr><th>Student</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th></tr>
                </thead>
                <tbody>
                  {examResults.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">#{r.student_id}</td>
                      <td className="mono">{r.marks_obtained}</td>
                      <td className="mono">{r.percentage}%</td>
                      <td className="mono">{r.grade}</td>
                      <td><span className="tag">{r.result_status.toUpperCase()}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

