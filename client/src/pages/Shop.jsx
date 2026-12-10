import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  ChevronRight,
  Cpu,
  Filter,
  Headphones,
  Laptop,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import api from "../services/api";
import ProductCard from "../components/ProductCard";

const CATEGORIES = [
  { id: "All", label: "All Products", icon: Layers },
  { id: "Audio", label: "Audio", icon: Headphones },
  { id: "Mobile", label: "Mobile", icon: Smartphone },
  { id: "Laptop", label: "Laptop", icon: Laptop },
  { id: "Accessories", label: "Accessories", icon: Cpu },
];

const PRICE_RANGES = [
  { id: "all", label: "Any Price", min: 0, max: Infinity },
  { id: "under-2k", label: "Under ₹2,000", min: 0, max: 2000 },
  { id: "2k-15k", label: "₹2,000 – ₹15,000", min: 2000, max: 15000 },
  { id: "15k-50k", label: "₹15,000 – ₹50,000", min: 15000, max: 50000 },
  { id: "above-50k", label: "Above ₹50,000", min: 50000, max: Infinity },
];

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get("category") || "All";
  const matchedCat =
    CATEGORIES.find((c) => c.id.toLowerCase() === initialCategory.toLowerCase())
      ?.id || "All";

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(matchedCat);
  const [sort, setSort] = useState("newest");
  const [priceRange, setPriceRange] = useState("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sync URL params when category changes from Home links
  useEffect(() => {
    const urlCat = searchParams.get("category");
    if (urlCat) {
      const found = CATEGORIES.find(
        (c) => c.id.toLowerCase() === urlCat.toLowerCase(),
      );
      if (found && found.id !== category) {
        setCategory(found.id);
      }
    }
  }, [searchParams]);

  // Existing debounced API fetch
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category !== "All") params.set("category", category);
      if (sort !== "newest") params.set("sort", sort);

      api
        .get(`/products?${params}`)
        .then(({ data }) => {
          setProducts(Array.isArray(data) ? data : []);
          setError("");
        })
        .catch(() =>
          setError("Unable to load products. Is the backend running?"),
        )
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [search, category, sort]);

  // Client-side refinement for budget & stock status
  const filteredProducts = useMemo(() => {
    const activeRange =
      PRICE_RANGES.find((r) => r.id === priceRange) || PRICE_RANGES[0];

    return products.filter((p) => {
      const price = Number(p.price) || 0;
      const matchesPrice = price >= activeRange.min && price <= activeRange.max;
      const matchesStock =
        !inStockOnly || p.stock === undefined || Number(p.stock) > 0;
      return matchesPrice && matchesStock;
    });
  }, [products, priceRange, inStockOnly]);

  const handleCategorySelect = (catId) => {
    setCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === "All") {
      next.delete("category");
    } else {
      next.set("category", catId);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearch("");
    setCategory("All");
    setSort("newest");
    setPriceRange("all");
    setInStockOnly(false);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    category !== "All" ||
    priceRange !== "all" ||
    inStockOnly ||
    sort !== "newest";

  return (
    <main className="ss-shop-page">
      <div className="ss-shop-wrap">
        {/* Top Breadcrumb + Mini Offer Strip */}
        <div className="ss-shop-top-strip">
          <nav className="ss-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <span>Store</span>
            {category !== "All" && (
              <>
                <ChevronRight size={14} />
                <strong>{category}</strong>
              </>
            )}
          </nav>

          <div className="ss-shop-promo-pill">
            <Tag size={14} />
            <span>
              Use code <strong>SPHERE500</strong> for ₹500 off orders above
              ₹1,999
            </span>
          </div>
        </div>

        {/* Catalog Header + Search Bar */}
        <header className="ss-shop-hero">
          <div className="ss-shop-title-block">
            <span className="ss-shop-eyebrow">
              <Sparkles size={13} /> SHOPSPHERE CATALOG
            </span>
            <h1>
              {category === "All"
                ? "All Electronics & Gear"
                : `${category} Collection`}
            </h1>
            <p>
              Compare specs, filter by budget, and get fast doorstep delivery on
              authentic tech.
            </p>
          </div>

          <div className="ss-shop-search-wrap">
            <div className="ss-shop-search-box">
              <Search size={18} className="ss-search-ico" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search laptops, earbuds, smartphones, accessories..."
                aria-label="Search products"
              />
              {search && (
                <button
                  type="button"
                  className="ss-clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Quick Category Pill Strip */}
        <div className="ss-shop-cat-strip">
          {CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleCategorySelect(id)}
              className={`ss-shop-cat-pill ${category === id ? "active" : ""}`}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Main 2-Column Storefront Layout */}
        <div className="ss-shop-layout">
          {/* LEFT FILTER SIDEBAR */}
          <aside
            className={`ss-shop-sidebar ${mobileFiltersOpen ? "is-open" : ""}`}
          >
            <div className="ss-sidebar-card">
              <div className="ss-sidebar-head">
                <div className="ss-sidebar-title">
                  <SlidersHorizontal size={16} />
                  <h2>Filters</h2>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="ss-reset-link"
                    onClick={resetAllFilters}
                  >
                    Clear all
                  </button>
                )}

                <button
                  type="button"
                  className="ss-mobile-close"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Category Group */}
              <div className="ss-filter-group">
                <h3>Category</h3>
                <div className="ss-filter-list">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`ss-filter-option ${
                        category === c.id ? "active" : ""
                      }`}
                      onClick={() => handleCategorySelect(c.id)}
                    >
                      <span>{c.label}</span>
                      {category === c.id && <span className="ss-active-dot" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Budget Group */}
              <div className="ss-filter-group">
                <h3>Price Range</h3>
                <div className="ss-filter-list">
                  {PRICE_RANGES.map((range) => (
                    <label key={range.id} className="ss-radio-row">
                      <input
                        type="radio"
                        name="priceRange"
                        checked={priceRange === range.id}
                        onChange={() => setPriceRange(range.id)}
                      />
                      <span>{range.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="ss-filter-group ss-filter-group-last">
                <h3>Availability</h3>
                <label className="ss-check-row">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                  />
                  <span>In Stock Only</span>
                </label>
              </div>
            </div>
          </aside>

          {/* RIGHT RESULTS COLUMN */}
          <section className="ss-shop-results">
            {/* Toolbar: Count + Quick Sort Tabs */}
            <div className="ss-results-toolbar">
              <div className="ss-toolbar-left">
                <button
                  type="button"
                  className="ss-mobile-filter-btn"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                >
                  <Filter size={15} />
                  <span>Filters</span>
                </button>

                <span className="ss-results-count">
                  Showing <strong>{filteredProducts.length}</strong>{" "}
                  {filteredProducts.length === 1 ? "product" : "products"}
                  {category !== "All" && (
                    <>
                      {" "}
                      in <strong>{category}</strong>
                    </>
                  )}
                </span>
              </div>

              <div className="ss-sort-controls">
                <div className="ss-sort-pills">
                  {[
                    { value: "newest", label: "Newest" },
                    { value: "price-asc", label: "Price: Low to High" },
                    { value: "price-desc", label: "Price: High to Low" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`ss-sort-tab ${
                        sort === opt.value ? "active" : ""
                      }`}
                      onClick={() => setSort(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Compact Dropdown for smaller screens */}
                <label className="ss-sort-select-wrap">
                  <ArrowUpDown size={14} />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="newest">Sort: Latest</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="ss-active-chips">
                {category !== "All" && (
                  <span className="ss-chip">
                    Category: {category}
                    <button
                      type="button"
                      onClick={() => handleCategorySelect("All")}
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
                {priceRange !== "all" && (
                  <span className="ss-chip">
                    {PRICE_RANGES.find((r) => r.id === priceRange)?.label}
                    <button type="button" onClick={() => setPriceRange("all")}>
                      <X size={12} />
                    </button>
                  </span>
                )}
                {inStockOnly && (
                  <span className="ss-chip">
                    In Stock
                    <button type="button" onClick={() => setInStockOnly(false)}>
                      <X size={12} />
                    </button>
                  </span>
                )}
                {search.trim() && (
                  <span className="ss-chip">
                    “{search.trim()}”
                    <button type="button" onClick={() => setSearch("")}>
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>
            )}

            {error && (
              <p className="notice error" role="alert">
                {error}
              </p>
            )}

            {/* Loading Skeletons */}
            {loading ? (
              <div className="ss-shop-grid">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div className="ss-skeleton-card" key={n}>
                    <div className="ss-skel-img" />
                    <div className="ss-skel-line ss-skel-lg" />
                    <div className="ss-skel-line ss-skel-sm" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="ss-shop-grid">
                {filteredProducts.map((p) => (
                  <div className="ss-shop-card-slot" key={p._id}>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            ) : (
              !error && (
                <div className="ss-shop-empty">
                  <h3>No matching electronics found</h3>
                  <p>
                    Try clearing one of your active filters or searching with a
                    broader keyword.
                  </p>
                  <button
                    type="button"
                    className="ss-reset-btn"
                    onClick={resetAllFilters}
                  >
                    <RotateCcw size={15} />
                    <span>Reset all filters</span>
                  </button>
                </div>
              )
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
