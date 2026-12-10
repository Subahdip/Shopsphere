import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck, Truck } from "lucide-react";

export default function ProductCard({ product }) {
  const price = Number(product.price) || 0;
  const isOutOfStock = product.stock === 0;
  const isLowStock =
    typeof product.stock === "number" &&
    product.stock > 0 &&
    product.stock <= 5;
  const qualifiesFreeShipping = price >= 2500;
  const monthlyEmi = price >= 3000 ? Math.ceil(price / 6) : null;

  return (
    <article className={`ss-pcard ${isOutOfStock ? "is-sold-out" : ""}`}>
      <Link to={`/product/${product._id}`} className="ss-pcard-media">
        <img src={product.image} alt={product.name} loading="lazy" />

        {/* Top-left Status / Category Tag */}
        <div className="ss-pcard-badges">
          {isOutOfStock ? (
            <span className="ss-pcard-badge ss-badge-soldout">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="ss-pcard-badge ss-badge-low">
              Only {product.stock} left
            </span>
          ) : (
            <span className="ss-pcard-badge ss-badge-assured">
              <ShieldCheck size={11} /> Assured
            </span>
          )}
        </div>

        {/* Hover Quick-View Arrow */}
        <span className="ss-pcard-arrow" aria-hidden="true">
          <ArrowUpRight size={17} />
        </span>
      </Link>

      <div className="ss-pcard-body">
        <span className="ss-pcard-cat">
          {product.category || "Electronics"}
        </span>

        <Link to={`/product/${product._id}`} className="ss-pcard-title">
          {product.name}
        </Link>

        <div className="ss-pcard-price-row">
          <strong className="ss-pcard-price">
            ₹{price.toLocaleString("en-IN")}
          </strong>
          {monthlyEmi && (
            <span className="ss-pcard-emi">
              EMI from ₹{monthlyEmi.toLocaleString("en-IN")}/mo
            </span>
          )}
        </div>

        <div className="ss-pcard-footer">
          {qualifiesFreeShipping ? (
            <span className="ss-pcard-ship ss-ship-free">
              <Truck size={12} /> Free Delivery
            </span>
          ) : (
            <span className="ss-pcard-ship">Fast Dispatch</span>
          )}

          <Link to={`/product/${product._id}`} className="ss-pcard-cta">
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
