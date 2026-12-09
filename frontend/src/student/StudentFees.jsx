export default function StudentFees({ fees }) {
  const summaries = fees?.summaries || [];
  const payments = fees?.payments || [];

  return (
    <div className="form-stack" style={{ gap: 20 }}>
      <section className="panel">
        <div className="panel-header"><span className="panel-title">Fee Summary</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Pending</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.enrollment_id}>
                  <td>{s.course_name}</td>
                  <td className="mono">{s.total_fee}</td>
                  <td className="mono">{s.total_paid}</td>
                  <td className="mono">{s.pending_fee}</td>
                  <td><span className="tag">{s.payment_status.toUpperCase()}</span></td>
                </tr>
              ))}
              {summaries.length === 0 && (
                <tr><td colSpan="5" className="topbar-sub">No fee records yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <span className="panel-title">My Fee Payments</span>
          <span className="mono" style={{ fontSize: 12 }}>{payments.length} entries</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Enrollment</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Transaction Number</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.payment_date}</td>
                  <td className="mono">#{p.enrollment_id}</td>
                  <td className="mono">{p.amount_paid}</td>
                  <td><span className="tag">{p.payment_method.toUpperCase()}</span></td>
                  <td className="mono">{p.transaction_number || "—"}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan="5" className="topbar-sub">No payments recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
