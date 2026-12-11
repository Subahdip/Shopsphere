import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck2,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { fetchMyEmiApplications } from "../services/emiApplicationsApi";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function statusBadgeClass(status = "") {
  return `ss-emi-badge ss-emi-st-${String(status)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

export default function MyEmiApplications() {
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  async function load(targetPage = page) {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyEmiApplications({
        page: targetPage,
        limit: 10,
      });
      setApplications(data.applications || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load your EMI applications.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(page);
  }, [page]);

  const emiUrl =
    import.meta.env.VITE_EMI_URL || "https://shopshere-uedt.vercel.app";

  const availableStatuses = useMemo(() => {
    const unique = Array.from(
      new Set(applications.map((app) => app.status).filter(Boolean)),
    );
    return ["All", ...unique];
  }, [applications]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchesStatus =
        statusFilter === "All" ||
        String(app.status || "").toLowerCase() === statusFilter.toLowerCase();

      if (!matchesStatus) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;

      const matchesId =
        app.applicationId?.toLowerCase().includes(q) ||
        app.emiOrderId?.toLowerCase().includes(q);
      const matchesProduct = (app.product || []).some((item) =>
        item.name?.toLowerCase().includes(q),
      );
      return matchesId || matchesProduct;
    });
  }, [applications, statusFilter, searchQuery]);

  return (
    <main className="ss-emi-page">
      <div className="ss-emi-wrap">
        {/* Top Breadcrumb */}
        <div className="ss-emi-topbar">
          <nav className="ss-emi-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/profile">Account</Link>
            <ChevronRight size={14} />
            <strong>My EMIs</strong>
          </nav>

          <Link to="/orders" className="ss-emi-orders-link">
            <span>View Regular Orders</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Dark Slate Hero Header */}
        <header className="ss-emi-hero">
          <div>
            <span className="ss-emi-eyebrow">
              <Sparkles size={13} /> FINANCING & APPLICATION TRACKER
            </span>
            <h1>My EMI Applications</h1>
            <p>
              Track KYC verification progress, review administrator feedback,
              and upload updated documents when requested.
            </p>
          </div>

          <div className="ss-emi-hero-actions">
            <button
              type="button"
              className="ss-emi-ghost-btn"
              onClick={() => load(page)}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? "ss-emi-spin" : ""} />
              <span>Refresh</span>
            </button>

            <a href={emiUrl} className="ss-emi-primary-btn">
              <Calculator size={16} />
              <span>EMI Calculator</span>
              <ArrowUpRight size={15} />
            </a>
          </div>
        </header>

        {error && (
          <p className="ss-emi-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </p>
        )}

        {loading ? (
          <section className="ss-emi-state-card">
            <div className="ss-emi-state-ico">
              <CreditCard size={26} />
            </div>
            <h2>Loading your EMI applications...</h2>
            <p>Fetching your latest installment and verification records.</p>
          </section>
        ) : applications.length === 0 ? (
          <section className="ss-emi-state-card">
            <div className="ss-emi-state-ico">
              <FileCheck2 size={28} />
            </div>
            <span className="ss-emi-kicker-blue">NO APPLICATIONS YET</span>
            <h2>You haven't submitted an EMI application</h2>
            <p>
              Add electronics to your bag and select{" "}
              <strong>Pay with EMI</strong> at checkout to apply for flexible
              monthly installments.
            </p>
            <div className="ss-emi-empty-actions">
              <Link to="/cart" className="ss-emi-dark-btn">
                <span>Go to Shopping Bag</span>
                <ArrowRight size={16} />
              </Link>
              <a href={emiUrl} className="ss-emi-light-btn">
                <span>Open EMI Calculator</span>
                <ArrowUpRight size={15} />
              </a>
            </div>
          </section>
        ) : (
          <>
            {/* Filter & Search Toolbar */}
            <div className="ss-emi-toolbar">
              <div className="ss-emi-tabs">
                {availableStatuses.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`ss-emi-tab ${
                      statusFilter === st ? "active" : ""
                    }`}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="ss-emi-search">
                <Search size={15} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Application ID or product..."
                  aria-label="Search EMI applications"
                />
              </div>
            </div>

            {/* Applications Table Card */}
            <section className="ss-emi-table-card">
              <div className="ss-emi-table-scroll">
                <table className="ss-emi-table">
                  <thead>
                    <tr>
                      <th>APPLICATION ID</th>
                      <th>PRODUCT(S)</th>
                      <th>MONTHLY EMI</th>
                      <th>STATUS</th>
                      <th>SUBMITTED ON</th>
                      <th className="ss-th-right">TRACK</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApplications.map((app) => {
                      const firstProduct =
                        app.product?.[0]?.name || "EMI Order";
                      const extraCount =
                        app.product && app.product.length > 1
                          ? ` +${app.product.length - 1} more`
                          : "";
                      return (
                        <tr key={app._id}>
                          <td>
                            <strong className="ss-app-id">
                              {app.applicationId}
                            </strong>
                            <span className="ss-order-sub">
                              {app.emiOrderId}
                            </span>
                          </td>

                          <td>
                            <div className="ss-emi-prod-cell">
                              <strong>{firstProduct}</strong>
                              {extraCount && (
                                <span className="ss-extra-pill">
                                  {extraCount}
                                </span>
                              )}
                            </div>
                          </td>

                          <td>
                            <strong className="ss-emi-amt">
                              {money(app.monthlyEmi)}/mo
                            </strong>
                            <span className="ss-order-sub">
                              {app.tenure} months tenure
                            </span>
                          </td>

                          <td>
                            <span className={statusBadgeClass(app.status)}>
                              {app.status}
                            </span>
                          </td>

                          <td className="ss-emi-date">
                            {new Date(app.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </td>

                          <td className="ss-th-right">
                            <Link
                              to={`/my-emi-applications/${app._id}`}
                              className="ss-track-btn"
                            >
                              <span>View Status</span>
                              <ArrowRight size={14} />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredApplications.length === 0 && (
                      <tr>
                        <td colSpan="6" className="ss-emi-empty-row">
                          No EMI applications match your current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="ss-emi-table-footer">
                <span>
                  Showing <strong>{filteredApplications.length}</strong> of{" "}
                  <strong>{pagination.total || applications.length}</strong>{" "}
                  applications
                </span>
                <span>SHOPSPHERE FINANCING</span>
              </div>
            </section>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="ss-emi-pagination">
                <button
                  type="button"
                  className="ss-emi-light-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={15} />
                  <span>Previous</span>
                </button>

                <span className="ss-page-info">
                  Page <strong>{pagination.page}</strong> of{" "}
                  <strong>{pagination.pages}</strong> ({pagination.total} total)
                </span>

                <button
                  type="button"
                  className="ss-emi-light-btn"
                  disabled={page >= pagination.pages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.pages, p + 1))
                  }
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
