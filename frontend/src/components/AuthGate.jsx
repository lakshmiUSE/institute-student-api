import { useEffect, useState } from "react";
import { api, setRole, setToken } from "../api.js";
import VdacLogo from "./VdacLogo.jsx";

export default function AuthGate({ onAuthenticated }) {
  const [view, setView] = useState("login"); // "login" | "enroll"
  const [role, setAuthRole] = useState("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Public Enrollment Form state
  const [categories, setCategories] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [enrollForm, setEnrollForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    category_id: "",
    program_id: "",
    course_id: "",
    comments: "",
  });

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (view === "enroll") {
      Promise.all([api.getPublicCategories(), api.getPublicPrograms()])
        .then(([cats, progs]) => {
          setCategories(cats || []);
          setPrograms(progs || []);
        })
        .catch(() => {});
    }
  }, [view]);

  // Filter programs & courses by selected category
  const filteredPrograms = enrollForm.category_id
    ? programs.filter((p) =>
        p.courses.some((c) => String(c.category_id) === String(enrollForm.category_id))
      )
    : programs;

  const availableCourses = [];
  const seenCourseIds = new Set();
  for (const p of programs) {
    for (const c of p.courses) {
      if (
        !seenCourseIds.has(c.id) &&
        (!enrollForm.category_id || String(c.category_id) === String(enrollForm.category_id))
      ) {
        seenCourseIds.add(c.id);
        availableCourses.push(c);
      }
    }
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const res = await api.login(identifier, password, role, rememberMe);
      setRole(res.role, rememberMe);
      setToken(res.access_token, rememberMe);
      onAuthenticated(res.role);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEnrollSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.submitPublicEnrollment({
        first_name: enrollForm.first_name.trim(),
        last_name: enrollForm.last_name.trim(),
        email: enrollForm.email.trim(),
        phone: enrollForm.phone.trim(),
        category_id: enrollForm.category_id ? Number(enrollForm.category_id) : null,
        program_id: enrollForm.program_id ? Number(enrollForm.program_id) : null,
        course_id: enrollForm.course_id ? Number(enrollForm.course_id) : null,
        comments: enrollForm.comments.trim() || null,
      });
      setEnrollForm({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        category_id: "",
        program_id: "",
        course_id: "",
        comments: "",
      });
      setNotice(
        "Enrollment request submitted successfully! Our admissions team will contact you to verify payment and create your student account."
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-shell">
        <aside className="auth-aside">
          <div>
            <VdacLogo light />
            <h2>
              {view === "enroll"
                ? "Candidate Enrollment"
                : role === "student"
                ? "Student Portal"
                : "Admin Portal"}
            </h2>
            <p>
              {view === "enroll"
                ? "Submit your interest in a certification program or course. An admin will verify payment and issue your login credentials."
                : role === "student"
                ? "Access your assigned certification program, recorded video lessons, and learning progress."
                : "Manage enrollments, payments, courses, certification programs, groups, and mentors."}
            </p>
          </div>
          <div style={{ fontSize: 12, color: "#93c5fd" }}>
            © 2025 VDAC for Tech Hunters | Initiate | Innovate | Inspire
          </div>
        </aside>

        <div className="auth-card">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                {view === "enroll"
                  ? "Enroll Here"
                  : role === "student"
                  ? "Student Login"
                  : "Admin Login"}
              </div>
              <div className="topbar-sub">
                {view === "enroll"
                  ? "No account password needed — submit your enrollment request"
                  : `Access your ${role} portal`}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setView(view === "login" ? "enroll" : "login");
                setError("");
                setNotice("");
              }}
            >
              {view === "login" ? "Enroll Here" : "Back to Login"}
            </button>
          </div>

          {view === "login" && (
            <div className="row-actions" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`btn btn-sm ${role === "student" ? "" : "btn-secondary"}`}
                onClick={() => {
                  setAuthRole("student");
                  setError("");
                  setNotice("");
                }}
              >
                Student Login
              </button>
              <button
                type="button"
                className={`btn btn-sm ${role === "admin" ? "" : "btn-secondary"}`}
                onClick={() => {
                  setAuthRole("admin");
                  setError("");
                  setNotice("");
                }}
              >
                Admin Login
              </button>
            </div>
          )}

          {error && <div className="banner banner-error" style={{ marginBottom: 12 }}>{error}</div>}
          {notice && <div className="banner" style={{ marginBottom: 12 }}>{notice}</div>}

          {view === "login" ? (
            <form className="form-stack" onSubmit={handleLoginSubmit}>
              <div className="field">
                <label>{role === "student" ? "Student ID or Email" : "Admin Username or Email"}</label>
                <input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={role === "student" ? "STU-0001 or rahul.kumar@gmail.com" : "admin1 or admin1@gmail.com"}
                  required
                />
              </div>

              <div className="field">
                <label>Password</label>
                <div className="row-actions">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember Me
              </label>

              <button type="submit" className="btn">
                Login ({role === "admin" ? "Admin" : "Student"})
              </button>
            </form>
          ) : (
            <form className="form-stack" onSubmit={handleEnrollSubmit}>
              <div className="grid-2">
                <div className="field">
                  <label>First Name</label>
                  <input
                    value={enrollForm.first_name}
                    onChange={(e) => setEnrollForm({ ...enrollForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Last Name</label>
                  <input
                    value={enrollForm.last_name}
                    onChange={(e) => setEnrollForm({ ...enrollForm, last_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={enrollForm.email}
                    onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input
                    value={enrollForm.phone}
                    onChange={(e) => setEnrollForm({ ...enrollForm, phone: e.target.value })}
                    placeholder="9876543210"
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label>Course Category</label>
                <select
                  value={enrollForm.category_id}
                  onChange={(e) =>
                    setEnrollForm({
                      ...enrollForm,
                      category_id: e.target.value,
                      program_id: "",
                      course_id: "",
                    })
                  }
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Certification Program</label>
                <select
                  value={enrollForm.program_id}
                  onChange={(e) => setEnrollForm({ ...enrollForm, program_id: e.target.value })}
                >
                  <option value="">Select Certification Program</option>
                  {filteredPrograms.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Individual Course (Optional)</label>
                <select
                  value={enrollForm.course_id}
                  onChange={(e) => setEnrollForm({ ...enrollForm, course_id: e.target.value })}
                >
                  <option value="">Select Individual Course</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Comments or Additional Requirements</label>
                <input
                  value={enrollForm.comments}
                  onChange={(e) => setEnrollForm({ ...enrollForm, comments: e.target.value })}
                  placeholder="Preferred schedule, background, or questions"
                />
              </div>
              <button type="submit" className="btn">Submit Enrollment Request</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
