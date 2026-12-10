import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  CreditCard,
  Headphones,
  LayoutDashboard,
  Lock,
  Mail,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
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

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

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
          : "Verified Member";

  return (
    <main className="ss-prof-page">
      <div className="ss-prof-wrap">
        {/* Top Breadcrumb */}
        <div className="ss-prof-topbar">
          <nav className="ss-prof-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <strong>Your Account</strong>
          </nav>

          <span className="ss-prof-role-pill">
            <ShieldCheck size={14} />
            <span>{roleLabel}</span>
          </span>
        </div>

        {/* Sleek Account Hero Card */}
        <section className="ss-prof-hero">
          <div className="ss-prof-identity">
            <div className="ss-prof-avatar">{initials || "SS"}</div>

            <div>
              <span className="ss-prof-eyebrow">
                <Sparkles size={12} /> SHOPSPHERE ACCOUNT HUB
              </span>
              <h1>{fullName}</h1>
              <p className="ss-prof-email">
                <Mail size={14} />
                <span>{email}</span>
                <span className="ss-verified-tag">
                  <BadgeCheck size={13} /> Active
                </span>
              </p>
            </div>
          </div>

          <div className="ss-prof-hero-cta">
            {isAdmin ? (
              <Link to={adminDashboardPath} className="ss-prof-primary-btn">
                <LayoutDashboard size={16} />
                <span>Open Admin Workspace</span>
                <ArrowUpRight size={16} />
              </Link>
            ) : (
              <Link to="/shop" className="ss-prof-primary-btn">
                <ShoppingBag size={16} />
                <span>Browse Store Deals</span>
                <ArrowUpRight size={16} />
              </Link>
            )}
          </div>
        </section>

        {/* Main 2-Column Account Grid */}
        <div className="ss-prof-grid">
          {/* LEFT: REGISTERED ACCOUNT DETAILS */}
          <section className="ss-prof-card">
            <div className="ss-prof-card-head">
              <div>
                <h2>Login & Profile Details</h2>
                <p>Your registered ShopSphere credentials and status.</p>
              </div>
              <Lock size={16} className="ss-muted-ico" />
            </div>

            <div className="ss-prof-fields">
              <div className="ss-prof-field-row">
                <div className="ss-prof-field-label">
                  <UserRound size={15} />
                  <span>Full Name</span>
                </div>
                <strong>{fullName}</strong>
              </div>

              <div className="ss-prof-field-row">
                <div className="ss-prof-field-label">
                  <Mail size={15} />
                  <span>Email Address</span>
                </div>
                <strong>{email}</strong>
              </div>

              <div className="ss-prof-field-row">
                <div className="ss-prof-field-label">
                  <ShieldCheck size={15} />
                  <span>Account Role & Status</span>
                </div>
                <strong className="ss-status-active">
                  Active · {roleLabel}
                </strong>
              </div>
            </div>

            <div className="ss-prof-security-note">
              <ShieldCheck size={15} />
              <span>
                Your ShopSphere profile is synced securely with Firebase
                Authentication.
              </span>
            </div>
          </section>

          {/* RIGHT: QUICK ACTION TILES */}
          <section className="ss-prof-card">
            <div className="ss-prof-card-head">
              <div>
                <h2>Quick Access</h2>
                <p>
                  {isAdmin
                    ? "Jump straight into your administration tools."
                    : "Track orders, review EMI status, or continue shopping."}
                </p>
              </div>
            </div>

            <div className="ss-prof-links">
              {isAdmin ? (
                <Link to={adminDashboardPath} className="ss-prof-action-tile">
                  <div className="ss-tile-icon ss-tile-indigo">
                    <LayoutDashboard size={20} />
                  </div>
                  <div className="ss-tile-copy">
                    <strong>Admin Dashboard</strong>
                    <span>
                      {user?.role === "emi_admin"
                        ? "Review EMI applications and KYC verification"
                        : "Manage store catalog, inventory, and customer orders"}
                    </span>
                  </div>
                  <ArrowRight size={17} className="ss-tile-arrow" />
                </Link>
              ) : (
                <>
                  <Link to="/orders" className="ss-prof-action-tile">
                    <div className="ss-tile-icon ss-tile-indigo">
                      <Package size={20} />
                    </div>
                    <div className="ss-tile-copy">
                      <strong>Your Orders</strong>
                      <span>
                        Track live shipments, view invoices, and manage returns
                      </span>
                    </div>
                    <ArrowRight size={17} className="ss-tile-arrow" />
                  </Link>

                  <Link
                    to="/my-emi-applications"
                    className="ss-prof-action-tile"
                  >
                    <div className="ss-tile-icon ss-tile-emerald">
                      <CreditCard size={20} />
                    </div>
                    <div className="ss-tile-copy">
                      <strong>My EMI Applications</strong>
                      <span>
                        Check approval status, tenure plans & KYC updates
                      </span>
                    </div>
                    <ArrowRight size={17} className="ss-tile-arrow" />
                  </Link>

                  <Link to="/cart" className="ss-prof-action-tile">
                    <div className="ss-tile-icon ss-tile-slate">
                      <ShoppingBag size={20} />
                    </div>
                    <div className="ss-tile-copy">
                      <strong>Shopping Bag</strong>
                      <span>Review saved items and apply promo codes</span>
                    </div>
                    <ArrowRight size={17} className="ss-tile-arrow" />
                  </Link>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Bottom Support Banner */}
        <section className="ss-prof-support-strip">
          <div className="ss-support-left">
            <Headphones size={19} />
            <div>
              <strong>Need help with an order or EMI application?</strong>
              <span>
                Our support desk assists with delivery updates, warranty claims,
                and installment queries.
              </span>
            </div>
          </div>
          <Link to="/shop" className="ss-support-link">
            Explore Store <ArrowUpRight size={15} />
          </Link>
        </section>
      </div>
    </main>
  );
}
