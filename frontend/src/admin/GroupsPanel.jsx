import { useState } from "react";
import { api } from "../api.js";

export default function GroupsPanel({
  groups,
  mentors,
  students,
  onRefresh,
  onError,
  onNotice,
}) {
  const [form, setForm] = useState({ name: "", description: "", mentor_id: "" });
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [memberGroupId, setMemberGroupId] = useState("");

  function toggleStudent(id) {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    try {
      await api.createGroup({
        name: form.name,
        description: form.description || null,
        mentor_id: form.mentor_id ? Number(form.mentor_id) : null,
        student_ids: selectedStudentIds,
      });
      setForm({ name: "", description: "", mentor_id: "" });
      setSelectedStudentIds([]);
      onNotice("Learner group created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleAddMembers(e) {
    e.preventDefault();
    if (!memberGroupId || selectedStudentIds.length === 0) return;
    try {
      await api.addGroupMembers(Number(memberGroupId), selectedStudentIds);
      setSelectedStudentIds([]);
      onNotice("Students added to group.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleRemoveMember(groupId, studentId) {
    try {
      await api.removeGroupMember(groupId, studentId);
      onNotice("Member removed from group.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleChangeMentor(groupId, mentorId) {
    try {
      await api.assignGroupMentor(groupId, mentorId ? Number(mentorId) : null);
      onNotice("Group mentor updated.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="grid-split">
      <div className="form-stack" style={{ gap: 20 }}>
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Create Learner Group</span></div>
          <form className="form-stack" onSubmit={handleCreateGroup}>
            <div className="field">
              <label>Group Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Group B" required />
            </div>
            <div className="field">
              <label>Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="field">
              <label>Assign Mentor</label>
              <select value={form.mentor_id} onChange={(e) => setForm({ ...form, mentor_id: e.target.value })}>
                <option value="">Unassigned</option>
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.specialization})</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Select Students ({selectedStudentIds.length} selected)</label>
              <div className="list-stack" style={{ maxHeight: 150, overflowY: "auto" }}>
                {students.map((st) => (
                  <label key={st.id} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.includes(st.id)}
                      onChange={() => toggleStudent(st.id)}
                    />
                    {st.student_code || `#${st.id}`} — {st.first_name} {st.last_name}
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn">Create Group</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header"><span className="panel-title">Add Selected Students to Existing Group</span></div>
          <form className="form-stack" onSubmit={handleAddMembers}>
            <div className="field">
              <label>Target Group</label>
              <select value={memberGroupId} onChange={(e) => setMemberGroupId(e.target.value)} required>
                <option value="">Select group</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary">Add Selected Students</button>
          </form>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header"><span className="panel-title">Learner Groups ({groups.length})</span></div>
        <div className="list-stack">
          {groups.map((g) => (
            <div key={g.id} className="panel" style={{ padding: 14 }}>
              <div className="row-actions" style={{ justifyContent: "space-between" }}>
                <div>
                  <strong>{g.name}</strong>
                  <div className="topbar-sub">{g.description || "Independent learner group"}</div>
                </div>
                <select
                  value={g.mentor_id || ""}
                  onChange={(e) => handleChangeMentor(g.id, e.target.value)}
                  style={{ padding: "5px 8px", border: "1px solid #e2e8f0", borderRadius: 6 }}
                >
                  <option value="">No Mentor</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>{m.first_name} {m.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="row-actions" style={{ marginTop: 10 }}>
                {g.members.map((mem) => (
                  <span key={mem.student_id} className="tag">
                    {mem.student_code}: {mem.name}{" "}
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(g.id, mem.student_id)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", fontWeight: 700 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {g.members.length === 0 && <span className="topbar-sub">No members yet.</span>}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
