import { useState } from "react";
import { api } from "../api.js";

function formatTimestamp(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString();
}

export default function StudentsPanel({
  students,
  programs,
  onRefresh,
  onError,
  onNotice,
}) {
  const [selected, setSelected] = useState(null);
  const [assignProgramId, setAssignProgramId] = useState("");

  async function handleViewDetail(studentId) {
    try {
      setSelected(await api.getAdminStudent(studentId));
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleToggleActive(student) {
    try {
      await api.updateAdminStudent(student.id, { is_active: !student.is_active });
      onNotice(`Student ${student.student_code || `#${student.id}`} updated.`);
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleAssignProgram(e) {
    e.preventDefault();
    if (!selected || !assignProgramId) return;
    try {
      const updated = await api.assignStudentProgram(selected.id, Number(assignProgramId));
      setSelected(updated);
      setAssignProgramId("");
      onNotice("Certification program assigned.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 20 }}>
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
                <th>Enrolled At</th>
                <th>Progress</th>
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
                  <td className="mono">{formatTimestamp(s.enrolled_at || s.created_at)}</td>
                  <td className="mono">{s.overall_progress ?? 0}%</td>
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
                        onClick={() => handleViewDetail(s.id)}
                      >
                        Details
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
                <tr><td colSpan="8" className="topbar-sub">No students yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">
                {selected.first_name} {selected.last_name} ({selected.student_code})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <div className="list-stack">
              <div><strong>Enrolled At:</strong> <span className="mono">{formatTimestamp(selected.enrolled_at || selected.created_at)}</span></div>
              <div>
                <strong>Assigned Programs:</strong>
                {selected.programs?.length ? (
                  <div className="list-stack" style={{ marginTop: 6 }}>
                    {selected.programs.map((p) => (
                      <div key={p.id} className="list-item">
                        <span>{p.name} ({p.code})</span>
                        <span className="mono" style={{ fontSize: 12 }}>{formatTimestamp(p.assigned_date)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  " None"
                )}
              </div>
              <div><strong>Groups:</strong> {selected.groups?.map((g) => g.name).join(", ") || "None"}</div>
            </div>
            <form className="form-stack" onSubmit={handleAssignProgram} style={{ marginTop: 14 }}>
              <div className="field">
                <label>Assign Certification Program</label>
                <select
                  value={assignProgramId}
                  onChange={(e) => setAssignProgramId(e.target.value)}
                  required
                >
                  <option value="">Select program</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn">Assign Program</button>
            </form>
          </section>

          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">Course Progress</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Course</th><th>Lessons</th><th>Progress</th></tr>
                </thead>
                <tbody>
                  {(selected.courses || []).map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td className="mono">{c.completed_lessons} / {c.total_lessons}</td>
                      <td className="mono">{c.completion_percentage}%</td>
                    </tr>
                  ))}
                  {(!selected.courses || selected.courses.length === 0) && (
                    <tr><td colSpan="3" className="topbar-sub">No assigned courses.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
