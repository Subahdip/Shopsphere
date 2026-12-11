import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Copy, Gift, Sparkles, X } from "lucide-react";
import "./ChristmasBanner.css";

export default function ChristmasBanner({ promoCode = "SPHERE500" }) {
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(promoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="ss-xmas-wrap" aria-label="Christmas Special Offer">
      <div className="ss-xmas-banner">
        {/* Decorative Glow */}
        <div className="ss-xmas-glow" aria-hidden="true" />

        <div className="ss-xmas-left">
          <span className="ss-xmas-pill">
            <Gift size={13} /> CHRISTMAS SALE 2026
          </span>

          <div className="ss-xmas-copy">
            <strong>
              Holiday Tech Fest: Flat ₹500 OFF + FREE Express Delivery{" "}
              <Sparkles size={14} className="ss-xmas-sparkle" />
            </strong>
            <span>
              Celebrate Christmas with festive deals on mobiles, laptops & audio
              gear.
            </span>
          </div>
        </div>

        <div className="ss-xmas-right">
          <button
            type="button"
            onClick={handleCopy}
            className="ss-xmas-code-btn"
            title="Copy Christmas coupon code"
          >
            <small>CODE:</small>
            <strong>{promoCode}</strong>
            {copied ? <Check size={13} /> : <Copy size={13} />}
          </button>

          <Link to="/shop" className="ss-xmas-cta">
            <span>Shop Deals</span>
            <ArrowRight size={14} />
          </Link>

          <button
            type="button"
            className="ss-xmas-close"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss Christmas banner"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}
