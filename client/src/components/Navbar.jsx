import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { useCart } from "../components/context/CartContext";
import { useAuth } from "../components/context/AuthContext";

export default function Navbar() {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const displayName =
    user?.name?.trim() ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "Account";
  const isAdmin = ["store_admin", "emi_admin", "admin"].includes(user?.role);
  const adminDashboardPath =
    user?.role === "emi_admin" ? "/emi-admin" : "/admin";

  return (
    <header className="ss-header">
      {/* Top Utility / Promo Strip */}
      <div className="ss-top-bar">
        <div className="ss-nav-wrap ss-top-bar-inner">
          <span className="ss-top-highlight">
            <Sparkles size={13} />
            <span>TECH FEST 2026 • UP TO 35% OFF FLAGSHIP ELECTRONICS</span>
          </span>

          <div className="ss-top-perks">
            <span>
              <Truck size={13} /> Free Express Delivery on all orders.
            </span>
            <span className="ss-top-sep">|</span>
            <span>
              <Tag size={13} /> Code: <strong>SPHERE500</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation Bar */}
      <nav className="ss-main-nav" aria-label="Main Navigation">
        <div className="ss-nav-wrap ss-main-nav-inner">
          {/* Left: Brand Logo */}
          <div className="ss-nav-left">
            <Link to="/" className="ss-brand">
              <span className="ss-brand-mark">S</span>
              <span className="ss-brand-text">
                shop<strong>sphere</strong>
                <em>.</em>
              </span>
            </Link>
          </div>

          {/* Right: Account Menu, Quick Admin/Orders & Cart */}
          <div className="ss-nav-actions">
            {user ? (
              <>
                <div className="ss-account-menu" ref={menuRef}>
                  <button
                    type="button"
                    className={`ss-account-trigger ${
                      menuOpen ? "is-open" : ""
                    }`}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    onClick={() => setMenuOpen((prev) => !prev)}
                  >
                    <div className="ss-user-avatar-sm">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                    <div className="ss-account-meta">
                      <small>Hello, {displayName}</small>
                      <span>
                        Account & Lists{" "}
                        {menuOpen ? (
                          <ChevronUp size={13} />
                        ) : (
                          <ChevronDown size={13} />
                        )}
                      </span>
                    </div>
                  </button>

                  {menuOpen && (
                    <div
                      className="ss-account-dropdown"
                      role="menu"
                      aria-label="Your Account"
                    >
                      <div className="ss-dropdown-head">
                        <strong>{displayName}</strong>
                        <span>{user?.email}</span>
                      </div>

                      <Link
                        to="/profile"
                        className="ss-dropdown-item"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                      >
                        <UserRound size={16} />
                        <span>Your Profile</span>
                      </Link>

                      {isAdmin ? (
                        <Link
                          to={adminDashboardPath}
                          className="ss-dropdown-item"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <LayoutDashboard size={16} />
                          <span>Admin Dashboard</span>
                        </Link>
                      ) : (
                        <>
                          <Link
                            to="/orders"
                            className="ss-dropdown-item"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                          >
                            <Package size={16} />
                            <span>Your Orders</span>
                          </Link>
                          <Link
                            to="/my-emi-applications"
                            className="ss-dropdown-item"
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                          >
                            <CreditCard size={16} />
                            <span>My EMIs</span>
                          </Link>
                        </>
                      )}

                      <div className="ss-dropdown-divider" />

                      <button
                        type="button"
                        className="ss-dropdown-item ss-dropdown-logout"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                      >
                        <LogOut size={16} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Orders Shortcut for Customers or Portal Icon for Admins */}
                {user.role === "store_admin" ? (
                  <Link
                    to="/admin"
                    className="ss-quick-nav-chip"
                    aria-label="Store Admin dashboard"
                    title="Store Admin"
                  >
                    <LayoutDashboard size={17} />
                    <span>Admin</span>
                  </Link>
                ) : user.role === "emi_admin" ? (
                  <Link
                    to="/emi-admin"
                    className="ss-quick-nav-chip"
                    aria-label="EMI Admin portal"
                    title="EMI Admin"
                  >
                    <ShieldCheck size={17} />
                    <span>EMI Portal</span>
                  </Link>
                ) : (
                  <Link to="/orders" className="ss-orders-shortcut">
                    <small>Returns</small>
                    <span>& Orders</span>
                  </Link>
                )}
              </>
            ) : (
              <Link to="/login" className="ss-signin-btn">
                <UserRound size={16} />
                <span>Sign In</span>
              </Link>
            )}

            {/* Cart / Bag Pill */}
            <Link
              to="/cart"
              className="ss-cart-pill"
              aria-label={`Shopping bag with ${count} items`}
            >
              <div className="ss-cart-icon-wrap">
                <ShoppingBag size={19} />
                <span className="ss-cart-badge">{count}</span>
              </div>
              <span className="ss-cart-label">Bag</span>
            </Link>

            {/* Mobile Drawer Toggle */}
            {user && (
              <button
                type="button"
                className="ss-mobile-menu-btn"
                aria-label="Toggle account menu"
                onClick={() => setMobileNavOpen((prev) => !prev)}
              >
                {mobileNavOpen ? <X size={21} /> : <Menu size={21} />}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Account Links Drawer */}
        {mobileNavOpen && user && (
          <div className="ss-mobile-drawer">
            <div className="ss-mobile-links">
              <Link to="/profile">Your Profile</Link>
              {isAdmin ? (
                <Link to={adminDashboardPath}>Admin Dashboard</Link>
              ) : (
                <>
                  <Link to="/orders">Your Orders</Link>
                  <Link to="/my-emi-applications">My EMIs</Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
