import { useState } from "react";
import { api } from "../api.js";

export default function AcademicsPanel({
  students,
  courses,
  batches,
  enrollments,
  onRefresh,
  onError,
  onNotice,
}) {
  const [courseForm, setCourseForm] = useState({
    code: "",
    name: "",
    duration_weeks: "8",
    fee_amount: "10000",
  });
  const [batchForm, setBatchForm] = useState({
    course_id: "",
    name: "",
    trainer_name: "",
    schedule: "",
    start_date: new Date().toISOString().slice(0, 10),
    max_capacity: "30",
  });
  const [enrollForm, setEnrollForm] = useState({
    student_id: "",
    course_id: "",
    batch_id: "",
  });

  async function handleCreateCourse(e) {
    e.preventDefault();
    try {
      await api.createCourse({
        ...courseForm,
        duration_weeks: Number(courseForm.duration_weeks),
        fee_amount: Number(courseForm.fee_amount),
      });
      setCourseForm({ code: "", name: "", duration_weeks: "8", fee_amount: "10000" });
      onNotice("Course created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleCreateBatch(e) {
    e.preventDefault();
    try {
      await api.createBatch({
        ...batchForm,
        course_id: Number(batchForm.course_id),
        max_capacity: Number(batchForm.max_capacity),
      });
      setBatchForm({ ...batchForm, name: "", trainer_name: "", schedule: "" });
      onNotice("Batch created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleEnroll(e) {
    e.preventDefault();
    try {
      await api.createEnrollment({
        student_id: Number(enrollForm.student_id),
        course_id: Number(enrollForm.course_id),
        batch_id: Number(enrollForm.batch_id),
      });
      onNotice("Student enrolled.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Create Course</span></div>
          <form className="form-stack" onSubmit={handleCreateCourse}>
            <div className="field">
              <label>Code</label>
              <input
                value={courseForm.code}
                onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                placeholder="PY101"
                required
              />
            </div>
            <div className="field">
              <label>Course Name</label>
              <input
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                placeholder="Python FastAPI"
                required
              />
            </div>
            <div className="field">
              <label>Duration (Weeks)</label>
              <input
                type="number"
                value={courseForm.duration_weeks}
                onChange={(e) => setCourseForm({ ...courseForm, duration_weeks: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label>Fee Amount</label>
              <input
                type="number"
                value={courseForm.fee_amount}
                onChange={(e) => setCourseForm({ ...courseForm, fee_amount: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn">Save Course</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Courses</span>
            <span className="mono" style={{ fontSize: 12 }}>{courses.length} total</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Code</th><th>Name</th><th>Weeks</th><th>Fee</th></tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.id}</td>
                    <td className="mono">{c.code}</td>
                    <td>{c.name}</td>
                    <td className="mono">{c.duration_weeks}</td>
                    <td className="mono">{c.fee_amount.toFixed(2)}</td>
                  </tr>
                ))}
                {courses.length === 0 && (
                  <tr><td colSpan="5" style={{ color: "#737373" }}>No courses created.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header"><span className="panel-title">Create Batch</span></div>
          <form className="form-stack" onSubmit={handleCreateBatch}>
            <div className="field">
              <label>Course</label>
              <select
                value={batchForm.course_id}
                onChange={(e) => setBatchForm({ ...batchForm, course_id: e.target.value })}
                required
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Batch Name</label>
              <input
                value={batchForm.name}
                onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                placeholder="Morning A"
                required
              />
            </div>
            <div className="field">
              <label>Trainer Name</label>
              <input
                value={batchForm.trainer_name}
                onChange={(e) => setBatchForm({ ...batchForm, trainer_name: e.target.value })}
                placeholder="Priya Nair"
                required
              />
            </div>
            <div className="field">
              <label>Schedule</label>
              <input
                value={batchForm.schedule}
                onChange={(e) => setBatchForm({ ...batchForm, schedule: e.target.value })}
                placeholder="Mon-Fri 09:00-11:00"
                required
              />
            </div>
            <div className="field">
              <label>Start Date</label>
              <input
                type="date"
                value={batchForm.start_date}
                onChange={(e) => setBatchForm({ ...batchForm, start_date: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn">Save Batch</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header"><span className="panel-title">Enroll Student</span></div>
          <form className="form-stack" onSubmit={handleEnroll} style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Student</label>
              <select
                value={enrollForm.student_id}
                onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}
                required
              >
                <option value="">Select student</option>
                {students.filter((s) => s.is_active).map((s) => (
                  <option key={s.id} value={s.id}>#{s.id} {s.first_name} {s.last_name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Course</label>
              <select
                value={enrollForm.course_id}
                onChange={(e) => setEnrollForm({ ...enrollForm, course_id: e.target.value })}
                required
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Batch</label>
              <select
                value={enrollForm.batch_id}
                onChange={(e) => setEnrollForm({ ...enrollForm, batch_id: e.target.value })}
                required
              >
                <option value="">Select batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>#{b.id} {b.name} ({b.trainer_name})</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn">Enroll</button>
          </form>

          <div className="panel-header">
            <span className="panel-title">Recent Enrollments</span>
            <span className="mono" style={{ fontSize: 12 }}>{enrollments.length} total</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Student</th><th>Course</th><th>Batch</th><th>Status</th></tr>
              </thead>
              <tbody>
                {enrollments.map((en) => (
                  <tr key={en.id}>
                    <td className="mono">{en.id}</td>
                    <td className="mono">#{en.student_id}</td>
                    <td className="mono">#{en.course_id}</td>
                    <td className="mono">#{en.batch_id}</td>
                    <td><span className="tag">{en.status.toUpperCase()}</span></td>
                  </tr>
                ))}
                {enrollments.length === 0 && (
                  <tr><td colSpan="5" style={{ color: "#737373" }}>No enrollments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

