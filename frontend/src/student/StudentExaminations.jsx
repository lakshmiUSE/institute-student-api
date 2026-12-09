export default function StudentExaminations({ examinations }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">My Examinations</span>
        <span className="mono" style={{ fontSize: 12 }}>{examinations.length} exams</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Course</th>
              <th>Title</th>
              <th>Exam Date</th>
              <th>Max Marks</th>
              <th>Passing Marks</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {examinations.map((ex) => (
              <tr key={ex.id}>
                <td className="mono">#{ex.id}</td>
                <td>{ex.course_name}</td>
                <td>{ex.title}</td>
                <td className="mono">{ex.exam_date}</td>
                <td className="mono">{ex.max_marks}</td>
                <td className="mono">{ex.passing_marks}</td>
                <td>
                  <span className={ex.attempted ? "tag" : "tag tag-muted"}>
                    {ex.attempted ? "ATTEMPTED" : "UPCOMING"}
                  </span>
                </td>
              </tr>
            ))}
            {examinations.length === 0 && (
              <tr><td colSpan="7" className="topbar-sub">No examinations scheduled for your courses.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
