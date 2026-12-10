import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  KeyRound,
  Lock,
  Mail,
  Package,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useAuth } from "../components/context/AuthContext";

// ==========================================
// 1. FIREBASE ERROR HANDLING
// ==========================================

function getErrorMessage(err) {
  const messages = {
    "auth/invalid-phone-number":
      "Please enter a valid phone number with country code.",
    "auth/missing-phone-number": "Please enter your phone number.",
    "auth/invalid-verification-code": "Incorrect OTP. Please try again.",
    "auth/code-expired": "Your OTP has expired. Please request a new one.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/quota-exceeded":
      "Firebase SMS quota exceeded. Please try again later.",
    "auth/captcha-check-failed":
      "reCAPTCHA verification failed. Please refresh and try again.",
    "auth/invalid-app-credential":
      "Firebase could not verify this application. Please refresh and try again.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/popup-blocked": "Your browser blocked the Google sign-in popup.",
    "auth/operation-not-allowed":
      "This sign-in method is not enabled in Firebase Console.",
    "auth/unauthorized-domain":
      "This domain is not authorized in Firebase Console.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account found with these credentials.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/network-request-failed":
      "Network error. Please check your internet connection.",
    "auth/account-exists-with-different-credential":
      "An account already exists with a different sign-in method.",
  };

  return (
    messages[err.code] ||
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

// Normalize 10-digit Indian numbers or +<country><number>
function normalizePhoneNumber(raw) {
  const cleaned = raw.replace(/[\s-]/g, "").trim();
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
}

// ==========================================
// 2. CUSTOMER AUTHENTICATION
// ==========================================

function CustomerAuth({ mode }) {
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { sendPhoneOtp, verifyPhoneOtp, signInGoogle } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  function navigateAfterLogin(user) {
    const destination =
      location.state?.from?.pathname ||
      (user.role === "store_admin"
        ? "/admin"
        : user.role === "emi_admin"
          ? "/emi-admin"
          : "/");

    navigate(destination, { replace: true });
  }

  // SEND OTP
  async function handleSendOtp(e) {
    e.preventDefault();
    setError("");

    if (isRegister && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    const formattedPhone = normalizePhoneNumber(phone);

    if (!/^\+[1-9]\d{7,14}$/.test(formattedPhone)) {
      setError(
        "Enter a valid 10-digit mobile number or include country code (e.g. +919876543210).",
      );
      return;
    }

    setLoading(true);

    try {
      await sendPhoneOtp(formattedPhone);
      setPhone(formattedPhone);
      setOtpSent(true);
      setOtp("");
    } catch (err) {
      console.error("OTP request failed:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // VERIFY OTP
  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Please enter the valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const authenticatedUser = await verifyPhoneOtp(
        otp,
        isRegister ? name.trim() : "",
      );

      navigateAfterLogin(authenticatedUser);
    } catch (err) {
      console.error("OTP verification failed:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // GOOGLE SIGN-IN
  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    try {
      const authenticatedUser = await signInGoogle();
      navigateAfterLogin(authenticatedUser);
    } catch (err) {
      console.error("Google sign-in failed:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleChangePhone() {
    setOtpSent(false);
    setOtp("");
    setError("");
  }

  return (
    <main className="ss-auth-page">
      <div className="ss-auth-shell">
        {/* LEFT BRAND PANEL */}
        <aside className="ss-auth-banner">
          <div>
            <Link to="/" className="ss-auth-brand">
              <span className="ss-auth-mark">S</span>
              <span>
                shop<strong>sphere</strong>
                <em>.</em>
              </span>
            </Link>

            <span className="ss-auth-kicker">
              <Sparkles size={13} /> MEMBER ACCESS
            </span>

            <h2>
              {isRegister
                ? "Create your ShopSphere account."
                : "Welcome back to smarter tech shopping."}
            </h2>

            <p className="ss-auth-banner-copy">
              Sign in with a one-time SMS code or Google to manage your orders,
              track deliveries, and apply for instant EMI plans.
            </p>
          </div>

          <div className="ss-auth-perks">
            <div className="ss-auth-perk">
              <Package size={17} />
              <div>
                <strong>Live Order Tracking</strong>
                <span>Real-time dispatch & doorstep delivery updates</span>
              </div>
            </div>

            <div className="ss-auth-perk">
              <CreditCard size={17} />
              <div>
                <strong>Flexible Monthly EMIs</strong>
                <span>Instant eligibility & application tracking</span>
              </div>
            </div>

            <div className="ss-auth-perk">
              <ShieldCheck size={17} />
              <div>
                <strong>100% Authentic Hardware</strong>
                <span>Official brand warranty on every purchase</span>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT FORM PANEL */}
        <section className="ss-auth-form-panel">
          <div className="ss-auth-topbar">
            <Link to="/" className="ss-auth-home-link">
              <ArrowLeft size={15} />
              <span>Back to store</span>
            </Link>

            <span className="ss-auth-secure">
              <Lock size={13} /> Secure Sign-In
            </span>
          </div>

          <div className="ss-auth-head">
            <h1>{isRegister ? "Create Account" : "Sign In"}</h1>
            <p>
              {isRegister
                ? "Join ShopSphere using your mobile number or Google account."
                : "Enter your mobile number for an instant OTP or continue with Google."}
            </p>
          </div>

          {/* PHONE NUMBER FORM */}
          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="ss-auth-stack">
              {isRegister && (
                <label className="ss-auth-field">
                  <span>Full Name *</span>
                  <div className="ss-input-icon-wrap">
                    <UserRound size={16} className="ss-field-ico" />
                    <input
                      required
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      disabled={loading}
                    />
                  </div>
                </label>
              )}

              <label className="ss-auth-field">
                <span>Mobile Number *</span>
                <div className="ss-input-icon-wrap">
                  <Smartphone size={16} className="ss-field-ico" />
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    disabled={loading}
                  />
                </div>
                <small className="ss-field-hint">
                  Enter 10-digit Indian mobile number or include country code
                  (+91).
                </small>
              </label>

              {error && (
                <p className="ss-auth-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="ss-auth-primary-btn"
              >
                {loading ? (
                  "Sending OTP..."
                ) : (
                  <>
                    <span>Request OTP</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* OTP VERIFICATION FORM */
            <form onSubmit={handleVerifyOtp} className="ss-auth-stack">
              <div className="ss-otp-sent-banner">
                <div>
                  <small>Verification code sent to</small>
                  <strong>{phone}</strong>
                </div>
                <button
                  type="button"
                  onClick={handleChangePhone}
                  disabled={loading}
                  className="ss-change-phone-btn"
                >
                  Change
                </button>
              </div>

              <label className="ss-auth-field">
                <span>6-Digit Verification Code *</span>
                <div className="ss-input-icon-wrap">
                  <KeyRound size={16} className="ss-field-ico" />
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className="ss-otp-input"
                    placeholder="••••••"
                    disabled={loading}
                  />
                </div>
              </label>

              {error && (
                <p className="ss-auth-error" role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="ss-auth-primary-btn"
              >
                {loading ? "Verifying OTP..." : "Verify & Continue"}
              </button>
            </form>
          )}

          {/* IMPORTANT: Keep exactly one reCAPTCHA container */}
          <div id="recaptcha-container"></div>

          {/* DIVIDER */}
          <div className="ss-auth-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          {/* GOOGLE SIGN-IN */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="ss-google-btn"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.93 0 10.48s.37 3.01 1.02 4.3l4.01-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
              />
            </svg>
            <span>{loading ? "Please wait..." : "Continue with Google"}</span>
          </button>

          {/* FOOTER LINKS */}
          <div className="ss-auth-links">
            <p>
              {isRegister ? "Already have an account?" : "New to ShopSphere?"}{" "}
              <Link to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>

            <p className="ss-admin-link-row">
              Administrator access?{" "}
              <Link to="/admin/login">Store Admin Login</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

// ==========================================
// 3. ADMIN EMAIL/PASSWORD LOGIN
// ==========================================

export function AdminLogin() {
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

      // Only backend-confirmed store admins can continue
      if (authenticatedUser.role !== "store_admin") {
        await logout();

        throw new Error(
          "Access denied. This account is not a Store Administrator.",
        );
      }

      const fromPath = location.state?.from?.pathname;
      const destination =
        fromPath && fromPath.startsWith("/admin") ? fromPath : "/admin";

      navigate(destination, { replace: true });
    } catch (err) {
      console.error("Admin login failed:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="ss-auth-page">
      <div className="ss-admin-card">
        <div className="ss-auth-topbar">
          <Link to="/login" className="ss-auth-home-link">
            <ArrowLeft size={15} />
            <span>Customer Sign-In</span>
          </Link>

          <span className="ss-admin-badge">
            <ShieldCheck size={13} /> STORE ADMIN
          </span>
        </div>

        <div className="ss-auth-head">
          <span className="ss-auth-eyebrow">SHOPSPHERE ADMINISTRATION</span>
          <h1>Store Admin Login</h1>
          <p>
            Sign in with your authorized Store Administrator credentials to
            manage products and orders.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="ss-auth-stack">
          <label className="ss-auth-field">
            <span>Admin Email Address *</span>
            <div className="ss-input-icon-wrap">
              <Mail size={16} className="ss-field-ico" />
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shopsphere.in"
                disabled={loading}
              />
            </div>
          </label>

          <label className="ss-auth-field">
            <span>Password *</span>
            <div className="ss-input-icon-wrap">
              <Lock size={16} className="ss-field-ico" />
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your admin password"
                disabled={loading}
              />
            </div>
          </label>

          {error && (
            <p className="ss-auth-error" role="alert">
              <AlertCircle size={15} />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ss-auth-primary-btn"
          >
            {loading ? "Signing in..." : "Sign In to Store Admin"}
          </button>
        </form>

        <div className="ss-auth-links">
          <p>
            EMI Application Reviewer?{" "}
            <Link to="/emi-admin/login">Go to EMI Admin Login</Link>
          </p>
          <p className="ss-admin-link-row">
            Shopping as a customer? <Link to="/login">Customer Login</Link>
          </p>
        </div>
      </div>
    </main>
  );
}

// ==========================================
// 4. CUSTOMER LOGIN & REGISTRATION EXPORTS
// ==========================================

export function Login() {
  return <CustomerAuth mode="login" />;
}

export function Register() {
  return <CustomerAuth mode="register" />;
}
