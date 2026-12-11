import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  Image as ImageIcon,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";

import api from "../services/api";
import { downloadAdminOrderBillPdf } from "../utils/generateOrderPdf";

const blank = {
  name: "",
  slug: "",
  description: "",
  category: "Mobile",
  price: "",
  image: "",
  sizes: "",
  stock: "0",
  featured: false,
};

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function Admin() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Table search & filter states
  const [productQuery, setProductQuery] = useState("");
  const [productCatFilter, setProductCatFilter] = useState("All");
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");

  async function load() {
    setLoadingData(true);
    try {
      const [p, o] = await Promise.all([
        api.get("/products"),
        api.get("/orders"),
      ]);

      setProducts(Array.isArray(p.data) ? p.data : p.data?.products || []);
      setOrders(Array.isArray(o.data) ? o.data : o.data?.orders || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load admin data.");
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function change(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({
      ...f,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function edit(p) {
    setEditing(p._id);

    const formattedSizes = Array.isArray(p.sizes)
      ? p.sizes
          .map((sz) => {
            const vp = p.variantPrices?.[sz];
            return Number.isFinite(Number(vp)) && Number(vp) > 0
              ? `${sz}:${vp}`
              : sz;
          })
          .join(", ")
      : "";

    setForm({
      ...blank,
      ...p,
      sizes: formattedSizes,
      price: String(p.price ?? ""),
      stock: String(p.stock ?? 0),
      category: p.category || "Mobile",
      featured: Boolean(p.featured),
    });
    setError("");
    setMessage("");
    document.getElementById("product-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function cancelEdit() {
    setEditing(null);
    setForm(blank);
    setError("");
    setMessage("");
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!form.category || form.category === "All") {
      setError("Please select a valid product category.");
      return;
    }
    if (
      form.price === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) <= 0
    ) {
      setError("Please enter a valid product price greater than zero.");
      return;
    }
    if (
      form.stock === "" ||
      !Number.isFinite(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setError("Please enter a valid stock quantity.");
      return;
    }
    if (!form.image.trim() || !form.description.trim()) {
      setError("Product image URL and description are required.");
      return;
    }

    setSaving(true);

    const parsedSizes = [];
    const parsedVariantPrices = {};

    String(form.sizes || "")
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .forEach((entry) => {
        const [labelPart, pricePart] = entry.split(":").map((s) => s.trim());
        if (!labelPart) return;
        parsedSizes.push(labelPart);
        const numPrice = Number(pricePart);
        if (pricePart && Number.isFinite(numPrice) && numPrice > 0) {
          parsedVariantPrices[labelPart] = numPrice;
        }
      });

    const payload = {
      name: form.name.trim(),
      slug:
        form.slug.trim() ||
        form.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price),
      image: form.image.trim(),
      sizes: parsedSizes,
      variantPrices: parsedVariantPrices,
      stock: Number(form.stock),
      featured: Boolean(form.featured),
    };

    try {
      if (editing) {
        await api.put(`/products/${editing}`, payload);
      } else {
        await api.post("/products", payload);
      }

      setMessage(
        editing
          ? "Product updated successfully."
          : "Product created and added to catalog.",
      );
      setForm(blank);
      setEditing(null);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Unable to save product.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this product permanently?")) return;

    setError("");
    setMessage("");

    try {
      await api.delete(`/products/${id}`);
      setMessage("Product deleted from catalog.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete product.");
    }
  }

  async function status(id, value) {
    setError("");
    setMessage("");

    try {
      await api.patch(`/orders/${id}/status`, { status: value });
      setOrders((old) =>
        old.map((o) => (o._id === id ? { ...o, status: value } : o)),
      );
      setMessage(`Order #${id.slice(-7)} updated to ${value}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update order status.");
    }
  }

  // KPI Metrics
  const revenue = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const stockCount = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
  const lowStock = products.filter(
    (p) => Number(p.stock) > 0 && Number(p.stock) <= 5,
  ).length;
  const outOfStock = products.filter((p) => Number(p.stock) === 0).length;

  // Filtered Products
  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesQuery =
        !productQuery.trim() ||
        p.name?.toLowerCase().includes(productQuery.toLowerCase()) ||
        p.category?.toLowerCase().includes(productQuery.toLowerCase());

      if (!matchesQuery) return false;
      if (productCatFilter === "All") return true;
      if (productCatFilter === "Low Stock") return Number(p.stock) <= 5;
      return p.category === productCatFilter;
    });
  }, [products, productQuery, productCatFilter]);

  // Filtered Orders
  const visibleOrders = useMemo(() => {
    if (orderStatusFilter === "All") return orders;
    return orders.filter(
      (o) =>
        String(o.status || "").toLowerCase() ===
        orderStatusFilter.toLowerCase(),
    );
  }, [orders, orderStatusFilter]);

  const formatPaymentLabel = (method) => {
    if (method === "COD") return "Cash on Delivery";
    if (method === "ONLINE") return "Online Payment";
    if (method === "EMI") return "EMI Plan";
    return method || "Unpaid";
  };

  return (
    <main className="ss-adm-page">
      <div className="ss-adm-wrap">
        {/* Top Breadcrumb */}
        <div className="ss-adm-topbar">
          <nav className="ss-adm-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <strong>Store Admin</strong>
          </nav>

          <span className="ss-adm-role-chip">
            <ShieldCheck size={14} />
            <span>Store Administrator</span>
          </span>
        </div>

        {/* Hero Header */}
        <header className="ss-adm-hero">
          <div>
            <span className="ss-adm-eyebrow">
              <Sparkles size={13} /> SHOPSPHERE SELLER & CATALOG CONSOLE
            </span>
            <h1>Store Administration</h1>
            <p>
              Manage hardware listings, monitor inventory stock levels, and
              fulfill customer orders.
            </p>
          </div>

          <div className="ss-adm-hero-actions">
            <button
              type="button"
              className="ss-adm-ghost-btn"
              onClick={load}
              disabled={loadingData}
            >
              <RefreshCw
                size={15}
                className={loadingData ? "ss-adm-spin" : ""}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="ss-adm-primary-btn"
              onClick={() =>
                document
                  .getElementById("product-form")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <Plus size={16} />
              <span>Add New Product</span>
            </button>
          </div>
        </header>

        {/* Feedback Banners */}
        {message && (
          <div className="ss-adm-alert ss-alert-ok" role="status">
            <CheckCircle2 size={17} />
            <span>{message}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setMessage("")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {error && (
          <div className="ss-adm-alert ss-alert-err" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setError("")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* 4 KPI Cards */}
        <section className="ss-adm-kpis">
          <article className="ss-kpi-card">
            <div className="ss-kpi-top">
              <span>CATALOGUE PRODUCTS</span>
              <div className="ss-kpi-ico ss-ico-blue">
                <Package size={18} />
              </div>
            </div>
            <strong className="ss-kpi-val">{products.length}</strong>
            <div className="ss-kpi-foot">
              <span>Active store listings</span>
              <ArrowUpRight size={14} />
            </div>
          </article>

          <article className="ss-kpi-card">
            <div className="ss-kpi-top">
              <span>TOTAL ORDERS</span>
              <div className="ss-kpi-ico ss-ico-indigo">
                <ShoppingBag size={18} />
              </div>
            </div>
            <strong className="ss-kpi-val">{orders.length}</strong>
            <div className="ss-kpi-foot">
              <span>Customer orders recorded</span>
              <ArrowUpRight size={14} />
            </div>
          </article>

          <article className="ss-kpi-card ss-kpi-dark">
            <div className="ss-kpi-top">
              <span>GROSS ORDER VALUE*</span>
              <div className="ss-kpi-ico ss-ico-sky">
                <IndianRupee size={18} />
              </div>
            </div>
            <strong className="ss-kpi-val">{money(revenue)}</strong>
            <div className="ss-kpi-foot">
              <span>Combined order totals</span>
              <TrendingUp size={14} />
            </div>
          </article>

          <article className="ss-kpi-card">
            <div className="ss-kpi-top">
              <span>UNITS IN STOCK</span>
              <div className="ss-kpi-ico ss-ico-emerald">
                <Boxes size={18} />
              </div>
            </div>
            <strong className="ss-kpi-val">{stockCount}</strong>
            <div className="ss-kpi-foot">
              <span>
                {outOfStock > 0
                  ? `${outOfStock} out of stock`
                  : lowStock > 0
                    ? `${lowStock} running low`
                    : "All stock healthy"}
              </span>
              <ArrowUpRight size={14} />
            </div>
          </article>
        </section>

        {/* SECTION 1: ADD / EDIT PRODUCT FORM + LIVE PREVIEW */}
        <section className="ss-adm-panel" id="product-form">
          <div className="ss-panel-head">
            <div className="ss-panel-title">
              <div className="ss-panel-ico">
                {editing ? <Pencil size={18} /> : <Plus size={19} />}
              </div>
              <div>
                <span className="ss-panel-kicker">CATALOGUE MANAGEMENT</span>
                <h2>{editing ? "Edit Product Listing" : "Add New Product"}</h2>
              </div>
            </div>

            {editing && (
              <span className="ss-editing-pill">EDITING PRODUCT</span>
            )}
          </div>

          <div className="ss-form-split">
            <form className="ss-adm-form" onSubmit={save}>
              <div className="ss-form-grid">
                <label className="ss-field">
                  <span>Product Name *</span>
                  <input
                    name="name"
                    required
                    value={form.name}
                    onChange={change}
                    placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                  />
                </label>

                <label className="ss-field">
                  <span>URL Slug (optional)</span>
                  <input
                    name="slug"
                    value={form.slug}
                    onChange={change}
                    placeholder="auto-generated-from-name"
                  />
                </label>

                <label className="ss-field">
                  <span>Category *</span>
                  <select
                    name="category"
                    value={form.category}
                    onChange={change}
                  >
                    <option value="Mobile">Mobile</option>
                    <option value="Laptop">Laptop</option>
                    <option value="Audio">Audio</option>
                    <option value="Accessories">Accessories</option>
                  </select>
                </label>

                <label className="ss-field">
                  <span>Base Price (₹) *</span>
                  <input
                    name="price"
                    required
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={change}
                    placeholder="24990"
                  />
                </label>

                <label className="ss-field">
                  <span>Available Stock (Units) *</span>
                  <input
                    name="stock"
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={change}
                    placeholder="15"
                  />
                </label>

                <label className="ss-field">
                  <span>Variants & Prices (Variant:Price)</span>
                  <input
                    name="sizes"
                    value={form.sizes}
                    onChange={change}
                    placeholder="e.g. 128GB:69999, 256GB:79999"
                  />
                  <small>
                    Use <code>Variant:Price</code> for different prices, or
                    plain <code>128GB, 256GB</code> for base price.
                  </small>
                </label>

                <label className="ss-field ss-field-full">
                  <span>Product Image URL *</span>
                  <div className="ss-url-wrap">
                    <ImageIcon size={16} />
                    <input
                      name="image"
                      required
                      type="url"
                      value={form.image}
                      onChange={change}
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>
                </label>

                <label className="ss-field ss-field-full">
                  <span>Product Description *</span>
                  <textarea
                    name="description"
                    required
                    value={form.description}
                    onChange={change}
                    rows="3"
                    placeholder="Key specs, battery life, processor, warranty, and box contents..."
                  />
                </label>
              </div>

              <label className="ss-featured-toggle">
                <input
                  name="featured"
                  type="checkbox"
                  checked={!!form.featured}
                  onChange={change}
                />
                <span className="ss-star-box">
                  <Star size={15} />
                </span>
                <div>
                  <strong>Feature on Homepage</strong>
                  <small>
                    Highlight this product in the “Deals Worth Exploring”
                    section.
                  </small>
                </div>
              </label>

              <div className="ss-form-btns">
                <button
                  type="submit"
                  className="ss-adm-dark-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <RefreshCw size={15} className="ss-adm-spin" />
                  ) : editing ? (
                    <Save size={15} />
                  ) : (
                    <Plus size={16} />
                  )}
                  <span>
                    {saving
                      ? "Saving..."
                      : editing
                        ? "Save Changes"
                        : "Create Product"}
                  </span>
                </button>

                {editing && (
                  <button
                    type="button"
                    className="ss-adm-cancel-btn"
                    onClick={cancelEdit}
                    disabled={saving}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            {/* LIVE CARD PREVIEW */}
            <aside className="ss-preview-card">
              <span className="ss-preview-label">LIVE STORE PREVIEW</span>

              <div className="ss-preview-img">
                {form.image ? (
                  <img
                    src={form.image}
                    alt={form.name || "Preview"}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="ss-preview-placeholder">
                    <ImageIcon size={28} />
                    <span>Image preview appears here</span>
                  </div>
                )}
                {form.featured && (
                  <span className="ss-preview-feat">
                    <Star size={11} /> Featured
                  </span>
                )}
              </div>

              <div className="ss-preview-meta">
                <span className="ss-preview-cat">
                  {form.category || "Category"}
                </span>
                <strong>{form.name || "Product Title Preview"}</strong>
                <div className="ss-preview-bottom">
                  <b>{money(form.price || 0)}</b>
                  <span>{Number(form.stock || 0)} in stock</span>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* SECTION 2: PRODUCT INVENTORY TABLE */}
        <section className="ss-adm-panel">
          <div className="ss-panel-head">
            <div className="ss-panel-title">
              <div className="ss-panel-ico">
                <Package size={18} />
              </div>
              <div>
                <span className="ss-panel-kicker">INVENTORY</span>
                <h2>Product Catalogue ({visibleProducts.length})</h2>
              </div>
            </div>

            {/* Search & Category Filter */}
            <div className="ss-table-controls">
              <div className="ss-table-search">
                <Search size={15} />
                <input
                  type="text"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search products..."
                />
              </div>

              <div className="ss-filter-pills">
                {[
                  "All",
                  "Mobile",
                  "Laptop",
                  "Audio",
                  "Accessories",
                  "Low Stock",
                ].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`ss-tab-pill ${
                      productCatFilter === cat ? "active" : ""
                    }`}
                    onClick={() => setProductCatFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ss-table-scroll">
            <table className="ss-adm-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>CATEGORY</th>
                  <th>PRICE</th>
                  <th>STOCK</th>
                  <th className="ss-th-right">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {visibleProducts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="ss-tbl-prod">
                        <img src={p.image} alt={p.name} />
                        <div>
                          <strong>{p.name}</strong>
                          <span>
                            {p.featured ? (
                              <em className="ss-feat-tag">
                                <Star size={11} /> Featured
                              </em>
                            ) : (
                              "Standard listing"
                            )}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="ss-cat-badge">{p.category}</span>
                    </td>

                    <td className="ss-tbl-price">{money(p.price)}</td>

                    <td>
                      <span
                        className={`ss-stock-pill ${
                          Number(p.stock) === 0
                            ? "ss-stock-out"
                            : Number(p.stock) <= 5
                              ? "ss-stock-low"
                              : "ss-stock-ok"
                        }`}
                      >
                        {Number(p.stock) === 0
                          ? "Out of stock"
                          : `${p.stock} units`}
                      </span>
                    </td>

                    <td>
                      <div className="ss-tbl-actions">
                        <button
                          type="button"
                          className="ss-act-edit"
                          onClick={() => edit(p)}
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          className="ss-act-del"
                          onClick={() => remove(p._id)}
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!visibleProducts.length && (
                  <tr>
                    <td colSpan="5" className="ss-tbl-empty">
                      <Package size={24} />
                      <span>No matching products in your inventory.</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION 3: RECENT ORDERS TABLE */}
        <section className="ss-adm-panel">
          <div className="ss-panel-head">
            <div className="ss-panel-title">
              <div className="ss-panel-ico">
                <ClipboardList size={18} />
              </div>
              <div>
                <span className="ss-panel-kicker">FULFILMENT</span>
                <h2>Customer Orders ({visibleOrders.length})</h2>
              </div>
            </div>

            <div className="ss-filter-pills">
              {[
                "All",
                "Placed",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
              ].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`ss-tab-pill ${
                    orderStatusFilter === st ? "active" : ""
                  }`}
                  onClick={() => setOrderStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="ss-table-scroll">
            <table className="ss-adm-table">
              <thead>
                <tr>
                  <th>ORDER / CUSTOMER</th>
                  <th>TOTAL</th>
                  <th>PAYMENT</th>
                  <th className="ss-th-right">BILL & STATUS</th>
                </tr>
              </thead>

              <tbody>
                {visibleOrders.map((o) => {
                  const isPaid = o.isPaid || o.paymentStatus === "paid";
                  return (
                    <tr key={o._id}>
                      <td>
                        <div className="ss-ord-cust">
                          <div className="ss-ord-avatar">
                            {(
                              o.shippingAddress?.fullName ||
                              o.user?.name ||
                              "C"
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div>
                            <strong>#{o._id.slice(-7).toUpperCase()}</strong>
                            <span>
                              {o.shippingAddress?.fullName ||
                                o.user?.name ||
                                "Customer"}
                            </span>
                            <small>
                              {[
                                o.shippingAddress?.city,
                                o.shippingAddress?.postalCode,
                                o.shippingAddress?.phone
                                  ? `+91 ${o.shippingAddress.phone}`
                                  : "",
                              ]
                                .filter(Boolean)
                                .join(" · ") || o.user?.email}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td className="ss-tbl-price">{money(o.total)}</td>

                      <td>
                        <span className="ss-pay-chip">
                          {formatPaymentLabel(o.paymentMethod)}
                        </span>
                        <div
                          style={{
                            fontSize: "11px",
                            marginTop: "4px",
                            fontWeight: 700,
                            color: isPaid ? "#059669" : "#b45309",
                          }}
                        >
                          {isPaid ? "Paid" : "Pending"}
                        </div>
                      </td>

                      <td className="ss-th-right">
                        <div className="ss-ord-right-controls">
                          <button
                            type="button"
                            className="ss-bill-pdf-btn"
                            onClick={() => downloadAdminOrderBillPdf(o)}
                            title={`Download Customer Bill PDF for #${o._id
                              .slice(-7)
                              .toUpperCase()}`}
                          >
                            <Download size={13} />
                            <span>Bill PDF</span>
                          </button>

                          <select
                            className={`ss-status-sel ss-st-${String(o.status)
                              .toLowerCase()
                              .replace(/[^a-z]+/g, "-")}`}
                            value={o.status}
                            onChange={(e) => status(o._id, e.target.value)}
                            aria-label={`Status for order ${o._id}`}
                          >
                            <option>Placed</option>
                            <option>Processing</option>
                            <option>Shipped</option>
                            <option>Delivered</option>
                            <option>Cancelled</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {!visibleOrders.length && (
                  <tr>
                    <td colSpan="4" className="ss-tbl-empty">
                      <ShoppingBag size={24} />
                      <span>No orders found for this filter.</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="ss-adm-footnote">
            *Gross order value reflects the sum of recorded order totals. Status
            updates sync immediately with customer order tracking.
          </p>
        </section>
      </div>
    </main>
  );
}
