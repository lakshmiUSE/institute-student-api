import VdacLogo from "../components/VdacLogo.jsx";

const STUDENT_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "profile", label: "My Profile" },
  { id: "courses", label: "My Courses" },
  { id: "attendance", label: "Attendance" },
  { id: "fees", label: "Fees" },
  { id: "examinations", label: "Examinations" },
  { id: "results", label: "Results" },
  { id: "notifications", label: "Notifications" },
];

export default function StudentLayout({
  profile,
  activeTab,
  onSelectTab,
  onRefresh,
  onLogout,
  children,
}) {
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : "Student";

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <VdacLogo light />

        <div className="sidebar-profile">
          <div className="sidebar-name">{fullName}</div>
          <div className="sidebar-role">
            [Student] {profile?.student_code ? `• ${profile.student_code}` : ""}
          </div>
        </div>

        <nav className="sidebar-nav">
          {STUDENT_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link ${activeTab === item.id ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button type="button" className="sidebar-link" onClick={onLogout}>
            Logout
          </button>
        </nav>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <div className="topbar-title">Student Dashboard</div>
            <div className="topbar-sub">Your academic journey at VDAC</div>
          </div>
          <div className="topbar-actions">
            <span className="mono" style={{ fontSize: 12 }}>
              Welcome, {fullName}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
              Refresh
            </button>
          </div>
        </header>

        <main className="main-content">{children}</main>

        <footer className="app-footer">
          © 2025 VDAC for Tech Hunters | Initiate | Innovate | Inspire
        </footer>
      </div>
    </div>
  );
}
