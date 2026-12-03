import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../components/context/AuthContext";

function getErrorMessage(err) {
  const messages = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account found with these credentials.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed":
      "Network error. Please check your internet connection.",
  };

  return (
    messages[err?.code] ||
    err?.response?.data?.message ||
    err?.message ||
    "Something went wrong. Please try again."
  );
}

export default function EmiAdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const authenticatedUser = await login({
        email: email.trim(),
        password,
      });

      if (authenticatedUser.role !== "emi_admin") {
        await logout();
        throw new Error(
          "Access denied. This account is not an EMI Administrator."
        );
      }

      const fromPath = location.state?.from?.pathname;
      const destination =
        fromPath && fromPath.startsWith("/emi-admin")
          ? fromPath
          : "/emi-admin";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <p className="eyebrow">SHOPSPHERE EMI REVIEW PORTAL</p>
        <h1>EMI Admin Login</h1>
        <p className="muted">
          Sign in with your authorized EMI Reviewer credentials to inspect KYC
          documents and process EMI applications.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <label>
            EMI Admin email
            <input
              required
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="emi-admin@example.com"
              disabled={loading}
            />
          </label>

          <label>
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your EMI admin password"
              disabled={loading}
            />
          </label>

          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="button button-dark full-button"
          >
            {loading ? "Signing in..." : "EMI Admin Sign In"}
          </button>
        </form>

        <p className="auth-switch">
          Store administrator?{" "}
          <Link to="/admin/login">Go to Store Admin Login</Link>
        </p>

        <p className="auth-switch">
          Customer? <Link to="/login">Go to customer login</Link>
        </p>
      </div>
    </main>
  );
}
