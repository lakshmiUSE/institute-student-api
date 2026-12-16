import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function CoursesPanel({
  courses,
  categories,
  onRefresh,
  onError,
  onNotice,
}) {
  const [subTab, setSubTab] = useState("details"); // "details" | "categories" | "add" | "content"
  const [filterCategory, setFilterCategory] = useState("");
  const [courseForm, setCourseForm] = useState({
    code: "",
    name: "",
    category_id: "",
    description: "",
  });
  const [catForm, setCatForm] = useState({ name: "", description: "" });
  const [contentCourseId, setContentCourseId] = useState("");
  const [lessons, setLessons] = useState([]);
  const [lessonForm, setLessonForm] = useState({
    title: "",
    description: "",
    video_url: "",
    duration_minutes: "2",
    sort_order: "1",
  });

  useEffect(() => {
    if (contentCourseId) {
      api.listCourseLessons(contentCourseId).then(setLessons).catch((e) => onError(e.message));
    } else {
      setLessons([]);
    }
  }, [contentCourseId]);

  const filteredCourses = filterCategory
    ? courses.filter((c) => String(c.category_id) === String(filterCategory))
    : courses;

  async function handleCreateCourse(e) {
    e.preventDefault();
    try {
      await api.createCourse({
        ...courseForm,
        category_id: Number(courseForm.category_id),
      });
      setCourseForm({ code: "", name: "", category_id: "", description: "" });
      onNotice("Course created (no batch required).");
      setSubTab("details");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    try {
      await api.createCategory(catForm);
      setCatForm({ name: "", description: "" });
      onNotice("Category created.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleAddLesson(e) {
    e.preventDefault();
    if (!contentCourseId) return;
    try {
      await api.createLesson(Number(contentCourseId), {
        ...lessonForm,
        duration_minutes: Number(lessonForm.duration_minutes),
        sort_order: Number(lessonForm.sort_order),
      });
      setLessonForm({ title: "", description: "", video_url: "", duration_minutes: "2", sort_order: String(lessons.length + 2) });
      setLessons(await api.listCourseLessons(contentCourseId));
      onNotice("Lesson added.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="form-stack" style={{ gap: 18 }}>
      <div className="row-actions">
        <button type="button" className={`btn btn-sm ${subTab === "details" ? "" : "btn-secondary"}`} onClick={() => setSubTab("details")}>
          Course Details
        </button>
        <button type="button" className={`btn btn-sm ${subTab === "categories" ? "" : "btn-secondary"}`} onClick={() => setSubTab("categories")}>
          Course Categories
        </button>
        <button type="button" className={`btn btn-sm ${subTab === "add" ? "" : "btn-secondary"}`} onClick={() => setSubTab("add")}>
          Add Course
        </button>
        <button type="button" className={`btn btn-sm ${subTab === "content" ? "" : "btn-secondary"}`} onClick={() => setSubTab("content")}>
          Course Content (Lessons)
        </button>
      </div>

      {subTab === "details" && (
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Course Details ({filteredCourses.length})</span>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{ padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 6 }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Code</th><th>Name</th><th>Category</th><th>Lessons</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{c.code}</td>
                    <td>{c.name}</td>
                    <td><span className="tag">{c.category_name}</span></td>
                    <td className="mono">{c.lesson_count}</td>
                    <td><span className={c.is_active ? "tag" : "tag tag-muted"}>{c.is_active ? "ACTIVE" : "INACTIVE"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === "categories" && (
        <div className="grid-split">
          <section className="panel">
            <div className="panel-header"><span className="panel-title">Add Category</span></div>
            <form className="form-stack" onSubmit={handleCreateCategory}>
              <div className="field">
                <label>Category Name</label>
                <input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} required />
              </div>
              <div className="field">
                <label>Description</label>
                <input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
              </div>
              <button type="submit" className="btn">Create Category</button>
            </form>
          </section>
          <section className="panel">
            <div className="panel-header"><span className="panel-title">Categories ({categories.length})</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Description</th><th>Status</th></tr></thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td><strong>{cat.name}</strong></td>
                      <td className="topbar-sub">{cat.description || "—"}</td>
                      <td><span className="tag">{cat.is_active ? "ACTIVE" : "INACTIVE"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {subTab === "add" && (
        <section className="panel" style={{ maxWidth: 540 }}>
          <div className="panel-header"><span className="panel-title">Add Independent Course</span></div>
          <form className="form-stack" onSubmit={handleCreateCourse}>
            <div className="field">
              <label>Course Code</label>
              <input value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} placeholder="PY101" required />
            </div>
            <div className="field">
              <label>Course Name</label>
              <input value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} placeholder="Python Programming" required />
            </div>
            <div className="field">
              <label>Category</label>
              <select value={courseForm.category_id} onChange={(e) => setCourseForm({ ...courseForm, category_id: e.target.value })} required>
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Description</label>
              <input value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} />
            </div>
            <button type="submit" className="btn">Save Course</button>
          </form>
        </section>
      )}

      {subTab === "content" && (
        <div className="grid-split">
          <section className="panel">
            <div className="panel-header"><span className="panel-title">Add Lesson</span></div>
            <form className="form-stack" onSubmit={handleAddLesson}>
              <div className="field">
                <label>Course</label>
                <select value={contentCourseId} onChange={(e) => setContentCourseId(e.target.value)} required>
                  <option value="">Select course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Lesson Title</label>
                <input value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} required />
              </div>
              <div className="field">
                <label>Embed Video URL (YouTube / Drive)</label>
                <input value={lessonForm.video_url} onChange={(e) => setLessonForm({ ...lessonForm, video_url: e.target.value })} placeholder="https://www.youtube.com/embed/..." required />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Duration (min)</label>
                  <input type="number" min="1" value={lessonForm.duration_minutes} onChange={(e) => setLessonForm({ ...lessonForm, duration_minutes: e.target.value })} />
                </div>
                <div className="field">
                  <label>Order</label>
                  <input type="number" min="1" value={lessonForm.sort_order} onChange={(e) => setLessonForm({ ...lessonForm, sort_order: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn">Add Lesson</button>
            </form>
          </section>

          <section className="panel">
            <div className="panel-header"><span className="panel-title">Lessons ({lessons.length})</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Title</th><th>Duration</th></tr></thead>
                <tbody>
                  {lessons.map((l) => (
                    <tr key={l.id}>
                      <td className="mono">{l.sort_order}</td>
                      <td>{l.title}</td>
                      <td className="mono">{l.duration_minutes}m</td>
                    </tr>
                  ))}
                  {lessons.length === 0 && (
                    <tr><td colSpan="3" className="topbar-sub">Select a course to view its lessons.</td></tr>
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
