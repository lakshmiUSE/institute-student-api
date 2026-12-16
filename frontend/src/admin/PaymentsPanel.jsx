import { useState } from "react";
import { api } from "../api.js";

export default function PaymentsPanel({
  payments,
  enrollments,
  onRefresh,
  onError,
  onNotice,
}) {
  const [form, setForm] = useState({
    enrollment_request_id: "",
    amount: "",
    payment_method: "upi",
    transaction_reference: "",
  });

  async function handleCreatePayment(e) {
    e.preventDefault();
    try {
      await api.createPayment({
        enrollment_request_id: Number(form.enrollment_request_id),
        amount: Number(form.amount),
        payment_method: form.payment_method,
        transaction_reference: form.transaction_reference.trim() || null,
      });
      setForm({ enrollment_request_id: "", amount: "", payment_method: "upi", transaction_reference: "" });
      onNotice("Payment recorded.");
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  async function handleStatusChange(paymentId, status) {
    try {
      await api.updatePaymentStatus(paymentId, status);
      onNotice(`Payment #${paymentId} marked ${status.toUpperCase()}.`);
      onRefresh();
    } catch (err) {
      onError(err.message);
    }
  }

  return (
    <div className="grid-split">
      <section className="panel">
        <div className="panel-header"><span className="panel-title">Record Manual Payment</span></div>
        <form className="form-stack" onSubmit={handleCreatePayment}>
          <div className="field">
            <label>Enrollment Request</label>
            <select
              value={form.enrollment_request_id}
              onChange={(e) => setForm({ ...form, enrollment_request_id: e.target.value })}
              required
            >
              <option value="">Select enrollment request</option>
              {enrollments.map((en) => (
                <option key={en.id} value={en.id}>
                  #{en.id} — {en.first_name} {en.last_name} ({en.email})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Amount</label>
            <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          </div>
          <div className="field">
            <label>Payment Method</label>
            <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
            </select>
          </div>
          <div className="field">
            <label>Transaction Reference</label>
            <input
              value={form.transaction_reference}
              onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })}
              placeholder="UPI / Bank reference number"
            />
          </div>
          <button type="submit" className="btn">Record Payment</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header"><span className="panel-title">Payments & Verification ({payments.length})</span></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Req #</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th><th>Verify</th></tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="mono">#{p.id}</td>
                  <td className="mono">#{p.enrollment_request_id}</td>
                  <td className="mono">₹{p.amount}</td>
                  <td><span className="tag">{p.payment_method.toUpperCase()}</span></td>
                  <td className="mono">{p.transaction_reference || "—"}</td>
                  <td>
                    <span className={p.payment_status === "verified" ? "tag tag-present" : "tag"}>
                      {p.payment_status.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {p.payment_status !== "verified" && (
                        <button type="button" className="btn btn-sm" onClick={() => handleStatusChange(p.id, "verified")}>
                          Verify
                        </button>
                      )}
                      {p.payment_status !== "failed" && p.payment_status !== "verified" && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleStatusChange(p.id, "failed")}>
                          Fail
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan="7" className="topbar-sub">No payments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
