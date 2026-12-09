export default function StudentResults({ results }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">My Exam Results</span>
        <span className="mono" style={{ fontSize: 12 }}>{results.length} results</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Exam ID</th>
              <th>Marks Obtained</th>
              <th>Percentage</th>
              <th>Grade</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td className="mono">#{r.examination_id}</td>
                <td className="mono">{r.marks_obtained}</td>
                <td className="mono">{r.percentage}%</td>
                <td className="mono">{r.grade}</td>
                <td><span className="tag">{r.result_status.toUpperCase()}</span></td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr><td colSpan="5" className="topbar-sub">No exam results published yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
