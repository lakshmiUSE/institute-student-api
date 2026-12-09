export default function StudentDashboard({ dashboard, onNavigate }) {
  const summary = dashboard?.summary || {
    my_courses_count: 0,
    attendance_percentage: 0,
    fee_due: 0,
    latest_result_percentage: 0,
  };
  const myCourses = dashboard?.my_courses || [];
  const activities = dashboard?.recent_activities || [];

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-card-label">My Courses</div>
          <div className="kpi-card-value">{summary.my_courses_count}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-card-label">Attendance</div>
          <div className="kpi-card-value">{summary.attendance_percentage}%</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-card-label">Fee Due</div>
          <div className="kpi-card-value">₹{summary.fee_due}</div>
        </div>
        <div className="kpi-card purple">
          <div className="kpi-card-label">Latest Result</div>
          <div className="kpi-card-value">{summary.latest_result_percentage}%</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">My Courses</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate("courses")}
            >
              View All →
            </button>
          </div>
          <div className="list-stack">
            {myCourses.slice(0, 4).map((c) => (
              <div key={c.enrollment_id} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{c.course_name}</div>
                  <div className="topbar-sub">
                    Batch: {c.batch_name} ({c.schedule})
                  </div>
                </div>
                <span className="tag">{c.status.toUpperCase()}</span>
              </div>
            ))}
            {myCourses.length === 0 && (
              <p className="topbar-sub">No courses enrolled yet.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent Activities</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate("notifications")}
            >
              View All →
            </button>
          </div>
          <div className="list-stack">
            {activities.slice(0, 5).map((item, idx) => (
              <div key={idx} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>{item.title}</div>
                  <div className="topbar-sub">{item.message}</div>
                </div>
                <span className="mono" style={{ fontSize: 12 }}>{item.date}</span>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="topbar-sub">No recent activities yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
