import { useState } from "react";
import { api } from "../api.js";

export default function ProgramsPanel({
  programs,
  courses,
  onRefresh,
  onError,
  onNotice,
}) {
  const [form, setForm] = useState({ code: "", name: "", description: "" });
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [courseIdToAdd, setCourseIdToAdd] = useState("");

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.createProgram(form);
      setForm({ code: "", name: "", description: "" });
      onNotice("Certification program created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleAssociateCourse(e) {
    e.preventDefault();
    try {
      await api.addProgramCourse(Number(selectedProgramId), {
        course_id: Number(courseIdToAdd),
        sort_order: 1,
      });
      setCourseIdToAdd("");
      onNotice("Course added to certification program.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleRemoveCourse(programId, courseId) {
    try {
      await api.removeProgramCourse(programId, courseId);
      onNotice("Course removed from program.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="grid-split">
      <div className="form-stack" style={{ gap: 20 }}>
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Create Certification Program</span></div>
          <form className="form-stack" onSubmit={handleCreate}>
            <div className="field">
              <label>Program Code</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="FSD-CERT"
                required
              />
            </div>
            <div className="field">
              <label>Program Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full Stack Development Engineer"
                required
              />
            </div>
            <div className="field">
              <label>Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <button type="submit" className="btn">Create Program</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header"><span className="panel-title">Associate Course to Program</span></div>
          <form className="form-stack" onSubmit={handleAssociateCourse}>
            <div className="field">
              <label>Program</label>
              <select
                value={selectedProgramId}
                onChange={(e) => setSelectedProgramId(e.target.value)}
                required
              >
                <option value="">Select program</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Course</label>
              <select
                value={courseIdToAdd}
                onChange={(e) => setCourseIdToAdd(e.target.value)}
                required
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn">Associate Course</button>
          </form>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Certification Programs ({programs.length})</span>
        </div>
        <div className="list-stack">
          {programs.map((p) => (
            <div key={p.id} className="panel" style={{ padding: 14 }}>
              <div className="row-actions" style={{ justifyContent: "space-between" }}>
                <div>
                  <strong>{p.name}</strong> <span className="mono">({p.code})</span>
                  <div className="topbar-sub">{p.enrolled_students_count} students enrolled</div>
                </div>
                <span className={p.is_active ? "tag" : "tag tag-muted"}>
                  {p.is_active ? "ACTIVE" : "INACTIVE"}
                </span>
              </div>
              <div className="row-actions" style={{ marginTop: 10 }}>
                {p.courses.map((c) => (
                  <span key={c.id} className="tag">
                    {c.code}: {c.name}{" "}
                    <button
                      type="button"
                      onClick={() => handleRemoveCourse(p.id, c.id)}
                      style={{ border: "none", background: "transparent", cursor: "pointer", fontWeight: 700 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {p.courses.length === 0 && (
                  <span className="topbar-sub">No courses associated yet.</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
