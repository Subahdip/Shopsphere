import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import {
  signInWithEmailPassword,
  signInWithGooglePopup,
} from "../services/authApi.js";

function mapFirebaseError(err) {
  const map = {
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/popup-blocked":
      "Your browser blocked the sign-in popup. Please allow popups and try again.",
    "auth/unauthorized-domain":
      "This domain is not authorized in Firebase Console.",
    "auth/operation-not-allowed":
      "This sign-in method is not enabled in Firebase Console.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account found with these credentials.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed":
      "Network error. Please check your internet connection.",
  };
  return map[err?.code] || err?.message || "Could not sign in.";
}

export default function GoogleSignInGate({ isOpen, onClose, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleGoogleSignIn() {
    setError("");
    setLoading(true);
    try {
      await signInWithGooglePopup();
      onSuccess?.();
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSignIn(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailPassword({ email, password });
      onSuccess?.();
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="emi-auth-gate-backdrop" role="dialog" aria-modal="true">
      <div className="emi-auth-gate-modal">
        <button
          type="button"
          className="emi-auth-gate-close"
          aria-label="Close sign-in dialog"
          onClick={onClose}
          disabled={loading}
        >
          <X size={18} />
        </button>

        <div className="emi-auth-gate-icon">
          <ShieldCheck size={24} />
        </div>

        <p className="eyebrow">FINAL STEP</p>
        <h2>Sign in to submit your EMI application</h2>
        <p className="muted">
          Use the same ShopSphere credentials (Google or email & password) so
          your EMI application is linked to your profile for tracking. Your
          selected plan and details will stay right here.
        </p>

        <form className="emi-auth-gate-form" onSubmit={handleEmailSignIn}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={loading}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              disabled={loading}
            />
          </label>

          {error && (
            <div className="emi-auth-gate-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in with Email"}
          </button>
        </form>

        <div className="emi-auth-gate-divider">
          <span>OR</span>
        </div>

        <div className="emi-auth-gate-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Continue with Google"}
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
