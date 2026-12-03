import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileCheck2, RefreshCw } from "lucide-react";
import { fetchMyEmiApplications } from "../services/emiApplicationsApi";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function statusBadgeClass(status = "") {
  return `status-pill emi-status-badge emi-status-${String(status)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

export default function MyEmiApplications() {
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(targetPage = page) {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyEmiApplications({ page: targetPage, limit: 10 });
      setApplications(data.applications || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load your EMI applications."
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

  return (
    <main className="container page-section emi-tracker-page">
      <div className="emi-page-header">
        <div>
          <p className="eyebrow">FINANCING / APPLICATION TRACKER</p>
          <h1 className="page-heading">
            My EMI Applications<span>.</span>
          </h1>
          <p className="muted">
            Track verification progress, review feedback, and upload updated
            documents when requested.
          </p>
        </div>

        <button
          type="button"
          className="button button-light"
          onClick={() => load(page)}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <section className="summary-card emi-loading-card">
          <p className="muted">Loading your EMI applications...</p>
        </section>
      ) : applications.length === 0 ? (
        <section className="summary-card empty-state">
          <FileCheck2 size={30} strokeWidth={1.4} />
          <h2>No EMI applications yet</h2>
          <p>
            Select items in your shopping bag and choose Buy with EMI to submit
            an application.
          </p>
          <div className="emi-empty-actions">
            <Link to="/cart" className="button button-dark">
              Go to bag <ArrowRight size={15} />
            </Link>
            <a href={emiUrl} className="button button-light">
              Open EMI Calculator
            </a>
          </div>
        </section>
      ) : (
        <>
          <div className="admin-table-wrap emi-table-card">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>APPLICATION ID</th>
                  <th>PRODUCT(S)</th>
                  <th>MONTHLY EMI</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                  <th>TRACK</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const firstProduct = app.product?.[0]?.name || "EMI Order";
                  const extraCount =
                    app.product && app.product.length > 1
                      ? ` +${app.product.length - 1} more`
                      : "";
                  return (
                    <tr key={app._id}>
                      <td>
                        <strong>{app.applicationId}</strong>
                        <div className="muted">{app.emiOrderId}</div>
                      </td>
                      <td>
                        <span>
                          {firstProduct}
                          {extraCount}
                        </span>
                      </td>
                      <td>
                        <strong>{money(app.monthlyEmi)}/mo</strong>
                        <div className="muted">{app.tenure} months</div>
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
                          to={`/my-emi-applications/${app._id}`}
                          className="text-link"
                        >
                          View status <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div className="emi-pagination">
              <button
                type="button"
                className="button button-light"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="muted">
                Page {pagination.page} of {pagination.pages} ({pagination.total}{" "}
                total)
              </span>
              <button
                type="button"
                className="button button-light"
                disabled={page >= pagination.pages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.pages, p + 1))
                }
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
