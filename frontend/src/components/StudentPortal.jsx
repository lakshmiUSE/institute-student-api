import { useState } from "react";
import { api } from "../api.js";

export default function StudentPortal({
  profile,
  enrollments,
  attendance,
  fees,
  examResults,
  report,
  onRefresh,
  onError,
  onNotice,
}) {
  const [feeForm, setFeeForm] = useState({
    enrollment_id: "",
    amount_paid: "",
    payment_method: "upi",
    transaction_number: "",
  });

  const needsTransactionNumber = ["upi", "card", "bank_transfer"].includes(
    feeForm.payment_method
  );

  async function handlePayFee(e) {
    e.preventDefault();
    try {
      await api.payStudentFee({
        enrollment_id: Number(feeForm.enrollment_id),
        amount_paid: Number(feeForm.amount_paid),
        payment_method: feeForm.payment_method,
        transaction_number: needsTransactionNumber
          ? feeForm.transaction_number.trim()
          : null,
      });
      setFeeForm({ ...feeForm, amount_paid: "", transaction_number: "" });
      onNotice("Fee payment recorded.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  const summaries = fees?.summaries || [];
  const payments = fees?.payments || [];
  const pendingTotal = summaries.reduce((acc, f) => acc + f.pending_fee, 0);

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      {profile && (
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">
              Student Portal — {profile.first_name} {profile.last_name} (#{profile.id})
            </span>
            <span className="mono" style={{ fontSize: 12 }}>{profile.email}</span>
          </div>
          <div className="kpi-row">
            <div className="kpi-box">
              <div className="kpi-label">Enrollments</div>
              <div className="kpi-value">{enrollments.length}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Attendance %</div>
              <div className="kpi-value">
                {report?.attendance_summary?.attendance_percentage ?? 0}%
              </div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Pending Fees</div>
              <div className="kpi-value">{pendingTotal.toFixed(2)}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Exams Taken</div>
              <div className="kpi-value">{examResults.length}</div>
            </div>
          </div>
        </section>
      )}

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Pay Fee</span></div>
          <form className="form-stack" onSubmit={handlePayFee}>
            <div className="field">
              <label>Enrollment</label>
              <select
                value={feeForm.enrollment_id}
                onChange={(e) => setFeeForm({ ...feeForm, enrollment_id: e.target.value })}
                required
              >
                <option value="">Select enrollment</option>
                {enrollments.map((en) => (
                  <option key={en.enrollment_id} value={en.enrollment_id}>
                    #{en.enrollment_id} — {en.course_name} ({en.batch_name})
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
            <button type="submit" className="btn">Submit Payment</button>
          </form>

          {summaries.length > 0 && (
            <div className="table-wrap" style={{ marginTop: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Pending</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summaries.map((s) => (
                    <tr key={s.enrollment_id}>
                      <td>{s.course_name}</td>
                      <td className="mono">{s.total_fee}</td>
                      <td className="mono">{s.total_paid}</td>
                      <td className="mono">{s.pending_fee}</td>
                      <td><span className="tag">{s.payment_status.toUpperCase()}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">My Fee Payments</span>
            <span className="mono" style={{ fontSize: 12 }}>{payments.length} entries</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Enrollment</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Transaction Number</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.payment_date}</td>
                    <td className="mono">#{p.enrollment_id}</td>
                    <td className="mono">{p.amount_paid}</td>
                    <td><span className="tag">{p.payment_method.toUpperCase()}</span></td>
                    <td className="mono">{p.transaction_number || "—"}</td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan="5" style={{ color: "#737373" }}>No payments recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">My Enrollments</span></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Schedule</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((en) => (
                  <tr key={en.enrollment_id}>
                    <td>{en.course_name}</td>
                    <td>{en.batch_name}</td>
                    <td className="mono">{en.schedule}</td>
                    <td><span className="tag">{en.status.toUpperCase()}</span></td>
                  </tr>
                ))}
                {enrollments.length === 0 && (
                  <tr><td colSpan="4" style={{ color: "#737373" }}>No enrollments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header"><span className="panel-title">Attendance & Exam Results</span></div>
          <div className="table-wrap" style={{ marginBottom: 14 }}>
            <table>
              <thead>
                <tr><th>Date</th><th>Batch</th><th>Status</th></tr>
              </thead>
              <tbody>
                {attendance.slice(0, 8).map((a) => (
                  <tr key={a.id}>
                    <td className="mono">{a.date}</td>
                    <td className="mono">#{a.batch_id}</td>
                    <td><span className="tag">{a.status.toUpperCase()}</span></td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr><td colSpan="3" style={{ color: "#737373" }}>No attendance records.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Exam ID</th><th>Marks</th><th>%</th><th>Grade</th><th>Result</th></tr>
              </thead>
              <tbody>
                {examResults.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">#{r.examination_id}</td>
                    <td className="mono">{r.marks_obtained}</td>
                    <td className="mono">{r.percentage}%</td>
                    <td className="mono">{r.grade}</td>
                    <td><span className="tag">{r.result_status.toUpperCase()}</span></td>
                  </tr>
                ))}
                {examResults.length === 0 && (
                  <tr><td colSpan="5" style={{ color: "#737373" }}>No exam results yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
