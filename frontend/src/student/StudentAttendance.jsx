export default function StudentAttendance({ attendance }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">My Attendance</span>
        <span className="mono" style={{ fontSize: 12 }}>{attendance.length} records</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Batch ID</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map((a) => (
              <tr key={a.id}>
                <td className="mono">{a.date}</td>
                <td className="mono">#{a.batch_id}</td>
                <td>
                  <span
                    className={`tag ${
                      a.status === "present"
                        ? "tag-present"
                        : a.status === "absent"
                        ? "tag-absent"
                        : ""
                    }`}
                  >
                    {a.status.toUpperCase()}
                  </span>
                </td>
              </tr>
            ))}
            {attendance.length === 0 && (
              <tr><td colSpan="3" className="topbar-sub">No attendance records yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
