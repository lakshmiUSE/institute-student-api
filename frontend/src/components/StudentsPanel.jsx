import { useState } from "react";
import { api } from "../api.js";

export default function StudentsPanel({ students, onRefresh, onError, onNotice }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
  });
  const [report, setReport] = useState(null);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (!payload.password.trim()) {
        delete payload.password;
      }
      await api.createStudent(payload);
      setForm({ first_name: "", last_name: "", email: "", phone: "", address: "", password: "" });
      onNotice("Student registered.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleToggleActive(student) {
    try {
      if (student.is_active) {
        await api.deactivateStudent(student.id);
        onNotice(`Student #${student.id} deactivated.`);
      } else {
        await api.updateStudent(student.id, { is_active: true });
        onNotice(`Student #${student.id} reactivated.`);
      }
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleViewReport(studentId) {
    try {
      const data = await api.getStudentReport(studentId);
      setReport(data);
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Register Student</span>
          </div>
          <form className="form-stack" onSubmit={handleCreate}>
            <div className="field">
              <label>First Name</label>
              <input
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Last Name</label>
              <input
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Login Password (optional, min 6 chars)</label>
              <input
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Set password for student portal login"
              />
            </div>
            <button type="submit" className="btn">Save Student</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Student Directory</span>
            <span className="mono" style={{ fontSize: 12 }}>{students.length} total</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">{s.student_code || `#${s.id}`}</td>
                    <td>{s.first_name} {s.last_name}</td>
                    <td className="mono">{s.email}</td>
                    <td className="mono">{s.phone}</td>
                    <td>
                      <span className={s.is_active ? "tag" : "tag tag-muted"}>
                        {s.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewReport(s.id)}
                        >
                          Report
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleActive(s)}
                        >
                          {s.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ color: "#737373" }}>No students registered yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {report && (
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">
              Student Report — {report.student.name} (#{report.student.id})
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setReport(null)}
            >
              Close
            </button>
          </div>
          <div className="kpi-row">
            <div className="kpi-box">
              <div className="kpi-label">Enrollments</div>
              <div className="kpi-value">{report.enrollments.length}</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Attendance %</div>
              <div className="kpi-value">{report.attendance_summary.attendance_percentage}%</div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Pending Fees</div>
              <div className="kpi-value">
                {report.fee_summary.reduce((acc, f) => acc + f.pending_fee, 0).toFixed(2)}
              </div>
            </div>
            <div className="kpi-box">
              <div className="kpi-label">Exams Taken</div>
              <div className="kpi-value">{report.exam_performance.length}</div>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.enrollments.map((e) => (
                  <tr key={e.enrollment_id}>
                    <td>{e.course}</td>
                    <td>{e.batch}</td>
                    <td><span className="tag">{e.status.toUpperCase()}</span></td>
                  </tr>
                ))}
                {report.enrollments.length === 0 && (
                  <tr>
                    <td colSpan="3" style={{ color: "#737373" }}>No enrollments recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

