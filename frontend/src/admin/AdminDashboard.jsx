export default function AdminDashboard({
  students,
  courses,
  batches,
  enrollments,
  feePayments,
  onNavigate,
}) {
  const totalRevenue = feePayments.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-card-label">Total Students</div>
          <div className="kpi-card-value">{students.length}</div>
        </div>
        <div className="kpi-card green">
          <div className="kpi-card-label">Total Courses</div>
          <div className="kpi-card-value">{courses.length}</div>
        </div>
        <div className="kpi-card amber">
          <div className="kpi-card-label">Total Batches</div>
          <div className="kpi-card-value">{batches.length}</div>
        </div>
        <div className="kpi-card purple">
          <div className="kpi-card-label">Total Revenue</div>
          <div className="kpi-card-value">₹{totalRevenue.toFixed(0)}</div>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Recent Enrollments</span>
            <span className="mono" style={{ fontSize: 12 }}>{enrollments.length} total</span>
          </div>
          <div className="list-stack">
            {enrollments.slice(0, 5).map((en) => (
              <div key={en.id} className="list-item">
                <div>
                  <div style={{ fontWeight: 600 }}>Enrollment #{en.id}</div>
                  <div className="topbar-sub">
                    Student #{en.student_id} • Course #{en.course_id} • Batch #{en.batch_id}
                  </div>
                </div>
                <span className="tag">{en.status.toUpperCase()}</span>
              </div>
            ))}
            {enrollments.length === 0 && (
              <p className="topbar-sub">No enrollments yet.</p>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <span className="panel-title">Quick Actions</span>
          </div>
          <div className="form-stack">
            <button type="button" className="btn" onClick={() => onNavigate("students")}>
              Add Student / View Reports
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("academics")}>
              Create Course / Batch / Enrollment
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate("activities")}>
              Record Attendance / Fee Payment / Exams
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
