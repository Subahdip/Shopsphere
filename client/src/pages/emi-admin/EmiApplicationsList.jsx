import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { fetchAdminEmiApplications } from "../../services/emiApplicationsApi";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const STATUS_OPTIONS = [
  "",
  "Submitted",
  "Under Review",
  "More Info Needed",
  "Approved",
  "Rejected",
];

function statusBadgeClass(status = "") {
  return `status-pill emi-status-badge emi-status-${String(status)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

export default function EmiApplicationsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const params = {};
    if (debouncedQ) params.q = debouncedQ;
    if (status) params.status = status;
    if (sort !== "newest") params.sort = sort;
    if (page > 1) params.page = String(page);
    setSearchParams(params, { replace: true });
  }, [debouncedQ, status, sort, page, setSearchParams]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchAdminEmiApplications({
          q: debouncedQ,
          status,
          sort,
          page,
          limit: 10,
        });
        if (!active) return;
        setApplications(data.applications || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Could not load EMI applications."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [debouncedQ, status, sort, page]);

  return (
    <main className="container page-section admin-page admin-premium">
      <Link to="/emi-admin" className="back-link">
        <ArrowLeft size={15} /> Back to EMI Overview
      </Link>

      <header className="admin-hero">
        <div>
          <div className="admin-breadcrumb">
            <span>SHOPSPHERE</span>
            <span className="admin-breadcrumb-divider">/</span>
            <span>EMI APPLICATIONS</span>
          </div>
          <h1 className="page-heading">
            Applications Queue<span>.</span>
          </h1>
          <p className="admin-hero-description">
            Filter, search, and open applications to review KYC documents and
            record decisions.
          </p>
        </div>
      </header>

      <section className="emi-admin-filters">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search ID, name, email, or phone..."
            aria-label="Search EMI applications"
          />
        </div>

        <div className="emi-admin-filter-controls">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt || "all"} value={opt}>
                {opt || "All statuses"}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort by date"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      </section>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <span className="admin-alert-dot" />
          {error}
        </div>
      )}

      <div className="admin-table-wrap admin-table-wrap-premium">
        <table className="admin-table admin-table-premium">
          <thead>
            <tr>
              <th>APPLICATION</th>
              <th>CUSTOMER</th>
              <th>PLAN</th>
              <th>STATUS</th>
              <th>SUBMITTED</th>
              <th>ACTION</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="admin-table-empty">
                  <span>Loading applications...</span>
                </td>
              </tr>
            ) : applications.length === 0 ? (
              <tr>
                <td colSpan="6" className="admin-table-empty">
                  <span>No matching EMI applications found.</span>
                </td>
              </tr>
            ) : (
              applications.map((app) => (
                <tr key={app._id}>
                  <td>
                    <strong>{app.applicationId}</strong>
                    <div className="muted">{app.emiOrderId}</div>
                  </td>
                  <td>
                    <strong>{app.customer?.fullName}</strong>
                    <div className="muted">{app.customer?.email}</div>
                    <div className="muted">{app.customer?.phone}</div>
                  </td>
                  <td>
                    <strong>{money(app.monthlyEmi)}/mo</strong>
                    <div className="muted">
                      {app.tenure}m · Total {money(app.totalPayable)}
                    </div>
                  </td>
                  <td>
                    <span className={statusBadgeClass(app.status)}>
                      {app.status}
                    </span>
                  </td>
                  <td>
                    {new Date(app.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td>
                    <Link
                      to={`/emi-admin/applications/${app._id}`}
                      className="text-link"
                    >
                      Review <ArrowRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination.pages > 1 && (
        <div className="emi-pagination">
          <button
            type="button"
            className="button button-light"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="muted">
            Page {pagination.page} of {pagination.pages} ({pagination.total}{" "}
            applications)
          </span>
          <button
            type="button"
            className="button button-light"
            disabled={page >= pagination.pages || loading}
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
