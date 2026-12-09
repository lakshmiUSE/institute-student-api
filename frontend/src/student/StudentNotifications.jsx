export default function StudentNotifications({ notifications }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">Notifications & Activity Feed</span>
        <span className="mono" style={{ fontSize: 12 }}>{notifications.length} items</span>
      </div>
      <div className="list-stack">
        {notifications.map((n, idx) => (
          <div key={idx} className="list-item">
            <div>
              <div style={{ fontWeight: 600 }}>{n.title}</div>
              <div className="topbar-sub">{n.message}</div>
            </div>
            <div className="row-actions">
              <span className="tag">{n.type.toUpperCase()}</span>
              <span className="mono" style={{ fontSize: 12 }}>{n.date}</span>
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <p className="topbar-sub">No notifications yet.</p>
        )}
      </div>
    </section>
  );
}
