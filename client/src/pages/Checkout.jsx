import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Globe,
  Home,
  Lock,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  X,
} from "lucide-react";

import api from "../services/api";
import { useCart } from "../components/context/CartContext";

const PHONE_REGEX = /^[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9]\d{5}$/;

// Dynamically load Razorpay Checkout SDK
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    address: "",
    city: "",
    postalCode: "",
    phone: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [addressType, setAddressType] = useState("Home");
  const [selectedPayment, setSelectedPayment] = useState("ONLINE"); // "ONLINE" | "COD" | "EMI"
  const [onlineChannel, setOnlineChannel] = useState("UPI"); // "UPI" | "CARD" | "NETBANKING"
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Built-in free sandbox gateway modal (used if Razorpay keys aren't set yet)
  const [sandboxModalOpen, setSandboxModalOpen] = useState(false);
  const [sandboxUpiId, setSandboxUpiId] = useState("success@razorpay");

  const shipping = 0;
  const total = subtotal;
  const totalItems = items.reduce(
    (sum, item) => sum + Number(item.quantity),
    0,
  );
  const estimatedMonthlyEmi = Math.ceil(total / 6);

  const estDelivery = new Date(Date.now() + 3 * 86400000).toLocaleDateString(
    "en-IN",
    { weekday: "short", day: "numeric", month: "short" },
  );

  const validateSingleField = (name, value) => {
    const trimmed = value.trim();

    if (name === "fullName") {
      if (!trimmed) return "Full name is required.";
      if (trimmed.length < 2) return "Enter at least 2 characters.";
      return "";
    }
    if (name === "phone") {
      if (!trimmed) return "Mobile number is required.";
      if (!PHONE_REGEX.test(trimmed)) {
        return "Enter a valid 10-digit Indian mobile number starting with 6–9.";
      }
      return "";
    }
    if (name === "address") {
      if (!trimmed) return "Street address is required.";
      if (trimmed.length < 8)
        return "Please enter complete house/street details.";
      return "";
    }
    if (name === "city") {
      if (!trimmed) return "City is required.";
      return "";
    }
    if (name === "postalCode") {
      if (!trimmed) return "PIN code is required.";
      if (!PINCODE_REGEX.test(trimmed)) {
        return "Enter a valid 6-digit Indian PIN code (cannot start with 0).";
      }
      return "";
    }
    return "";
  };

  const validateForm = () => {
    const nextErrors = {};
    Object.keys(form).forEach((key) => {
      const msg = validateSingleField(key, form[key]);
      if (msg) nextErrors[key] = msg;
    });

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const update = (e) => {
    const { name } = e.target;
    let { value } = e.target;

    if (name === "phone") {
      value = value.replace(/\D/g, "").slice(0, 10);
    } else if (name === "postalCode") {
      value = value.replace(/\D/g, "").slice(0, 6);
    }

    setForm((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: validateSingleField(name, value),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({
      ...prev,
      [name]: validateSingleField(name, value),
    }));
  };

  // Finalize order in database after COD or Online Payment succeeds
  async function finalizeOrder(paymentDetails) {
    const { data } = await api.post("/orders", {
      items: items.map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity),
        size: item.size,
      })),
      shippingAddress: {
        ...form,
        addressType,
      },
      ...paymentDetails,
    });

    clearCart();
    navigate(`/orders/${data._id}`, { replace: true });
  }

  // Launch Razorpay Free Test Gateway (or fallback sandbox modal)
  async function handleOnlinePayment() {
    setLoading(true);
    try {
      const sdkLoaded = await loadRazorpayScript();
      const { data: pgOrder } = await api.post("/payments/create-order", {
        amount: total,
      });

      if (!sdkLoaded || !pgOrder?.keyId) {
        setLoading(false);
        setSandboxModalOpen(true);
        return;
      }

      const options = {
        key: pgOrder.keyId,
        amount: pgOrder.amount,
        currency: pgOrder.currency || "INR",
        name: "ShopSphere",
        description: `Order for ${totalItems} item(s)`,
        order_id: pgOrder.orderId,
        prefill: {
          name: form.fullName,
          contact: `+91${form.phone}`,
        },
        theme: {
          color: "#0f172a",
        },
        handler: async function (response) {
          try {
            setLoading(true);
            await api.post("/payments/verify", response);
            await finalizeOrder({
              paymentMethod: "ONLINE",
              paymentChannel: onlineChannel,
              paymentId: response.razorpay_payment_id,
              isPaid: true,
            });
          } catch (err) {
            setError(
              err.response?.data?.message ||
                "Payment captured, but order creation failed.",
            );
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        setError(
          resp.error?.description || "Payment failed. Please try again.",
        );
        setLoading(false);
      });
      rzp.open();
    } catch (err) {
      // If /payments/create-order isn't wired yet on backend, open built-in Sandbox Modal
      setLoading(false);
      setSandboxModalOpen(true);
    }
  }

  // Confirm simulated sandbox payment
  async function confirmSandboxPayment(e) {
    e.preventDefault();
    setSandboxModalOpen(false);
    setLoading(true);
    setError("");

    try {
      await finalizeOrder({
        paymentMethod: "ONLINE",
        paymentChannel: onlineChannel,
        paymentId: `pay_test_${Date.now()}`,
        isPaid: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to complete order. Ensure backend allows ONLINE paymentMethod.",
      );
      setLoading(false);
    }
  }

  // Main form submit
  async function submit(e) {
    e.preventDefault();
    setError("");

    if (!items.length) {
      setError("Your cart is empty.");
      return;
    }

    if (!validateForm()) {
      setError(
        "Please fix the highlighted delivery details before continuing.",
      );
      return;
    }

    if (selectedPayment === "EMI") {
      handleBuyWithEMI();
      return;
    }

    if (selectedPayment === "ONLINE") {
      await handleOnlinePayment();
      return;
    }

    // Cash on Delivery
    setLoading(true);
    try {
      await finalizeOrder({
        paymentMethod: "COD",
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to place order. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  // External EMI Calculator redirect
  function handleBuyWithEMI() {
    setError("");

    if (!items.length) {
      setError("Your cart is empty.");
      return;
    }

    if (!validateForm()) {
      setError("Please enter valid delivery details before proceeding to EMI.");
      return;
    }

    const cartData = items.map((item) => ({
      productId: item.productId,
      name: item.name,
      price: Number(item.price),
      image: item.image || "",
      quantity: Number(item.quantity),
      size: item.size || "",
    }));

    const invalidItem = cartData.some(
      (item) =>
        !item.productId ||
        !item.name ||
        !Number.isFinite(item.price) ||
        item.price < 0 ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1,
    );

    if (invalidItem) {
      setError(
        "Some products have missing or invalid details. Please check your cart.",
      );
      return;
    }

    try {
      const emiUrl = new URL(
        import.meta.env.VITE_EMI_URL || "https://shopshere-uedt.vercel.app/",
      );
      emiUrl.searchParams.set("cart", JSON.stringify(cartData));
      window.location.href = emiUrl.toString();
    } catch (err) {
      setError("Unable to open the EMI calculator. Please try again.");
    }
  }

  if (!items.length) {
    return (
      <main className="ss-co-page">
        <div className="ss-co-wrap">
          <section className="ss-co-empty">
            <div className="ss-co-empty-icon">
              <Truck size={30} strokeWidth={1.5} />
            </div>
            <span className="ss-co-eyebrow">SHOPSPHERE CHECKOUT</span>
            <h2>Your bag is currently empty</h2>
            <p>
              Add products from our store to review delivery options and place
              your order.
            </p>
            <Link to="/shop" className="ss-co-dark-btn">
              Explore collection
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="ss-co-page">
      <div className="ss-co-wrap">
        {/* Top Bar */}
        <div className="ss-co-topbar">
          <Link to="/cart" className="ss-co-back">
            <ArrowLeft size={16} />
            <span>Back to cart</span>
          </Link>

          <div className="ss-co-secure-pill">
            <Lock size={14} />
            <span>256-Bit Encrypted Checkout</span>
          </div>
        </div>

        {/* Header */}
        <header className="ss-co-header">
          <div>
            <span className="ss-co-eyebrow">FINAL STEP</span>
            <h1>Checkout</h1>
          </div>

          <div className="ss-co-delivery-badge">
            <Truck size={15} />
            <span>
              Estimated Delivery: <strong>{estDelivery}</strong>
            </span>
          </div>
        </header>

        <div className="ss-co-layout">
          {/* LEFT COLUMN: FORM */}
          <form className="ss-co-form" onSubmit={submit} noValidate>
            {/* STEP 1: DELIVERY ADDRESS */}
            <section className="ss-co-card">
              <div className="ss-co-card-head">
                <div className="ss-co-step-title">
                  <span className="ss-co-step-num">1</span>
                  <div>
                    <h2>Delivery Address</h2>
                    <p>Where should we dispatch your order?</p>
                  </div>
                </div>

                <div className="ss-addr-type-group">
                  {[
                    { id: "Home", icon: Home },
                    { id: "Work", icon: Briefcase },
                  ].map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      className={`ss-addr-pill ${
                        addressType === id ? "active" : ""
                      }`}
                      onClick={() => setAddressType(id)}
                    >
                      <Icon size={13} />
                      <span>{id}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ss-co-fields">
                <label className="ss-co-field">
                  <span>Full Name *</span>
                  <input
                    name="fullName"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={update}
                    onBlur={handleBlur}
                    aria-invalid={!!fieldErrors.fullName}
                    className={fieldErrors.fullName ? "ss-input-invalid" : ""}
                    autoComplete="name"
                    placeholder="Enter recipient's full name"
                  />
                  {fieldErrors.fullName && (
                    <small className="ss-field-err">
                      <AlertCircle size={12} /> {fieldErrors.fullName}
                    </small>
                  )}
                </label>

                <label className="ss-co-field">
                  <span>Mobile Number (10-digit) *</span>
                  <div className="ss-phone-input-wrap">
                    <span className="ss-phone-prefix">+91</span>
                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={form.phone}
                      onChange={update}
                      onBlur={handleBlur}
                      aria-invalid={!!fieldErrors.phone}
                      className={fieldErrors.phone ? "ss-input-invalid" : ""}
                      autoComplete="tel-national"
                      placeholder="9876543210"
                    />
                  </div>
                  {fieldErrors.phone && (
                    <small className="ss-field-err">
                      <AlertCircle size={12} /> {fieldErrors.phone}
                    </small>
                  )}
                </label>

                <label className="ss-co-field ss-co-field-wide">
                  <span>Street Address / Locality *</span>
                  <input
                    name="address"
                    type="text"
                    required
                    value={form.address}
                    onChange={update}
                    onBlur={handleBlur}
                    aria-invalid={!!fieldErrors.address}
                    className={fieldErrors.address ? "ss-input-invalid" : ""}
                    autoComplete="street-address"
                    placeholder="House/Flat no., building, street, area"
                  />
                  {fieldErrors.address && (
                    <small className="ss-field-err">
                      <AlertCircle size={12} /> {fieldErrors.address}
                    </small>
                  )}
                </label>

                <label className="ss-co-field">
                  <span>City / District *</span>
                  <input
                    name="city"
                    type="text"
                    required
                    value={form.city}
                    onChange={update}
                    onBlur={handleBlur}
                    aria-invalid={!!fieldErrors.city}
                    className={fieldErrors.city ? "ss-input-invalid" : ""}
                    autoComplete="address-level2"
                    placeholder="Enter your city"
                  />
                  {fieldErrors.city && (
                    <small className="ss-field-err">
                      <AlertCircle size={12} /> {fieldErrors.city}
                    </small>
                  )}
                </label>

                <label className="ss-co-field">
                  <span>PIN Code (6-digit) *</span>
                  <input
                    name="postalCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={form.postalCode}
                    onChange={update}
                    onBlur={handleBlur}
                    aria-invalid={!!fieldErrors.postalCode}
                    className={fieldErrors.postalCode ? "ss-input-invalid" : ""}
                    autoComplete="postal-code"
                    placeholder="700001"
                  />
                  {fieldErrors.postalCode && (
                    <small className="ss-field-err">
                      <AlertCircle size={12} /> {fieldErrors.postalCode}
                    </small>
                  )}
                </label>
              </div>
            </section>

            {/* STEP 2: PAYMENT METHOD */}
            <section className="ss-co-card">
              <div className="ss-co-card-head">
                <div className="ss-co-step-title">
                  <span className="ss-co-step-num">2</span>
                  <div>
                    <h2>Payment Method</h2>
                    <p>
                      Choose Online Payment, Cash on Delivery, or Pay with EMI.
                    </p>
                  </div>
                </div>
              </div>

              <div className="ss-pay-options">
                {/* 1. ONLINE PAYMENT (RAZORPAY / SANDBOX) */}
                <div
                  className={`ss-pay-card ${
                    selectedPayment === "ONLINE" ? "selected" : ""
                  }`}
                  onClick={() => setSelectedPayment("ONLINE")}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={selectedPayment === "ONLINE"}
                    onChange={() => setSelectedPayment("ONLINE")}
                  />
                  <div className="ss-pay-icon ss-pay-icon-emerald">
                    <Globe size={20} />
                  </div>
                  <div className="ss-pay-info">
                    <div className="ss-pay-row">
                      <strong>Online Payment (UPI / Cards / NetBanking)</strong>
                      <span className="ss-pay-badge ss-badge-green">
                        RAZORPAY GATEWAY
                      </span>
                    </div>
                    <span>
                      Pay securely via UPI apps, Credit/Debit Cards, or
                      NetBanking.
                    </span>

                    {selectedPayment === "ONLINE" && (
                      <div
                        className="ss-online-channels"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {[
                          {
                            id: "UPI",
                            label: "UPI (GPay / PhonePe / Paytm)",
                            icon: Smartphone,
                          },
                          {
                            id: "CARD",
                            label: "Credit / Debit Card",
                            icon: CreditCard,
                          },
                          {
                            id: "NETBANKING",
                            label: "NetBanking",
                            icon: Globe,
                          },
                        ].map(({ id, label, icon: ChIcon }) => (
                          <button
                            key={id}
                            type="button"
                            className={`ss-channel-chip ${
                              onlineChannel === id ? "active" : ""
                            }`}
                            onClick={() => setOnlineChannel(id)}
                          >
                            <ChIcon size={13} />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. CASH ON DELIVERY */}
                <div
                  className={`ss-pay-card ${
                    selectedPayment === "COD" ? "selected" : ""
                  }`}
                  onClick={() => setSelectedPayment("COD")}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={selectedPayment === "COD"}
                    onChange={() => setSelectedPayment("COD")}
                  />
                  <div className="ss-pay-icon">
                    <Banknote size={20} />
                  </div>
                  <div className="ss-pay-info">
                    <div className="ss-pay-row">
                      <strong>Cash on Delivery (COD)</strong>
                      <span className="ss-pay-badge">PAY AT DOORSTEP</span>
                    </div>
                    <span>
                      Pay via Cash or QR/UPI when your package is delivered.
                    </span>
                  </div>
                </div>

                {/* 3. PAY WITH EMI */}
                <div
                  className={`ss-pay-card ${
                    selectedPayment === "EMI" ? "selected" : ""
                  }`}
                  onClick={() => setSelectedPayment("EMI")}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={selectedPayment === "EMI"}
                    onChange={() => setSelectedPayment("EMI")}
                  />
                  <div className="ss-pay-icon ss-pay-icon-accent">
                    <CreditCard size={20} />
                  </div>
                  <div className="ss-pay-info">
                    <div className="ss-pay-row">
                      <strong>Pay with EMI</strong>
                      <span className="ss-pay-badge ss-badge-blue">
                        <Sparkles size={11} /> From ~₹
                        {estimatedMonthlyEmi.toLocaleString("en-IN")}/mo
                      </span>
                    </div>
                    <span>
                      Split your order into 3 to 24 easy monthly installments on
                      our EMI calculator portal.
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {error && (
              <p className="ss-co-error" role="alert">
                {error}
              </p>
            )}

            {/* ACTION BUTTONS */}
            <div className="ss-co-actions">
              <button
                type="submit"
                disabled={loading}
                className="ss-co-dark-btn ss-co-submit-btn"
              >
                {loading ? (
                  "Processing..."
                ) : selectedPayment === "EMI" ? (
                  <>
                    Proceed to Pay with EMI <ArrowUpRight size={18} />
                  </>
                ) : selectedPayment === "ONLINE" ? (
                  <>Pay Online · ₹{total.toLocaleString("en-IN")}</>
                ) : (
                  <>Place COD Order · ₹{total.toLocaleString("en-IN")}</>
                )}
              </button>

              {selectedPayment !== "EMI" && (
                <button
                  type="button"
                  className="ss-co-emi-btn"
                  onClick={handleBuyWithEMI}
                  disabled={loading}
                >
                  <CreditCard size={17} />
                  <span>Pay with EMI</span>
                </button>
              )}
            </div>

            <p className="ss-co-footnote">
              <ShieldCheck size={14} />
              <span>
                Your contact & address details are encrypted and used only for
                delivery updates.
              </span>
            </p>
          </form>

          {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
          <aside className="ss-co-sidebar">
            <div className="ss-co-summary-card">
              <div className="ss-co-sum-head">
                <div>
                  <span className="ss-co-eyebrow">ORDER SUMMARY</span>
                  <h2>
                    {totalItems} {totalItems === 1 ? "Item" : "Items"}
                  </h2>
                </div>
                <Link to="/cart" className="ss-co-edit-link">
                  Edit
                </Link>
              </div>

              <div className="ss-co-items">
                {items.map((item) => (
                  <div className="ss-co-item" key={item.key}>
                    <div className="ss-co-thumb">
                      <img src={item.image} alt={item.name} />
                      <span className="ss-co-qty-badge">{item.quantity}</span>
                    </div>

                    <div className="ss-co-item-meta">
                      <strong>{item.name}</strong>
                      {item.size && <span>Variant: {item.size}</span>}
                      <small>
                        ₹{Number(item.price).toLocaleString("en-IN")} each
                      </small>
                    </div>

                    <strong className="ss-co-item-price">
                      ₹
                      {(
                        Number(item.price) * Number(item.quantity)
                      ).toLocaleString("en-IN")}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="ss-co-calc">
                <div className="ss-co-line">
                  <span>Items Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>

                <div className="ss-co-line">
                  <span>Delivery Charges</span>
                  <span className="ss-co-free">FREE</span>
                </div>

                <div className="ss-co-total">
                  <div>
                    <strong>Order Total</strong>
                    <span>Inclusive of all taxes</span>
                  </div>
                  <strong>₹{total.toLocaleString("en-IN")}</strong>
                </div>
              </div>

              <div className="ss-co-trust">
                <div>
                  <CheckCircle2 size={15} />
                  <span>Genuine Products & Brand Warranty</span>
                </div>
                <div>
                  <RotateCcw size={15} />
                  <span>7-Day Easy Doorstep Replacement</span>
                </div>
                <div>
                  <MapPin size={15} />
                  <span>SMS & live tracking updates on +91</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* BUILT-IN FREE SANDBOX PAYMENT MODAL (FALLBACK WHEN RAZORPAY KEYS AREN'T SET) */}
      {sandboxModalOpen && (
        <div
          className="ss-pg-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ss-pg-title"
        >
          <div className="ss-pg-modal">
            <div className="ss-pg-head">
              <div>
                <span className="ss-pg-badge">TEST SANDBOX GATEWAY</span>
                <h3 id="ss-pg-title">ShopSphere Secure Pay</h3>
              </div>
              <button
                type="button"
                className="ss-pg-close"
                onClick={() => setSandboxModalOpen(false)}
                aria-label="Close payment window"
              >
                <X size={18} />
              </button>
            </div>

            <div className="ss-pg-amount-bar">
              <span>Payable Amount ({onlineChannel})</span>
              <strong>₹{total.toLocaleString("en-IN")}</strong>
            </div>

            <form className="ss-pg-body" onSubmit={confirmSandboxPayment}>
              <label className="ss-co-field">
                <span>
                  {onlineChannel === "UPI"
                    ? "Test UPI ID"
                    : onlineChannel === "CARD"
                      ? "Test Card Number"
                      : "Select Demo Bank"}
                </span>
                {onlineChannel === "NETBANKING" ? (
                  <select defaultValue="HDFC">
                    <option value="HDFC">HDFC Bank (Test)</option>
                    <option value="SBI">State Bank of India (Test)</option>
                    <option value="ICICI">ICICI Bank (Test)</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={
                      onlineChannel === "UPI"
                        ? sandboxUpiId
                        : "4111 1111 1111 1111"
                    }
                    onChange={(e) => setSandboxUpiId(e.target.value)}
                  />
                )}
              </label>

              <p className="ss-pg-hint">
                Running in free test mode — no real money is deducted. Add{" "}
                <code>RAZORPAY_KEY_ID</code> on your backend to launch the
                official Razorpay popup.
              </p>

              <button type="submit" className="ss-co-dark-btn ss-pg-pay-btn">
                <Lock size={15} />
                <span>
                  Simulate Successful Payment · ₹{total.toLocaleString("en-IN")}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
