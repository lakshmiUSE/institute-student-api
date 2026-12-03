import { useState } from "react";
import { api, setRole, setToken } from "../api.js";

export default function AuthGate({ onAuthenticated }) {
  const [role, setAuthRole] = useState("admin");
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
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
        setRole("admin");
        setToken(res.access_token);
        onAuthenticated("admin");
        return;
      }

      if (mode === "register") {
        await api.registerStudentAccount({
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          address: address || null,
          password,
        });
        setMode("login");
        setNotice("Student account created. Sign in with your email and password.");
        return;
      }
      const res = await api.loginStudent(email, password);
      setRole("student");
      setToken(res.access_token);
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
            </>
          ) : (
            <>
              {mode === "register" && (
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
                </>
              )}

              <div className="field">
                <label>Student Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  required
                />
              </div>

              {mode === "register" && (
                <>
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
              )}
            </>
          )}

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              minLength={mode === "register" ? 6 : undefined}
              required
            />
          </div>

          <button type="submit" className="btn">
            {mode === "login"
              ? `Sign In (${role === "admin" ? "Admin" : "Student"})`
              : `Create ${role === "admin" ? "Admin" : "Student"}`}
          </button>
        </form>
      </div>
    </div>
  );
}
