import VdacLogo from "../components/VdacLogo.jsx";

const ADMIN_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "enrollments", label: "Enrollments" },
  { id: "students", label: "Student Management" },
  { id: "programs", label: "Certification Programs" },
  { id: "courses", label: "Course Management" },
  { id: "groups", label: "Group Management" },
  { id: "mentors", label: "Mentor Management" },
  { id: "payments", label: "Payment Management" },
];

export default function AdminLayout({
  activeTab,
  onSelectTab,
  onRefresh,
  onLogout,
  children,
}) {
  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <VdacLogo light />

        <div className="sidebar-profile">
          <div className="sidebar-name">Admin</div>
          <div className="sidebar-role">[Administrator]</div>
        </div>

        <nav className="sidebar-nav">
          {ADMIN_TABS.map((item) => (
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
            <div className="topbar-title">Admin Portal</div>
            <div className="topbar-sub">VDAC Certification & Learning Management</div>
          </div>
          <div className="topbar-actions">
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
