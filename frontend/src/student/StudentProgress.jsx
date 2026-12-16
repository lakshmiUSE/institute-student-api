export default function StudentProgress({ programs, courses, onOpenCourse }) {
  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Certification Program Progress</span>
        </div>
        <div className="list-stack">
          {programs.map((p) => (
            <div key={p.id} className="list-item">
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{p.name} ({p.code})</div>
                <div className="topbar-sub">{p.total_courses} courses</div>
                <div className="progress-track" style={{ marginTop: 8 }}>
                  <div
                    className={`progress-fill ${p.overall_progress >= 100 ? "done" : ""}`}
                    style={{ width: `${p.overall_progress}%` }}
                  />
                </div>
              </div>
              <span className="mono" style={{ fontWeight: 700 }}>{p.overall_progress}%</span>
            </div>
          ))}
          {programs.length === 0 && (
            <p className="topbar-sub">No certification programs assigned.</p>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">Course-by-Course Breakdown</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course</th>
                <th>Category</th>
                <th>Lessons</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="mono">{c.code}</td>
                  <td>{c.name}</td>
                  <td>{c.category_name}</td>
                  <td className="mono">{c.completed_lessons} / {c.total_lessons}</td>
                  <td className="mono">{c.completion_percentage}%</td>
                  <td><span className="tag">{c.status.replace("_", " ").toUpperCase()}</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenCourse(c.id)}
                    >
                      Open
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
