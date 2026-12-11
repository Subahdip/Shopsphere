import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";

import api from "../services/api";
import { useCart } from "../components/context/CartContext";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [size, setSize] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setProduct(null);
    setError("");
    setMessage("");

    api
      .get(`/products/${id}`)
      .then(({ data }) => {
        setProduct(data);
        setSize(data.sizes?.[0] || "Standard");
      })
      .catch(() => setError("This product could not be found."));
  }, [id]);

  // Estimated delivery date (+3 days)
  const estDelivery = new Date(Date.now() + 3 * 86400000).toLocaleDateString(
    "en-IN",
    { weekday: "short", day: "numeric", month: "short" },
  );

  if (error) {
    return (
      <main className="ss-pd-page">
        <div className="ss-pd-wrap">
          <section className="ss-pd-state-card">
            <div className="ss-pd-state-ico ss-ico-err">
              <AlertCircle size={28} />
            </div>
            <span className="ss-pd-eyebrow">PRODUCT UNAVAILABLE</span>
            <h2>We couldn't find this product</h2>
            <p>{error}</p>
            <Link to="/shop" className="ss-pd-dark-btn">
              <ArrowLeft size={16} />
              <span>Back to Store</span>
            </Link>
          </section>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="ss-pd-page">
        <div className="ss-pd-wrap">
          <div className="ss-pd-skeleton">
            <div className="ss-pd-skel-media" />
            <div className="ss-pd-skel-info">
              <div className="ss-skel-bar ss-w-30" />
              <div className="ss-skel-bar ss-w-80 ss-h-lg" />
              <div className="ss-skel-bar ss-w-45" />
              <div className="ss-skel-bar ss-w-100 ss-h-box" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const rawVariantPrice = size ? product.variantPrices?.[size] : undefined;
  const price =
    Number.isFinite(Number(rawVariantPrice)) && Number(rawVariantPrice) > 0
      ? Number(rawVariantPrice)
      : Number(product.price) || 0;

  const isOutOfStock = product.stock === 0;
  const isLowStock =
    typeof product.stock === "number" &&
    product.stock > 0 &&
    product.stock <= 5;
  const qualifiesFreeShipping = price >= 2500;
  const monthlyEmi = price >= 3000 ? Math.ceil(price / 6) : null;
  const variants = product.sizes?.length ? product.sizes : ["Standard"];

  const productWithSelectedVariantPrice = {
    ...product,
    price,
  };

  const handleAddToCart = () => {
    addItem(productWithSelectedVariantPrice, size);
    setMessage(`Added (${size}) to your shopping bag.`);
  };

  const handleBuyNow = () => {
    addItem(productWithSelectedVariantPrice, size);
    navigate("/checkout");
  };

  return (
    <main className="ss-pd-page">
      <div className="ss-pd-wrap">
        {/* Top Breadcrumb Bar */}
        <div className="ss-pd-topbar">
          <nav className="ss-pd-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/shop">Store</Link>
            {product.category && (
              <>
                <ChevronRight size={14} />
                <Link
                  to={`/shop?category=${encodeURIComponent(product.category)}`}
                >
                  {product.category}
                </Link>
              </>
            )}
            <ChevronRight size={14} />
            <strong>{product.name}</strong>
          </nav>

          <Link to="/shop" className="ss-pd-back">
            <ArrowLeft size={15} />
            <span>Back to Store</span>
          </Link>
        </div>

        {/* Main Product Grid */}
        <div className="ss-pd-grid">
          {/* LEFT: PRODUCT IMAGE STAGE */}
          <section className="ss-pd-media-col">
            <div className="ss-pd-image-card">
              <div className="ss-pd-top-badges">
                <span className="ss-pd-assured">
                  <ShieldCheck size={13} /> ShopSphere Assured
                </span>
                {product.featured && (
                  <span className="ss-pd-featured">
                    <Sparkles size={12} /> Featured Pick
                  </span>
                )}
              </div>

              <div className="ss-pd-img-frame">
                <img src={product.image} alt={product.name} />
              </div>

              {/* Compact Trust Strip Under Image */}
              <div className="ss-pd-media-trust">
                <div>
                  <ShieldCheck size={16} />
                  <span>1-Year Brand Warranty</span>
                </div>
                <div>
                  <RotateCcw size={16} />
                  <span>7-Day Easy Replacement</span>
                </div>
                <div>
                  <Package size={16} />
                  <span>100% Genuine Sealed Box</span>
                </div>
              </div>
            </div>
          </section>

          {/* RIGHT: DETAILS & BUY BOX */}
          <section className="ss-pd-info-col">
            <div className="ss-pd-main-card">
              <div className="ss-pd-meta-head">
                <span className="ss-pd-cat-tag">
                  {product.category || "Electronics"}
                </span>

                {isOutOfStock ? (
                  <span className="ss-stock-badge ss-st-out">Out of Stock</span>
                ) : isLowStock ? (
                  <span className="ss-stock-badge ss-st-low">
                    Hurry! Only {product.stock} left
                  </span>
                ) : (
                  <span className="ss-stock-badge ss-st-in">
                    In Stock ({product.stock} available)
                  </span>
                )}
              </div>

              <h1 className="ss-pd-title">{product.name}</h1>

              {/* Price & EMI Box */}
              <div className="ss-pd-price-box">
                <div className="ss-pd-price-main">
                  <strong>₹{price.toLocaleString("en-IN")}</strong>
                  <span>Inclusive of all taxes</span>
                </div>

                {monthlyEmi && (
                  <div className="ss-pd-emi-pill">
                    <CreditCard size={15} />
                    <span>
                      EMI starts at{" "}
                      <strong>₹{monthlyEmi.toLocaleString("en-IN")}/mo</strong>{" "}
                      (3–24 mo plans)
                    </span>
                  </div>
                )}
              </div>

              {/* Available Offers Strip */}
              <div className="ss-pd-offers-box">
                <div className="ss-offer-title">
                  <BadgePercent size={16} />
                  <strong>Available Offers</strong>
                </div>
                <ul>
                  <li>
                    <strong>Coupon Offer:</strong> Apply code{" "}
                    <code>SPHERE500</code> at checkout for flat ₹500 off on
                    orders above ₹1,999.
                  </li>
                  <li>
                    <strong>Bank Offer:</strong> 10% instant discount on HDFC,
                    SBI & ICICI credit cards.
                  </li>
                </ul>
              </div>

              {/* Variant / Size Selector */}
              <div className="ss-pd-variants">
                <div className="ss-var-head">
                  <span>Select Option / Variant:</span>
                  <strong>{size}</strong>
                </div>

                <div className="ss-var-pills">
                  {variants.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setSize(opt);
                        setMessage("");
                      }}
                      className={`ss-var-pill ${
                        size === opt ? "selected" : ""
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery Info Row */}
              <div className="ss-pd-delivery-box">
                <Truck size={18} />
                <div>
                  <strong>
                    {qualifiesFreeShipping
                      ? "FREE Express Delivery"
                      : "Standard Delivery (Free for all orders)"}
                  </strong>
                  <span>
                    Estimated delivery by <b>{estDelivery}</b> · Cash on
                    Delivery , Online Payments & EMI available
                  </span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="ss-pd-actions">
                <button
                  type="button"
                  className="ss-pd-dark-btn ss-pd-add-btn"
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                >
                  <ShoppingBag size={18} />
                  <span>
                    {isOutOfStock
                      ? "Currently Out of Stock"
                      : `Add to Bag · ₹${price.toLocaleString("en-IN")}`}
                  </span>
                </button>

                {!isOutOfStock && (
                  <button
                    type="button"
                    className="ss-pd-buy-btn"
                    onClick={handleBuyNow}
                  >
                    <Zap size={17} />
                    <span>Buy Now</span>
                  </button>
                )}
              </div>

              {/* Added to Cart Confirmation */}
              {message && (
                <div className="ss-pd-added-banner" role="status">
                  <div className="ss-added-left">
                    <CheckCircle2 size={17} />
                    <span>{message}</span>
                  </div>
                  <Link to="/cart" className="ss-added-link">
                    <span>View Bag</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              )}

              {/* Product Description & Highlights */}
              <div className="ss-pd-desc-section">
                <h2>Product Overview & Specifications</h2>
                <p>{product.description}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
