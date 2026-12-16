export default function StudentDashboard({ dashboard, onNavigate, onOpenCourse }) {
  const summary = dashboard?.summary || {
    assigned_program_name: "Not Assigned",
    total_courses: 0,
    not_started_courses: 0,
    in_progress_courses: 0,
    completed_courses: 0,
    overall_progress: 0,
  };
  const courses = dashboard?.courses || [];
  const recentActivity = dashboard?.recent_activity || [];
  const continueCourse = dashboard?.continue_learning;

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title">Assigned Certification Program</div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              {summary.assigned_program_name}
            </div>
          </div>
          {continueCourse && (
            <button
              type="button"
              className="btn"
              onClick={() => onOpenCourse(continueCourse.id)}
            >
              Continue Learning: {continueCourse.name} →
            </button>
          )}
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${summary.overall_progress >= 100 ? "done" : ""}`}
            style={{ width: `${summary.overall_progress}%` }}
          />
        </div>
        <div className="topbar-sub" style={{ marginTop: 6 }}>
          Overall Certification Progress: <strong>{summary.overall_progress}%</strong>
        </div>
      </section>

      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-card-label">Total Assigned Courses</div>
          <div className="kpi-card-value">{summary.total_courses}</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-card-label">In Progress</div>
          <div className="kpi-card-value">{summary.in_progress_courses}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-card-label">Completed</div>
          <div className="kpi-card-value">{summary.completed_courses}</div>
        </div>
        <div className="kpi-card purple">
          <div className="kpi-card-label">Not Started</div>
          <div className="kpi-card-value">{summary.not_started_courses}</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Course Progress</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate("courses")}
            >
              View All Courses →
            </button>
          </div>
          <div className="list-stack">
            {courses.map((c) => (
              <div
                key={c.id}
                className="list-item"
                style={{ cursor: "pointer" }}
                onClick={() => onOpenCourse(c.id)}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <div className="topbar-sub">{c.category_name} • {c.completed_lessons}/{c.total_lessons} lessons</div>
                </div>
                <span className="tag">{c.completion_percentage}%</span>
              </div>
            ))}
            {courses.length === 0 && (
              <p className="topbar-sub">No courses assigned yet.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent Learning Activity</span>
          </div>
          <div className="list-stack">
            {recentActivity.map((item, idx) => (
              <div key={idx} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{item.lesson_title}</div>
                  <div className="topbar-sub">{item.course_name} • Completed</div>
                </div>
                <span className="mono" style={{ fontSize: 12 }}>
                  {String(item.completed_at).slice(0, 10)}
                </span>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="topbar-sub">Complete your first lesson to track activity.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
