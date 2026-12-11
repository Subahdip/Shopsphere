import React, { useState } from "react";
import {
  ShoppingBag,
  ArrowLeft,
  UserCheck,
  User,
  LogOut,
  LogIn,
  Menu,
  X,
} from "lucide-react";

export default function Navbar({
  userProfile = null,
  authUser = null,
  onSignIn,
  onSignOut,
  onOpenDetails,
  onNavigateHome,
  onNavigateCalculator,
  onNavigateHowItWorks,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id) => {
    const section = document.getElementById(id);

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const handleCalculator = () => {
    setMobileMenuOpen(false);
    if (onNavigateCalculator) {
      onNavigateCalculator();
    } else {
      scrollToSection("emi-calculator");
    }
  };

  const handleHowItWorks = () => {
    setMobileMenuOpen(false);
    if (onNavigateHowItWorks) {
      onNavigateHowItWorks();
    } else {
      scrollToSection("how-it-works");
    }
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = `${
        import.meta.env.VITE_CLIENT_URL || "https://shopshere-pi.vercel.app"
      }/cart`;
    }
  };

  const hasDetails = Boolean(
    userProfile &&
    userProfile.fullName &&
    userProfile.email &&
    userProfile.pan &&
    userProfile.aadhar &&
    userProfile.bankAccountNo,
  );

  return (
    <>
      <div className="announcement">
        CONSIDERED ESSENTIALS · FLEXIBLE PAYMENTS · ZERO COLLATERAL FINANCING
      </div>

      <header className="navbar">
        {/* Brand */}
        <button
          type="button"
          className="brand"
          onClick={onNavigateHome}
          aria-label="ShopSphere home"
        >
          shopsphere<span>.</span>
        </button>

        {/* Navigation */}
        <nav className="nav-center" aria-label="Main navigation">
          <button type="button" onClick={handleCalculator}>
            EMI Calculator
          </button>

          <button type="button" onClick={handleHowItWorks}>
            How it works
          </button>

          <a
            href={`${
              import.meta.env.VITE_CLIENT_URL ||
              "https://shopshere-pi.vercel.app"
            }/my-emi-applications`}
            className="emi-nav-apps-link"
          >
            My EMI Applications
          </a>
        </nav>

        {/* Right navigation */}
        <div className="nav-right">
          {/* My Details */}
          <button
            type="button"
            className={`my-details-nav-btn ${hasDetails ? "verified" : ""}`}
            onClick={onOpenDetails}
            aria-label="View My Details"
            title="View or Complete My Details"
          >
            {hasDetails ? (
              <>
                <div className="nav-user-icon verified">
                  <UserCheck size={16} strokeWidth={2} />
                  <span className="online-dot" />
                </div>

                <div className="nav-user-info">
                  <span className="nav-user-label">My Details</span>
                  <span className="nav-user-status">Verified</span>
                </div>
              </>
            ) : (
              <>
                <div className="nav-user-icon">
                  <User size={16} strokeWidth={1.8} />
                </div>

                <div className="nav-user-info">
                  <span className="nav-user-label">My Details</span>
                  <span className="nav-user-status not-filled">
                    Add Details
                  </span>
                </div>
              </>
            )}
          </button>

          {/* Auth status / Switch account */}
          {authUser ? (
            <button
              type="button"
              className="emi-auth-nav-btn"
              onClick={onSignOut}
              title={`Signed in as ${authUser.email || "user"} — Sign out`}
            >
              <span>
                {authUser.displayName?.split(" ")[0] ||
                  authUser.email?.split("@")[0] ||
                  "Account"}
              </span>
              <LogOut size={14} strokeWidth={1.8} />
            </button>
          ) : (
            <button
              type="button"
              className="emi-auth-nav-btn"
              onClick={onSignIn}
              title="Sign in with your ShopSphere account"
            >
              <LogIn size={14} strokeWidth={1.8} />
              <span>Sign in</span>
            </button>
          )}

          {/* Back */}
          <button
            type="button"
            className="back-button"
            onClick={handleGoBack}
            aria-label="Go back"
            title="Go back"
          >
            <ArrowLeft size={17} strokeWidth={1.7} />
          </button>

          {/* EMI button */}
          <button
            type="button"
            className="emi-bag"
            onClick={handleCalculator}
            title="Open EMI Calculator"
          >
            <ShoppingBag size={18} strokeWidth={1.6} />
            <span>EMI</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="emi-mobile-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="emi-mobile-drawer">
            <button type="button" onClick={handleCalculator}>
              EMI Calculator
            </button>

            <button type="button" onClick={handleHowItWorks}>
              How it works
            </button>

            <a
              href={`${
                import.meta.env.VITE_CLIENT_URL ||
                "https://shopshere-pi.vercel.app"
              }/my-emi-applications`}
              className="emi-nav-apps-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              My EMI Applications
            </a>
          </div>
        )}
      </header>
    </>
  );
}
