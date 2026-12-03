import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { fetchAdminEmiStats } from "../../services/emiApplicationsApi";

export default function EmiDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStats() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminEmiStats();
      setStats(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not load EMI application stats."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <main className="container page-section admin-page admin-premium">
      <header className="admin-hero">
        <div>
          <div className="admin-breadcrumb">
            <span>SHOPSPHERE</span>
            <span className="admin-breadcrumb-divider">/</span>
            <span>EMI REVIEW</span>
          </div>

          <h1 className="page-heading">
            EMI Applications<span>.</span>
          </h1>

          <p className="admin-hero-description">
            Review customer KYC submissions, request missing documents, and
            approve or reject EMI financing plans.
          </p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={loadStats}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh stats
        </button>
      </header>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <span className="admin-alert-dot" />
          {error}
        </div>
      )}

      <section className="admin-stats-grid">
        <Link to="/emi-admin/applications" className="admin-stat-card">
          <div className="admin-stat-top">
            <span>TOTAL APPLICATIONS</span>
            <div className="admin-stat-icon">
              <FileText size={19} />
            </div>
          </div>
          <strong className="admin-stat-value">
            {loading ? "—" : stats.total}
          </strong>
          <div className="admin-stat-foot">
            <span>View all applications</span>
            <ArrowUpRight size={15} />
          </div>
        </Link>

        <Link
          to="/emi-admin/applications?status=Submitted"
          className="admin-stat-card admin-stat-highlight"
        >
          <div className="admin-stat-top">
            <span>PENDING REVIEW</span>
            <div className="admin-stat-icon">
              <Clock size={19} />
            </div>
          </div>
          <strong className="admin-stat-value">
            {loading ? "—" : stats.pending}
          </strong>
          <div className="admin-stat-foot">
            <span>Submitted, Under Review & More Info</span>
            <ArrowUpRight size={15} />
          </div>
        </Link>

        <Link
          to="/emi-admin/applications?status=Approved"
          className="admin-stat-card"
        >
          <div className="admin-stat-top">
            <span>APPROVED</span>
            <div className="admin-stat-icon">
              <CheckCircle2 size={19} />
            </div>
          </div>
          <strong className="admin-stat-value">
            {loading ? "—" : stats.approved}
          </strong>
          <div className="admin-stat-foot">
            <span>Approved financing plans</span>
            <ArrowUpRight size={15} />
          </div>
        </Link>

        <Link
          to="/emi-admin/applications?status=Rejected"
          className="admin-stat-card"
        >
          <div className="admin-stat-top">
            <span>REJECTED</span>
            <div className="admin-stat-icon">
              <XCircle size={19} />
            </div>
          </div>
          <strong className="admin-stat-value">
            {loading ? "—" : stats.rejected}
          </strong>
          <div className="admin-stat-foot">
            <span>Declined applications</span>
            <ArrowUpRight size={15} />
          </div>
        </Link>
      </section>

      <section className="summary-card emi-admin-cta-card">
        <div>
          <h2>Application Queue</h2>
          <p className="muted">
            Search by application ID, customer name, email, or phone, filter by
            review status, and inspect uploaded KYC documents.
          </p>
        </div>
        <Link to="/emi-admin/applications" className="button button-dark">
          Open Applications Queue <ArrowUpRight size={15} />
        </Link>
      </section>
    </main>
  );
}
