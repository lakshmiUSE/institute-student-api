import { useState } from "react";
import { api } from "../api.js";

export default function MentorsPanel({ mentors, onRefresh, onError, onNotice }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    specialization: "",
  });

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.createMentor(form);
      setForm({ first_name: "", last_name: "", email: "", phone: "", specialization: "" });
      onNotice("Mentor created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleToggle(m) {
    try {
      await api.updateMentor(m.id, { is_active: !m.is_active });
      onNotice("Mentor status updated.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="grid-split">
      <section className="panel">
        <div className="panel-header"><span className="panel-title">Add Mentor</span></div>
        <form className="form-stack" onSubmit={handleCreate}>
          <div className="field">
            <label>First Name</label>
            <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Last Name</label>
            <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="field">
            <label>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <div className="field">
            <label>Specialization</label>
            <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Python & FastAPI" required />
          </div>
          <button type="submit" className="btn">Save Mentor</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header"><span className="panel-title">Mentors ({mentors.length})</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Specialization</th><th>Groups</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {mentors.map((m) => (
                <tr key={m.id}>
                  <td>{m.first_name} {m.last_name}</td>
                  <td className="mono">{m.email}</td>
                  <td>{m.specialization}</td>
                  <td className="mono">{m.groups_count}</td>
                  <td><span className={m.is_active ? "tag" : "tag tag-muted"}>{m.is_active ? "ACTIVE" : "INACTIVE"}</span></td>
                  <td>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleToggle(m)}>
                      {m.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
