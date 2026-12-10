import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ShoppingBag,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Tag,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { useCart } from "../components/context/CartContext";

export default function Cart() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [couponMsg, setCouponMsg] = useState("");

  const FREE_SHIPPING_MIN = 2500;
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_MIN ? 0 : 99;
  const discount = appliedCode === "SPHERE500" && subtotal >= 1999 ? 500 : 0;
  const total = Math.max(0, subtotal + shipping - discount);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  const estDelivery = new Date(Date.now() + 3 * 86400000).toLocaleDateString(
    "en-IN",
    { weekday: "short", day: "numeric", month: "short" },
  );

  const applyPromo = (e) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === "SPHERE500") {
      if (subtotal >= 1999) {
        setAppliedCode("SPHERE500");
        setCouponMsg("");
      } else {
        setCouponMsg("Minimum order of ₹1,999 required for SPHERE500.");
      }
    } else {
      setCouponMsg("Code not valid. Try SPHERE500.");
    }
  };

  return (
    <main className="ss-cart-page">
      <div className="ss-cart-wrap">
        <Link to="/shop" className="ss-back-link">
          <ArrowLeft size={16} />
          Continue shopping
        </Link>

        <header className="ss-cart-header">
          <div>
            <span className="ss-cart-eyebrow">SHOPSPHERE CART</span>
            <h1>
              Your Bag{" "}
              {items.length > 0 && (
                <span>
                  ({totalQuantity} {totalQuantity === 1 ? "item" : "items"})
                </span>
              )}
            </h1>
          </div>

          {items.length > 0 && (
            <div className="ss-delivery-pill">
              <Truck size={15} />
              <span>Est. delivery by {estDelivery}</span>
            </div>
          )}
        </header>

        {!items.length ? (
          <section className="ss-cart-empty">
            <div className="ss-empty-circle">
              <ShoppingBag size={30} strokeWidth={1.5} />
            </div>
            <h2>Your bag is currently empty</h2>
            <p>
              Explore laptops, smartphones, and audio gear curated for your
              setup.
            </p>
            <Link to="/shop" className="ss-dark-btn">
              Explore the store <ArrowRight size={16} />
            </Link>
          </section>
        ) : (
          <div className="ss-cart-layout">
            {/* LEFT: ITEMS & SHIPPING BAR */}
            <section className="ss-cart-main">
              {/* Free Shipping Progress Strip */}
              <div className="ss-ship-banner">
                {subtotal >= FREE_SHIPPING_MIN ? (
                  <div className="ss-ship-done">
                    <CheckCircle2 size={16} />
                    <span>
                      Your order qualifies for{" "}
                      <strong>FREE Express Delivery</strong>.
                    </span>
                  </div>
                ) : (
                  <div className="ss-ship-progress-wrap">
                    <p>
                      Add{" "}
                      <strong>
                        ₹
                        {(FREE_SHIPPING_MIN - subtotal).toLocaleString("en-IN")}
                      </strong>{" "}
                      more to unlock <strong>FREE Shipping</strong>.
                    </p>
                    <div className="ss-bar-track">
                      <div
                        className="ss-bar-fill"
                        style={{
                          width: `${Math.min(
                            (subtotal / FREE_SHIPPING_MIN) * 100,
                            100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="ss-items-list">
                {items.map((item) => (
                  <article className="ss-cart-row" key={item.key}>
                    <Link
                      to={`/product/${item.productId}`}
                      className="ss-row-thumb"
                    >
                      <img src={item.image} alt={item.name} />
                    </Link>

                    <div className="ss-row-body">
                      <div className="ss-row-top">
                        <div>
                          <Link
                            to={`/product/${item.productId}`}
                            className="ss-row-title"
                          >
                            {item.name}
                          </Link>
                          <div className="ss-row-tags">
                            <span className="ss-in-stock">In Stock</span>
                            {item.size && (
                              <span className="ss-variant-tag">
                                Variant: {item.size}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="ss-row-pricing">
                          <strong>
                            ₹
                            {(item.price * item.quantity).toLocaleString(
                              "en-IN",
                            )}
                          </strong>
                          {item.quantity > 1 && (
                            <span>
                              ₹{item.price.toLocaleString("en-IN")} each
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="ss-row-controls">
                        <div className="ss-stepper">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              item.quantity === 1
                                ? removeItem(item.key)
                                : updateQuantity(item.key, item.quantity - 1)
                            }
                          >
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={item.quantity >= item.stock}
                            onClick={() =>
                              updateQuantity(item.key, item.quantity + 1)
                            }
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="ss-remove-btn"
                          onClick={() => removeItem(item.key)}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>

                      {item.quantity >= item.stock && (
                        <p className="ss-stock-cap">
                          Max available stock reached ({item.stock}).
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* RIGHT: ORDER SUMMARY & PROMO */}
            <aside className="ss-cart-sidebar">
              {/* Promo Code Card */}
              <div className="ss-summary-box">
                <div className="ss-promo-label">
                  <Tag size={15} />
                  <span>Promo Code</span>
                </div>

                {appliedCode ? (
                  <div className="ss-promo-applied">
                    <span>
                      <strong>{appliedCode}</strong> applied (−₹500)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCode("");
                        setCouponInput("");
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form className="ss-promo-form" onSubmit={applyPromo}>
                    <input
                      type="text"
                      placeholder="Try SPHERE500"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                    />
                    <button type="submit">Apply</button>
                  </form>
                )}

                {couponMsg && <p className="ss-promo-err">{couponMsg}</p>}
              </div>

              {/* Summary Card */}
              <div className="ss-summary-box">
                <h2>Order Summary</h2>

                <div className="ss-summary-lines">
                  <div className="ss-line">
                    <span>Subtotal ({totalQuantity} items)</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>

                  {discount > 0 && (
                    <div className="ss-line ss-discount-line">
                      <span>Promo Discount</span>
                      <span>− ₹{discount.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="ss-line">
                    <span>Shipping</span>
                    <span className={shipping === 0 ? "ss-free-badge" : ""}>
                      {shipping === 0 ? "FREE" : `₹${shipping}`}
                    </span>
                  </div>
                </div>

                <div className="ss-total-block">
                  <div>
                    <strong>Total</strong>
                    <span>Inclusive of taxes</span>
                  </div>
                  <strong>₹{total.toLocaleString("en-IN")}</strong>
                </div>

                <button
                  type="button"
                  className="ss-dark-btn ss-checkout-full"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout <ArrowRight size={17} />
                </button>

                <div className="ss-summary-perks">
                  <div>
                    <ShieldCheck size={15} />
                    <span>Secure checkout & buyer protection</span>
                  </div>
                  <div>
                    <RotateCcw size={15} />
                    <span>7-day hassle-free replacement</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
