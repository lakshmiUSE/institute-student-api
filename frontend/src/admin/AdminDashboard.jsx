export default function AdminDashboard({ stats, onNavigate }) {
  const s = stats || {};

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-card-label">Total Students</div>
          <div className="kpi-card-value">{s.total_students ?? 0}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-card-label">Total Courses</div>
          <div className="kpi-card-value">{s.total_courses ?? 0}</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-card-label">Certification Programs</div>
          <div className="kpi-card-value">{s.total_certification_programs ?? 0}</div>
        </div>
        <div className="kpi-card purple">
          <div className="kpi-card-label">Pending Enrollments</div>
          <div className="kpi-card-value">{s.pending_enrollment_requests ?? 0}</div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-card-label">Approved Enrollments</div>
          <div className="kpi-card-value">{s.approved_enrollment_requests ?? 0}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-card-label">Total Groups</div>
          <div className="kpi-card-value">{s.total_groups ?? 0}</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-card-label">Active Mentors</div>
          <div className="kpi-card-value">{s.active_mentors ?? 0}</div>
        </div>
        <div className="kpi-card purple">
          <div className="kpi-card-label">Courses In Progress</div>
          <div className="kpi-card-value">{s.courses_in_progress ?? 0}</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Completion Overview</span>
          </div>
          <div className="list-stack">
            <div className="list-item">
              <span>Completed Courses (across students)</span>
              <strong className="mono">{s.completed_courses ?? 0}</strong>
            </div>
            <div className="list-item">
              <span>Completed Certification Programs</span>
              <strong className="mono">{s.completed_certification_programs ?? 0}</strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Quick Actions</span>
          </div>
          <div className="form-stack">
            <button type="button" className="btn" onClick={() => onNavigate("enrollments")}>
              Review Enrollment Requests
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("payments")}>
              Verify Manual Payments
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("courses")}>
              Manage Courses & Lessons
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("groups")}>
              Manage Groups & Mentors
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
