export default function StudentCourses({ courses }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">My Courses & Batches</span>
        <span className="mono" style={{ fontSize: 12 }}>{courses.length} enrolled</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Enrollment</th>
              <th>Code</th>
              <th>Course</th>
              <th>Batch</th>
              <th>Trainer</th>
              <th>Schedule</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.enrollment_id}>
                <td className="mono">#{c.enrollment_id}</td>
                <td className="mono">{c.course_code}</td>
                <td>{c.course_name}</td>
                <td>{c.batch_name}</td>
                <td>{c.trainer_name}</td>
                <td className="mono">{c.schedule}</td>
                <td><span className="tag">{c.status.toUpperCase()}</span></td>
              </tr>
            ))}
            {courses.length === 0 && (
              <tr><td colSpan="7" className="topbar-sub">No enrollments found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
