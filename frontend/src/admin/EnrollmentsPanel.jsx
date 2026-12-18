import { useState } from "react";
import { api } from "../api.js";

const STATUS_OPTIONS = [
  "pending",
  "under_review",
  "contacted",
  "payment_pending",
  "payment_verified",
  "approved",
  "rejected",
  "account_created",
];

export default function EnrollmentsPanel({
  enrollments,
  programs,
  onRefresh,
  onError,
  onNotice,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState(null);
  const [followUp, setFollowUp] = useState("");
  const [nextStatus, setNextStatus] = useState("under_review");
  const [initialPassword, setInitialPassword] = useState("");
  const [programId, setProgramId] = useState("");

  const filtered = enrollments.filter((en) => {
    const matchesStatus = !statusFilter || en.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      en.first_name.toLowerCase().includes(term) ||
      en.last_name.toLowerCase().includes(term) ||
      en.email.toLowerCase().includes(term);
    return matchesStatus && matchesSearch;
  });

  function handleSelect(en) {
    setSelected(en);
    setFollowUp(en.follow_up_notes || "");
    setNextStatus(en.status);
    setProgramId(en.program_id ? String(en.program_id) : "");
  }

  async function handleUpdateStatus(e) {
    e.preventDefault();
    if (!selected) return;
    try {
      const updated = await api.updateEnrollmentStatus(selected.id, {
        status: nextStatus,
        follow_up_notes: followUp,
      });
      setSelected(updated);
      onNotice(`Enrollment #${selected.id} updated to ${nextStatus.toUpperCase()}.`);
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleCreateAccount(e) {
    e.preventDefault();
    if (!selected) return;
    try {
      const res = await api.createStudentAccount(selected.id, {
        initial_password: initialPassword,
        program_id: programId ? Number(programId) : null,
      });
      setInitialPassword("");
      onNotice(`Student account created: ${res.student_code} (${res.email})`);
      setSelected(null);
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Candidate Enrollment Requests ({filtered.length})</span>
          <div className="row-actions">
            <input
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 6 }}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 6 }}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>{st.replace("_", " ").toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Candidate</th>
                <th>Email / Phone</th>
                <th>Program / Category</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((en) => (
                <tr key={en.id}>
                  <td className="mono">#{en.id}</td>
                  <td>{en.first_name} {en.last_name}</td>
                  <td>
                    <div className="mono">{en.email}</div>
                    <div className="topbar-sub">{en.phone}</div>
                  </td>
                  <td>
                    <div>{en.program_name || en.course_name || "—"}</div>
                    <div className="topbar-sub">{en.category_name || "All"}</div>
                  </td>
                  <td>
                    <span className={en.has_verified_payment ? "tag tag-present" : "tag tag-muted"}>
                      {en.has_verified_payment ? "VERIFIED" : "UNVERIFIED"}
                    </span>
                  </td>
                  <td><span className="tag">{en.status.replace("_", " ").toUpperCase()}</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleSelect(en)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="topbar-sub">No enrollment requests found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">Enrollment #{selected.id} — Status & Follow-Up</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <div className="form-stack" style={{ marginBottom: 14 }}>
              <div><strong>Candidate:</strong> {selected.first_name} {selected.last_name}</div>
              <div><strong>Comments:</strong> {selected.comments || "None"}</div>
            </div>
            <form className="form-stack" onSubmit={handleUpdateStatus}>
              <div className="field">
                <label>Status</label>
                <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                  {STATUS_OPTIONS.filter((s) => s !== "account_created").map((st) => (
                    <option key={st} value={st}>{st.replace("_", " ").toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Follow-Up Notes</label>
                <input
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                  placeholder="Call summary or remarks"
                />
              </div>
              <button type="submit" className="btn">Update Status</button>
            </form>
          </section>

          <section className="panel">
            <div className="panel-header">
              <span className="panel-title">Create Student Account</span>
            </div>
            <p className="topbar-sub" style={{ marginBottom: 12 }}>
              Requires a <strong>Verified Payment</strong> and <strong>Approved</strong> enrollment status.
            </p>
            <form className="form-stack" onSubmit={handleCreateAccount}>
              <div className="field">
                <label>Initial Student Password (min 6 chars)</label>
                <input
                  type="password"
                  minLength={6}
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="Set initial student password"
                  required
                />
              </div>
              <div className="field">
                <label>Assign Certification Program</label>
                <select value={programId} onChange={(e) => setProgramId(e.target.value)}>
                  <option value="">None</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="btn"
                disabled={Boolean(selected.student_id)}
              >
                {selected.student_id ? "Account Already Created" : "Create Student Account"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
