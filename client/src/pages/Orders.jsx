import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  FileText,
  MapPin,
  Package,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  XCircle,
} from "lucide-react";
import api from "../services/api";
import { downloadOrderInvoicePdf } from "../utils/generateOrderPdf";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const ORDER_STEPS = ["Placed", "Processing", "Shipped", "Delivered"];

const formatPayment = (method) => {
  if (method === "COD") return "Cash on Delivery";
  if (method === "ONLINE") return "Online Payment";
  if (method === "EMI") return "Monthly EMI Plan";
  return method || "Pending";
};

// ==========================================
// 1. ORDER CONFIRMATION / DETAILS PAGE
// ==========================================

export function OrderConfirmation() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .get("/orders/my")
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data?.orders || [];
        const found = list.find((o) => o._id === id);
        if (found) setOrder(found);
        else setError("Order not found in your account.");
      })
      .catch(() => setError("Could not load your order."));
  }, [id]);

  const handleCopyId = () => {
    if (!order?._id) return;
    navigator.clipboard?.writeText(order._id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isCancelled = String(order?.status || "").toLowerCase() === "cancelled";
  const currentStepIndex = ORDER_STEPS.findIndex(
    (s) => s.toLowerCase() === String(order?.status || "placed").toLowerCase(),
  );

  return (
    <main className="ss-ord-page">
      <div className="ss-ord-wrap">
        {/* Top Breadcrumb */}
        <div className="ss-ord-topbar">
          <nav className="ss-ord-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/orders">Your Orders</Link>
            <ChevronRight size={14} />
            <strong>Order Details</strong>
          </nav>

          <Link to="/shop" className="ss-ord-back-link">
            <ArrowLeft size={15} />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {error ? (
          <section className="ss-ord-state-card">
            <div className="ss-state-ico ss-ico-warn">
              <AlertCircle size={28} />
            </div>
            <span className="ss-ord-eyebrow">ORDER LOOKUP</span>
            <h2>We couldn't find this order</h2>
            <p>{error}</p>
            <Link to="/orders" className="ss-ord-dark-btn">
              <span>View All Orders</span>
              <ArrowRight size={16} />
            </Link>
          </section>
        ) : !order ? (
          <section className="ss-ord-state-card">
            <div className="ss-state-ico">
              <Package size={26} />
            </div>
            <span className="ss-ord-eyebrow">RETRIEVING RECEIPT</span>
            <h2>Loading your order details...</h2>
            <p>Please wait while we fetch your latest shipment status.</p>
          </section>
        ) : (
          <div className="ss-conf-container">
            {/* Success / Status Header Banner */}
            <section className="ss-conf-hero">
              <div className="ss-conf-hero-left">
                <div
                  className={`ss-conf-check ${
                    isCancelled ? "is-cancelled" : ""
                  }`}
                >
                  {isCancelled ? (
                    <XCircle size={28} />
                  ) : (
                    <Check size={28} strokeWidth={2.5} />
                  )}
                </div>

                <div>
                  <span className="ss-conf-kicker">
                    <Sparkles size={13} />{" "}
                    {isCancelled ? "ORDER CANCELLED" : "ORDER CONFIRMED"}
                  </span>
                  <h1>
                    {isCancelled
                      ? "This order has been cancelled."
                      : "Thank you! Your order is placed."}
                  </h1>
                  <p>
                    {isCancelled
                      ? "If you have questions about this cancellation, reference your Order ID below."
                      : "We've received your order and will update your tracking status as it moves."}
                  </p>
                </div>
              </div>

              <div className="ss-conf-ref-box">
                <span>ORDER REFERENCE ID</span>
                <div className="ss-ref-copy-row">
                  <strong>#{order._id}</strong>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="ss-copy-btn"
                    title="Copy full Order ID"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Live 4-Step Shipment Progress Bar */}
            {!isCancelled && (
              <section className="ss-track-card">
                <div className="ss-track-head">
                  <div className="ss-track-title">
                    <Truck size={18} />
                    <strong>Shipment Progress</strong>
                  </div>
                  <span className="ss-status-badge">{order.status}</span>
                </div>

                <div className="ss-stepper-track">
                  {ORDER_STEPS.map((step, idx) => {
                    const completed =
                      currentStepIndex >= 0
                        ? idx <= currentStepIndex
                        : idx === 0;
                    const active =
                      currentStepIndex >= 0
                        ? idx === currentStepIndex
                        : idx === 0;

                    return (
                      <div
                        key={step}
                        className={`ss-track-step ${
                          completed ? "done" : ""
                        } ${active ? "current" : ""}`}
                      >
                        <div className="ss-step-dot">
                          {completed ? <Check size={13} /> : idx + 1}
                        </div>
                        <span>{step}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 2-Column Receipt & Items Grid */}
            <div className="ss-conf-grid">
              {/* LEFT: ORDERED ITEMS */}
              <section className="ss-ord-card">
                <div className="ss-card-head">
                  <h2>Items in this Order ({order.items?.length || 0})</h2>
                  <span className="ss-assured-chip">
                    <ShieldCheck size={13} /> ShopSphere Assured
                  </span>
                </div>

                <div className="ss-conf-items">
                  {(order.items || []).map((item, idx) => (
                    <div className="ss-conf-item-row" key={item._id || idx}>
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="ss-conf-item-img"
                        />
                      ) : (
                        <div className="ss-conf-item-placeholder">
                          <Package size={20} />
                        </div>
                      )}

                      <div className="ss-conf-item-info">
                        <strong>{item.name}</strong>
                        <div className="ss-conf-item-sub">
                          <span>Qty: {item.quantity}</span>
                          {item.size && <span>• Variant: {item.size}</span>}
                        </div>
                      </div>

                      {item.price !== undefined && (
                        <strong className="ss-conf-item-price">
                          {money(Number(item.price) * Number(item.quantity))}
                        </strong>
                      )}
                    </div>
                  ))}
                </div>

                {order.shippingAddress && (
                  <div className="ss-ship-address-box">
                    <MapPin size={16} />
                    <div>
                      <strong>Delivery Address</strong>
                      <p>
                        {order.shippingAddress.fullName}
                        {order.shippingAddress.phone
                          ? ` · +91 ${order.shippingAddress.phone}`
                          : ""}
                      </p>
                      <span>
                        {[
                          order.shippingAddress.address,
                          order.shippingAddress.city,
                          order.shippingAddress.postalCode,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  </div>
                )}
              </section>

              {/* RIGHT: SUMMARY, PDF INVOICE & ACTIONS */}
              <aside className="ss-conf-side-stack">
                {/* PDF INVOICE DOWNLOAD SECTION */}
                <div className="ss-pdf-card">
                  <div className="ss-pdf-head">
                    <div className="ss-pdf-ico">
                      <FileText size={20} />
                    </div>
                    <div>
                      <span className="ss-pdf-kicker">OFFICIAL RECEIPT</span>
                      <h3>Order Invoice (PDF)</h3>
                    </div>
                  </div>

                  <p className="ss-pdf-desc">
                    Download a complete PDF copy containing your itemized bill,
                    delivery address, and payment summary.
                  </p>

                  <button
                    type="button"
                    className="ss-pdf-download-btn"
                    onClick={() => downloadOrderInvoicePdf(order)}
                  >
                    <Download size={16} />
                    <span>Download Invoice PDF</span>
                  </button>
                </div>

                {/* SUMMARY CARD */}
                <div className="ss-ord-card ss-conf-summary">
                  <h2>Order Summary</h2>

                  <div className="ss-summary-rows">
                    <div className="ss-sum-row">
                      <span>
                        <ReceiptText size={15} /> Status
                      </span>
                      <strong className="ss-status-text">{order.status}</strong>
                    </div>

                    <div className="ss-sum-row">
                      <span>
                        <CreditCard size={15} /> Payment
                      </span>
                      <strong>{formatPayment(order.paymentMethod)}</strong>
                    </div>

                    <div className="ss-sum-row">
                      <span>
                        <Truck size={15} /> Delivery
                      </span>
                      <strong className="ss-free-delivery-txt">
                        FREE (₹0)
                      </strong>
                    </div>

                    {order.createdAt && (
                      <div className="ss-sum-row">
                        <span>
                          <CalendarDays size={15} /> Placed On
                        </span>
                        <strong>
                          {new Date(order.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="ss-conf-total-box">
                    <div>
                      <strong>Total Amount</strong>
                      <span>
                        {order.paymentMethod === "COD"
                          ? "Payable upon delivery"
                          : "Inclusive of applicable taxes"}
                      </span>
                    </div>
                    <strong>{money(order.total)}</strong>
                  </div>

                  <div className="ss-conf-btns">
                    <Link to="/orders" className="ss-ord-dark-btn ss-full-btn">
                      <span>View All Orders</span>
                      <ArrowRight size={16} />
                    </Link>

                    <Link to="/shop" className="ss-ord-light-btn ss-full-btn">
                      Continue Shopping
                    </Link>
                  </div>

                  <div className="ss-conf-note">
                    <ShieldCheck size={15} />
                    <span>
                      Save your Order Reference ID or PDF invoice for warranty
                      claims.
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// ==========================================
// 2. MY ORDERS HISTORY PAGE
// ==========================================

export function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    api
      .get("/orders/my")
      .then(({ data }) => {
        setOrders(Array.isArray(data) ? data : data?.orders || []);
        setError("");
      })
      .catch(() => setError("Unable to load orders."))
      .finally(() => setLoading(false));
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus =
        statusFilter === "All" ||
        String(o.status || "").toLowerCase() === statusFilter.toLowerCase();

      if (!matchesStatus) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;

      const matchesId = o._id?.toLowerCase().includes(q);
      const matchesItem = (o.items || []).some((item) =>
        item.name?.toLowerCase().includes(q),
      );
      return matchesId || matchesItem;
    });
  }, [orders, statusFilter, searchQuery]);

  const totalSpent = orders.reduce(
    (sum, o) =>
      String(o.status).toLowerCase() !== "cancelled"
        ? sum + Number(o.total || 0)
        : sum,
    0,
  );

  return (
    <main className="ss-ord-page">
      <div className="ss-ord-wrap">
        {/* Top Breadcrumb */}
        <div className="ss-ord-topbar">
          <nav className="ss-ord-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/profile">Account</Link>
            <ChevronRight size={14} />
            <strong>Your Orders</strong>
          </nav>

          <Link to="/my-emi-applications" className="ss-ord-emi-link">
            <CreditCard size={15} />
            <span>My EMI Applications</span>
          </Link>
        </div>

        {/* Dark Slate Account Header */}
        <header className="ss-orders-hero">
          <div>
            <span className="ss-conf-kicker">
              <ShoppingBag size={13} /> ORDER HISTORY & INVOICES
            </span>
            <h1>Your Orders</h1>
            <p>
              Track active shipments, download PDF invoices, and review past
              purchases.
            </p>
          </div>

          {!error && orders.length > 0 && (
            <div className="ss-orders-stats">
              <div className="ss-ostat">
                <span>TOTAL ORDERS</span>
                <strong>{orders.length.toString().padStart(2, "0")}</strong>
              </div>
              <div className="ss-ostat-divider" />
              <div className="ss-ostat">
                <span>TOTAL SPENT</span>
                <strong>{money(totalSpent)}</strong>
              </div>
            </div>
          )}
        </header>

        {error && (
          <p className="ss-ord-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </p>
        )}

        {/* Filter Tabs + Search Bar */}
        {!loading && orders.length > 0 && (
          <div className="ss-orders-toolbar">
            <div className="ss-status-tabs">
              {[
                "All",
                "Placed",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
              ].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`ss-status-tab ${
                    statusFilter === tab ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="ss-order-search">
              <Search size={15} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product or Order ID..."
                aria-label="Search orders"
              />
            </div>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <section className="ss-ord-state-card">
            <div className="ss-state-ico">
              <Package size={26} />
            </div>
            <h2>Loading your order history...</h2>
          </section>
        ) : filteredOrders.length > 0 ? (
          <section className="ss-orders-stack">
            {filteredOrders.map((o) => (
              <article className="ss-order-box" key={o._id}>
                {/* Metadata Top Header */}
                <div className="ss-order-box-header">
                  <div className="ss-order-meta-group">
                    <div>
                      <span>ORDER PLACED</span>
                      <strong>
                        {new Date(o.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </strong>
                    </div>

                    <div>
                      <span>TOTAL</span>
                      <strong>{money(o.total)}</strong>
                    </div>

                    <div>
                      <span>PAYMENT</span>
                      <strong>{formatPayment(o.paymentMethod)}</strong>
                    </div>
                  </div>

                  <div className="ss-order-id-group">
                    <span>ORDER # {o._id.slice(-8).toUpperCase()}</span>
                    <span
                      className={`ss-pill-status ss-st-${String(o.status)
                        .toLowerCase()
                        .replace(/[^a-z]+/g, "-")}`}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>

                {/* Order Items Body */}
                <div className="ss-order-box-body">
                  <div className="ss-order-items-col">
                    {(o.items || []).map((item, idx) => (
                      <div className="ss-order-line" key={item._id || idx}>
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="ss-order-line-img"
                          />
                        ) : (
                          <div className="ss-order-line-ico">
                            <Package size={18} />
                          </div>
                        )}

                        <div className="ss-order-line-info">
                          <strong>{item.name}</strong>
                          <span>
                            Qty: {item.quantity}
                            {item.size ? ` · Variant: ${item.size}` : ""}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons: PDF Download + View Details */}
                  <div className="ss-order-box-actions">
                    <button
                      type="button"
                      className="ss-pdf-mini-btn"
                      onClick={() => downloadOrderInvoicePdf(o)}
                      title="Download PDF Invoice"
                    >
                      <Download size={15} />
                      <span>Invoice PDF</span>
                    </button>

                    <Link to={`/orders/${o._id}`} className="ss-view-ord-btn">
                      <span>View Details</span>
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : !error && orders.length > 0 ? (
          <section className="ss-ord-state-card">
            <h3>No matching orders found</h3>
            <p>Try switching the status tab or clearing your search query.</p>
            <button
              type="button"
              className="ss-ord-dark-btn"
              onClick={() => {
                setStatusFilter("All");
                setSearchQuery("");
              }}
            >
              Reset Filters
            </button>
          </section>
        ) : (
          !error && (
            <section className="ss-ord-state-card">
              <div className="ss-state-ico">
                <ShoppingBag size={28} />
              </div>
              <span className="ss-ord-eyebrow">NO ORDERS YET</span>
              <h2>Your order history is empty</h2>
              <p>
                Explore laptops, smartphones, and audio gear to place your first
                order.
              </p>
              <Link to="/shop" className="ss-ord-dark-btn">
                <span>Explore Store</span>
                <ArrowRight size={16} />
              </Link>
            </section>
          )
        )}

        {/* Help Footer Strip */}
        <div className="ss-ord-help-strip">
          <Truck size={18} />
          <p>
            <strong>Need an official receipt?</strong> Click <b>Invoice PDF</b>{" "}
            on any order above to save a copy to your device.
          </p>
        </div>
      </div>
    </main>
  );
}
