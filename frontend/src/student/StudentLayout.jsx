import VdacLogo from "../components/VdacLogo.jsx";

const STUDENT_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "courses", label: "Courses" },
  { id: "progress", label: "Learning Progress" },
  { id: "profile", label: "Profile" },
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
            <div className="topbar-title">Student Learning Portal</div>
            <div className="topbar-sub">VDAC Certification Pathway</div>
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
