import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { registerAdmin } from "../api/admin.js";
import { useAuth } from "../context/AuthContext.jsx";
import { apiErrorMessage } from "../api/client.js";
import { useToast } from "../components/Toast.jsx";
import BrandPanel from "../components/BrandPanel.jsx";

export default function Register() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await registerAdmin(form);
      push("Admin account created. Please sign in.");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't create the account. An admin may already exist."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <BrandPanel
        headline="Set up the admin account."
        sub="This is the one-and-only admin login for your organization — you'll use it to add employees and review attendance."
      />
      <div className="auth-shell__panel">
        <div className="auth-card">
          <h2>Create admin account</h2>
          <p className="auth-card__sub">This can only be done once — no admin account exists yet.</p>

          <form onSubmit={handleSubmit}>
            {error && <div className="error-banner">{error}</div>}

            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" required value={form.name} onChange={update("name")} placeholder="Jordan Lee" />
            </div>

            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={update("email")}
                placeholder="you@company.com"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={update("password")}
                placeholder="At least 6 characters"
              />
            </div>

            <div className="field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                required
                value={form.confirmPassword}
                onChange={update("confirmPassword")}
                placeholder="Re-enter password"
              />
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
              {submitting ? "Creating account…" : "Create admin account"}
            </button>
          </form>

          <div className="auth-card__foot">
            Already set up? <Link to="/login" className="auth-card__foot-link">Sign in instead</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
