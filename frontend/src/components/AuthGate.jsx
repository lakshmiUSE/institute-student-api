import { useState } from "react";
import { api, setRole, setToken } from "../api.js";

export default function AuthGate({ onAuthenticated }) {
  const [role, setAuthRole] = useState("admin");
  const [mode, setMode] = useState("login"); // "login" | "register" | "forgot"
  const [username, setUsername] = useState("");
  const [studentId, setStudentId] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      if (role === "admin") {
        if (mode === "register") {
          await api.registerAdmin({ username, email, password });
          setMode("login");
          setNotice("Admin registered. Sign in with your credentials.");
          return;
        }
        const res = await api.loginAdmin(username, password);
        setRole("admin", true);
        setToken(res.access_token, true);
        onAuthenticated("admin");
        return;
      }

      if (mode === "register") {
        const created = await api.registerStudentAccount({
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          address: address || null,
          password,
        });
        setStudentId(created.student_code || String(created.id));
        setMode("login");
        setNotice(
          `Student account created (${created.student_code || `#${created.id}`}). Sign in with your Student ID and password.`
        );
        return;
      }

      if (mode === "forgot") {
        const res = await api.forgotStudentPassword({
          student_id: studentId,
          email,
          new_password: newPassword,
        });
        setNewPassword("");
        setMode("login");
        setNotice(res.message || "Password reset successful.");
        return;
      }

      const res = await api.loginStudent(studentId, password, rememberMe);
      setRole("student", rememberMe);
      setToken(res.access_token, rememberMe);
      onAuthenticated("student");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="panel-header">
          <div>
            <div className="brand-title">Institute Ledger</div>
            <div className="brand-sub">{api.baseUrl}</div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
              setNotice("");
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </div>

        <div className="row-actions" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`btn btn-sm ${role === "admin" ? "" : "btn-secondary"}`}
            onClick={() => {
              setAuthRole("admin");
              if (mode === "forgot") setMode("login");
              setError("");
              setNotice("");
            }}
          >
            Admin
          </button>
          <button
            type="button"
            className={`btn btn-sm ${role === "student" ? "" : "btn-secondary"}`}
            onClick={() => {
              setAuthRole("student");
              setError("");
              setNotice("");
            }}
          >
            Student
          </button>
        </div>

        {error && <div className="banner banner-error" style={{ marginBottom: 12 }}>{error}</div>}
        {notice && <div className="banner" style={{ marginBottom: 12 }}>{notice}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          {role === "admin" ? (
            <>
              <div className="field">
                <label>Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                />
              </div>

              {mode === "register" && (
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@institute.edu"
                    required
                  />
                </div>
              )}

              <div className="field">
                <label>Password</label>
                <div className="row-actions">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    minLength={mode === "register" ? 6 : undefined}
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
            </>
          ) : mode === "forgot" ? (
            <>
              <div className="field">
                <label>Student ID (or Email)</label>
                <input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="STU-0001 or 1"
                  required
                />
              </div>
              <div className="field">
                <label>Registered Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  required
                />
              </div>
              <div className="field">
                <label>New Password</label>
                <div className="row-actions">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    minLength={6}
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
            </>
          ) : (
            <>
              {mode === "register" ? (
                <>
                  <div className="field">
                    <label>First Name</label>
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Aarav"
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Last Name</label>
                    <input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Sharma"
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Phone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Address</label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Bengaluru"
                    />
                  </div>
                </>
              ) : (
                <div className="field">
                  <label>Student ID</label>
                  <input
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="STU-0001, ID, or email"
                    required
                  />
                </div>
              )}

              <div className="field">
                <label>Password</label>
                <div className="row-actions">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    minLength={mode === "register" ? 6 : undefined}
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

              {mode === "login" && (
                <div
                  className="row-actions"
                  style={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setMode("forgot");
                      setError("");
                      setNotice("");
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </>
          )}

          <button type="submit" className="btn">
            {mode === "forgot"
              ? "Reset Password"
              : mode === "login"
              ? `Sign In (${role === "admin" ? "Admin" : "Student"})`
              : `Create ${role === "admin" ? "Admin" : "Student"}`}
          </button>
        </form>
      </div>
    </div>
  );
}
