import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Headphones,
  Linkedin,
  Mail,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

// Add your LinkedIn profile URLs inside `linkedinUrl` whenever ready
const TEAM_MEMBERS = [
  { name: "Debjit Kushari", linkedinUrl: "" },
  { name: "Subhadip Dutta", linkedinUrl: "" },
  { name: "Soham Das", linkedinUrl: "" },
  { name: "Subham Nandy", linkedinUrl: "" },
  { name: "Rupak Nath", linkedinUrl: "" },
];

export default function Footer_new() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="ss-footer">
      {/* Top Back-to-Top Bar */}
      <button
        type="button"
        className="ss-back-to-top"
        onClick={scrollToTop}
        aria-label="Back to top"
      >
        <span>Back to top</span>
        <ArrowUp size={15} />
      </button>

      {/* Main Footer Columns */}
      <div className="ss-footer-main">
        <div className="ss-footer-wrap ss-footer-grid">
          {/* Column 1: Brand & Newsletter */}
          <div className="ss-footer-brand-col">
            <Link to="/" className="ss-footer-brand">
              <span className="ss-footer-mark">S</span>
              <span className="ss-footer-logo-text">
                shop<strong>sphere</strong>
                <em>.</em>
              </span>
            </Link>

            <p className="ss-footer-desc">
              Your destination for flagship laptops, 5G smartphones, studio
              audio, and everyday tech essentials—backed by transparent EMI
              options and fast delivery.
            </p>

            {/* Deal Alerts Form */}
            <div className="ss-newsletter-box">
              <span className="ss-newsletter-label">
                <Sparkles size={13} /> Get early access to Tech Fest drops
              </span>

              {subscribed ? (
                <div className="ss-subscribed-msg">
                  <CheckCircle2 size={15} />
                  <span>You're subscribed to ShopSphere deal alerts!</span>
                </div>
              ) : (
                <form className="ss-newsletter-form" onSubmit={handleSubscribe}>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address for deal alerts"
                  />
                  <button type="submit" aria-label="Subscribe">
                    <Send size={15} />
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Column 2: Shop Categories */}
          <div className="ss-footer-col">
            <h3>Shop Categories</h3>
            <ul>
              <li>
                <Link to="/shop">All Electronics</Link>
              </li>
              <li>
                <Link to="/shop?category=Laptop">Laptops & Workstations</Link>
              </li>
              <li>
                <Link to="/shop?category=Mobile">5G Smartphones</Link>
              </li>
              <li>
                <Link to="/shop?category=Audio">Audio & Headphones</Link>
              </li>
              <li>
                <Link to="/shop?category=Accessories">Smart Accessories</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Your Account */}
          <div className="ss-footer-col">
            <h3>Your Account</h3>
            <ul>
              <li>
                <Link to="/profile">Account Profile</Link>
              </li>
              <li>
                <Link to="/orders">Track Your Orders</Link>
              </li>
              <li>
                <Link to="/my-emi-applications">My EMI Applications</Link>
              </li>
              <li>
                <Link to="/cart">Shopping Bag</Link>
              </li>
              <li>
                <Link to="/login">Sign In / Register</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Support & Info */}
          <div className="ss-footer-col">
            <h3>Help & Support</h3>
            <ul className="ss-contact-list">
              <li>
                <Headphones size={15} />
                <span>Mon – Sat, 9:00 AM – 8:00 PM IST</span>
              </li>
              <li>
                <Mail size={15} />
                <span>support@shopsphere.in</span>
              </li>
              <li>
                <MapPin size={15} />
                <span>Kolkata, West Bengal, India</span>
              </li>
            </ul>

            <div className="ss-payment-pills">
              <span>UPI</span>
              <span>Cards</span>
              <span>NetBanking</span>
              <span>EMI</span>
              <span>COD</span>
            </div>
          </div>
        </div>
      </div>

      {/* Team Credits Section */}
      <div className="ss-footer-credits">
        <div className="ss-footer-wrap ss-credits-inner">
          <div className="ss-credits-copy">
            <span className="ss-credits-prefix">This is presented by</span>
            <div className="ss-team-links">
              {TEAM_MEMBERS.map((member, index) => {
                const hasLink = Boolean(member.linkedinUrl);
                return (
                  <React.Fragment key={member.name}>
                    <a
                      href={hasLink ? member.linkedinUrl : "#"}
                      target={hasLink ? "_blank" : undefined}
                      rel={hasLink ? "noopener noreferrer" : undefined}
                      onClick={(e) => {
                        if (!hasLink) e.preventDefault();
                      }}
                      className="ss-member-link"
                      title={
                        hasLink
                          ? `View ${member.name}'s LinkedIn profile`
                          : `${member.name} (LinkedIn link coming soon)`
                      }
                    >
                      <Linkedin size={13} className="ss-li-icon" />
                      <span>{member.name}</span>
                      <ArrowUpRight size={12} className="ss-ext-icon" />
                    </a>
                    {index < TEAM_MEMBERS.length - 2 && (
                      <span className="ss-sep">,</span>
                    )}
                    {index === TEAM_MEMBERS.length - 2 && (
                      <span className="ss-sep">and</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="ss-copyright">
            © {new Date().getFullYear()} ShopSphere. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
