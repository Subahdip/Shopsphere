import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { useCart } from "../components/context/CartContext";
import { useAuth } from "../components/context/AuthContext";

export default function Navbar() {
  const { count } = useCart();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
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
    <header className="site-header">
      <div className="announcement">
        CONSIDERED ESSENTIALS · FREE SHIPPING OVER ₹2,500
      </div>
      <nav className="nav container">
        <Link to="/" className="brand">
          shop<span>sphere</span>
          <i>.</i>
        </Link>
        <div className="nav-links">
          <NavLink to="/shop">Shop</NavLink>
          <a href="/#story">Our approach</a>
        </div>
        <div className="nav-actions">
          {user ? (
            <>
              <div className="account-menu" ref={menuRef}>
                <button
                  type="button"
                  className={`account-trigger ${menuOpen ? "is-open" : ""}`}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((prev) => !prev)}
                >
                  <UserRound size={17} />
                  <span className="account-trigger-name">{displayName}</span>
                  {menuOpen ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                </button>

                {menuOpen && (
                  <div
                    className="account-dropdown"
                    role="menu"
                    aria-label="Your Account"
                  >
                    <div className="account-dropdown-header">Your Account</div>
                    <Link
                      to="/profile"
                      className="account-dropdown-item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserRound size={16} />
                      <span>Profile</span>
                    </Link>
                    {isAdmin ? (
                      <Link
                        to={adminDashboardPath}
                        className="account-dropdown-item"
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
                          className="account-dropdown-item"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <Package size={16} />
                          <span>Orders</span>
                        </Link>
                        <Link
                          to="/my-emi-applications"
                          className="account-dropdown-item"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                        >
                          <CreditCard size={16} />
                          <span>My EMIs</span>
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
              {user.role === "store_admin" && (
                <Link aria-label="Store Admin dashboard" to="/admin">
                  <LayoutDashboard size={19} />
                </Link>
              )}
              {user.role === "emi_admin" && (
                <Link aria-label="EMI Admin portal" to="/emi-admin">
                  <ShieldCheck size={19} />
                </Link>
              )}
              <button
                className="icon-button"
                aria-label="Sign out"
                onClick={logout}
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link aria-label="Sign in" to="/login">
              <UserRound size={19} />
            </Link>
          )}
          <Link className="bag-link" aria-label="Shopping bag" to="/cart">
            <ShoppingBag size={20} />
            <span>{count}</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
