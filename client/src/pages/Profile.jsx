import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CreditCard,
  LayoutDashboard,
  Mail,
  Package,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "../components/context/AuthContext";
import { auth } from "../services/firebase";

export default function Profile() {
  const { user } = useAuth();
  const firebaseUser = auth.currentUser;

  const fullName =
    user?.name ||
    firebaseUser?.displayName ||
    (user?.email ? user.email.split("@")[0] : "ShopSphere Member");
  const email = user?.email || firebaseUser?.email || "Not available";
  const isAdmin = ["store_admin", "emi_admin", "admin"].includes(user?.role);
  const adminDashboardPath =
    user?.role === "emi_admin" ? "/emi-admin" : "/admin";
  const roleLabel =
    user?.role === "store_admin"
      ? "Store Administrator"
      : user?.role === "emi_admin"
        ? "EMI Administrator"
        : user?.role === "admin"
          ? "Administrator"
          : "Verified Customer";

  return (
    <main className="container page-section profile-page">
      <div className="emi-page-header">
        <div>
          <p className="eyebrow">YOUR ACCOUNT / PROFILE</p>
          <h1 className="page-heading">
            Account Profile<span>.</span>
          </h1>
          <p className="muted">
            {isAdmin
              ? "View your registered ShopSphere administrator details and jump back to your dashboard."
              : "View your registered ShopSphere account details and jump to your orders or EMI applications."}
          </p>
        </div>

        <span className="status-pill profile-role-pill">
          <ShieldCheck size={14} />
          {roleLabel}
        </span>
      </div>

      <div className="profile-grid">
        <section className="summary-card profile-details-card">
          <h2>Personal Information</h2>

          <div className="profile-field-list">
            <div className="profile-field-row">
              <span className="profile-field-label">
                <UserRound size={15} />
                Full Name
              </span>
              <strong>{fullName}</strong>
            </div>

            <div className="profile-field-row">
              <span className="profile-field-label">
                <Mail size={15} />
                Email Address
              </span>
              <strong>{email}</strong>
            </div>

            <div className="profile-field-row">
              <span className="profile-field-label">
                <ShieldCheck size={15} />
                Member Status
              </span>
              <strong>Active · {roleLabel}</strong>
            </div>
          </div>
        </section>

        <section className="summary-card profile-links-card">
          <h2>Quick Links</h2>
          <p className="muted">
            {isAdmin
              ? "Return to your administration workspace."
              : "Access your purchase history or track submitted EMI applications."}
          </p>

          <div className="profile-quick-links">
            {isAdmin ? (
              <Link to={adminDashboardPath} className="profile-quick-link">
                <span className="profile-quick-link-copy">
                  <LayoutDashboard size={18} />
                  <span>
                    <strong>Admin Dashboard</strong>
                    <small>
                      {user?.role === "emi_admin"
                        ? "Review EMI applications and KYC documents"
                        : "Manage store products and customer orders"}
                    </small>
                  </span>
                </span>
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/orders" className="profile-quick-link">
                  <span className="profile-quick-link-copy">
                    <Package size={18} />
                    <span>
                      <strong>Orders</strong>
                      <small>Track purchases and delivery status</small>
                    </span>
                  </span>
                  <ArrowRight size={16} />
                </Link>

                <Link to="/my-emi-applications" className="profile-quick-link">
                  <span className="profile-quick-link-copy">
                    <CreditCard size={18} />
                    <span>
                      <strong>My EMIs</strong>
                      <small>View EMI verification &amp; review updates</small>
                    </span>
                  </span>
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
