import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function StudentProfile({ profile, onRefresh, onError, onNotice }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    address: "",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        phone: profile.phone || "",
        address: profile.address || "",
      });
    }
  }, [profile]);

  async function handleSave(e) {
    e.preventDefault();
    try {
      await api.updateStudentProfile({
        first_name: form.first_name,
        last_name: form.last_name,
        phone: form.phone,
        address: form.address || null,
      });
      onNotice("Profile updated.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="grid-split">
      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Student Details</span>
        </div>
        <div className="form-stack">
          <div><strong>Student ID:</strong> <span className="mono">{profile?.student_code || `#${profile?.id}`}</span></div>
          <div><strong>Email:</strong> <span className="mono">{profile?.email}</span></div>
          <div><strong>Status:</strong> <span className="tag">{profile?.is_active ? "ACTIVE" : "INACTIVE"}</span></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Edit My Profile</span>
        </div>
        <form className="form-stack" onSubmit={handleSave}>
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
          <button type="submit" className="btn">Save Profile</button>
        </form>
      </section>
    </div>
  );
}
