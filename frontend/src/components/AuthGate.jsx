import { useState } from "react";
import { api, setToken } from "../api.js";

export default function AuthGate({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      if (mode === "register") {
        await api.registerAdmin({ username, email, password });
        setMode("login");
        setNotice("Admin registered. Sign in with your credentials.");
        return;
      }
      const res = await api.loginAdmin(username, password);
      setToken(res.access_token);
      onAuthenticated();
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
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </div>

        {error && <div className="banner banner-error" style={{ marginBottom: 12 }}>{error}</div>}
        {notice && <div className="banner" style={{ marginBottom: 12 }}>{notice}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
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
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
            />
          </div>

          <button type="submit" className="btn">
            {mode === "login" ? "Sign In" : "Create Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

