import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  HelpCircle,
  XCircle,
} from "lucide-react";
import {
  fetchAdminDocumentBlobUrl,
  fetchAdminEmiApplicationById,
  updateAdminEmiApplicationStatus,
} from "../../services/emiApplicationsApi";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const DOC_LABELS = [
  { field: "panFile", label: "PAN Card" },
  { field: "aadharFile", label: "Aadhaar Card" },
  { field: "verificationPhoto", label: "Verification Photo" },
  { field: "otherDocFile", label: "Other Supporting Document" },
];

function statusBadgeClass(status = "") {
  return `status-pill emi-status-badge emi-status-${String(status)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

export default function EmiApplicationDetail() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const [docPreview, setDocPreview] = useState(null);
  const [docLoadingField, setDocLoadingField] = useState("");
  const [docError, setDocError] = useState("");
  const previewUrlRef = useRef("");

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }

  useEffect(() => {
    return () => {
      clearPreviewUrl();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await fetchAdminEmiApplicationById(id);
        if (!active) return;
        setApplication(data);
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Could not load EMI application."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
  }, [id]);

  async function handleViewDocument(field, label) {
    setDocError("");
    setDocLoadingField(field);
    try {
      const { url, mimeType } = await fetchAdminDocumentBlobUrl(id, field);
      clearPreviewUrl();
      previewUrlRef.current = url;
      setDocPreview({ field, label, url, mimeType });
    } catch (err) {
      setDocError(
        err.response?.data?.message || "Unable to load document securely."
      );
    } finally {
      setDocLoadingField("");
    }
  }

  async function handleStatusAction(targetStatus) {
    setActionError("");
    setActionMessage("");

    const trimmed = remarks.trim();
    if (
      (targetStatus === "Rejected" || targetStatus === "More Info Needed") &&
      trimmed.length < 3
    ) {
      setActionError(
        "Please enter remarks (at least 3 characters) before rejecting or requesting more info."
      );
      return;
    }

    if (targetStatus === "Approved" && !verifiedChecked) {
      setActionError("Please confirm details are verified before approving.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await updateAdminEmiApplicationStatus(id, {
        status: targetStatus,
        message: trimmed,
      });
      setApplication(result.application);
      setActionMessage(result.message || `Status updated to ${targetStatus}.`);
      setRemarks("");
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to update application status."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="container page-section admin-page admin-premium">
        <div className="summary-card">
          <p className="muted">Loading application details...</p>
        </div>
      </main>
    );
  }

  if (error || !application) {
    return (
      <main className="container page-section admin-page admin-premium">
        <Link to="/emi-admin/applications" className="back-link">
          <ArrowLeft size={15} /> Back to Applications Queue
        </Link>
        <div className="admin-alert admin-alert-error" role="alert">
          <span className="admin-alert-dot" />
          {error || "Application not found."}
        </div>
      </main>
    );
  }

  const currentStatus = application.status;
  const canMarkUnderReview = currentStatus === "Submitted";
  const canDecide =
    currentStatus === "Submitted" || currentStatus === "Under Review";
  const customer = application.customer || {};

  return (
    <main className="container page-section admin-page admin-premium">
      <Link to="/emi-admin/applications" className="back-link">
        <ArrowLeft size={15} /> Back to Applications Queue
      </Link>

      <header className="admin-hero">
        <div>
          <div className="admin-breadcrumb">
            <span>SHOPSPHERE</span>
            <span className="admin-breadcrumb-divider">/</span>
            <span>EMI REVIEW</span>
            <span className="admin-breadcrumb-divider">/</span>
            <span>{application.applicationId}</span>
          </div>
          <h1 className="page-heading">
            {application.applicationId}
            <span>.</span>
          </h1>
          <p className="admin-hero-description">
            Order {application.emiOrderId} · Submitted on{" "}
            {new Date(application.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <span className={statusBadgeClass(currentStatus)}>{currentStatus}</span>
      </header>

      {actionMessage && (
        <div className="admin-alert admin-alert-success" role="status">
          <span className="admin-alert-dot" />
          {actionMessage}
        </div>
      )}

      {actionError && (
        <div className="admin-alert admin-alert-error" role="alert">
          <span className="admin-alert-dot" />
          {actionError}
        </div>
      )}

      <div className="emi-admin-detail-grid">
        {/* Left column: Customer KYC, Plan & Items, Documents */}
        <div className="emi-admin-detail-main">
          <section className="summary-card">
            <h2>Customer & KYC Details</h2>
            <div className="emi-kv-grid">
              <div>
                <span className="muted">Full Name</span>
                <strong>{customer.fullName}</strong>
              </div>
              <div>
                <span className="muted">Phone</span>
                <strong>{customer.phone}</strong>
              </div>
              <div>
                <span className="muted">EMI Form Email</span>
                <strong>{customer.email}</strong>
              </div>
              <div>
                <span className="muted">Google Account Email</span>
                <strong>{customer.accountEmail || customer.email}</strong>
              </div>
              <div>
                <span className="muted">PAN Number</span>
                <strong>{customer.pan}</strong>
              </div>
              <div>
                <span className="muted">Aadhaar Number</span>
                <strong>{customer.aadhar}</strong>
              </div>
              <div>
                <span className="muted">Bank Account</span>
                <strong>{customer.bankAccountNo}</strong>
              </div>
              <div>
                <span className="muted">IFSC / Bank</span>
                <strong>
                  {customer.bankIfsc}
                  {customer.bankName ? ` · ${customer.bankName}` : ""}
                </strong>
              </div>
              <div>
                <span className="muted">Credit Score</span>
                <strong>{customer.creditScore}</strong>
              </div>
              <div>
                <span className="muted">Address</span>
                <strong>
                  {customer.address}, {customer.city}
                  {customer.state ? `, ${customer.state}` : ""} -{" "}
                  {customer.postalCode}
                </strong>
              </div>
            </div>
          </section>

          <section className="summary-card">
            <h2>Products & EMI Plan</h2>
            <div className="emi-items-list">
              {(application.product || []).map((item, idx) => (
                <div className="emi-item-row" key={`${item.productId}-${idx}`}>
                  <span>
                    {item.name} × {item.quantity}
                    {item.size ? ` (${item.size})` : ""}
                  </span>
                  <strong>{money(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div className="summary-line">
              <span>Product Price</span>
              <strong>{money(application.price)}</strong>
            </div>
            <div className="summary-line">
              <span>Down Payment</span>
              <strong>{money(application.downPayment)}</strong>
            </div>
            <div className="summary-line">
              <span>Monthly EMI ({application.tenure} months)</span>
              <strong>{money(application.monthlyEmi)}</strong>
            </div>
            <div className="summary-line">
              <span>Interest ({application.interest?.annualRate ?? 0}% p.a.)</span>
              <strong>{money(application.interest?.totalInterest)}</strong>
            </div>
            <div className="summary-line total-line">
              <span>Total Payable</span>
              <strong>{money(application.totalPayable)}</strong>
            </div>
          </section>

          <section className="summary-card">
            <h2>Submitted Documents</h2>
            {docError && (
              <p className="notice error" role="alert">
                {docError}
              </p>
            )}
            <div className="emi-docs-list">
              {DOC_LABELS.map(({ field, label }) => {
                const pathVal = application.documents?.[field];
                const extraLabel =
                  field === "otherDocFile" &&
                  application.documents?.otherDocType
                    ? ` (${application.documents.otherDocType})`
                    : "";
                return (
                  <div className="emi-doc-row" key={field}>
                    <div className="emi-doc-label">
                      <FileText size={16} />
                      <span>
                        {label}
                        {extraLabel}
                      </span>
                    </div>
                    {pathVal ? (
                      <button
                        type="button"
                        className="button button-light"
                        onClick={() => handleViewDocument(field, label)}
                        disabled={docLoadingField === field}
                      >
                        <Eye size={14} />
                        {docLoadingField === field
                          ? "Loading..."
                          : "View Document"}
                      </button>
                    ) : (
                      <span className="muted">Not uploaded</span>
                    )}
                  </div>
                );
              })}
            </div>

            {docPreview && (
              <div className="emi-doc-preview">
                <div className="emi-doc-preview-head">
                  <strong>{docPreview.label}</strong>
                  <a
                    href={docPreview.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    Open in new tab <ExternalLink size={13} />
                  </a>
                </div>
                {docPreview.mimeType === "application/pdf" ? (
                  <iframe
                    src={docPreview.url}
                    title={docPreview.label}
                    className="emi-doc-frame"
                  />
                ) : (
                  <img
                    src={docPreview.url}
                    alt={docPreview.label}
                    className="emi-doc-image"
                  />
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Reviewer Actions & History */}
        <div className="emi-admin-detail-side">
          <section className="summary-card">
            <h2>Review Decision</h2>
            {!canDecide ? (
              <p className="muted">
                {currentStatus === "More Info Needed"
                  ? "Waiting for customer to resubmit updated information."
                  : `This application is finalized as "${currentStatus}".`}
              </p>
            ) : (
              <div className="form-stack">
                <label className="emi-verify-checkbox">
                  <input
                    type="checkbox"
                    checked={verifiedChecked}
                    onChange={(e) => setVerifiedChecked(e.target.checked)}
                    disabled={submitting}
                  />
                  <span>
                    I have verified customer KYC details and documents
                  </span>
                </label>

                <label>
                  Reviewer remarks (required for Reject / Request More Info)
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter notes for the customer or internal review log..."
                    disabled={submitting}
                  />
                </label>

                <div className="emi-admin-action-stack">
                  {canMarkUnderReview && (
                    <button
                      type="button"
                      className="button button-light full-button"
                      disabled={submitting}
                      onClick={() => handleStatusAction("Under Review")}
                    >
                      <Clock size={15} /> Mark Under Review
                    </button>
                  )}

                  <button
                    type="button"
                    className="button button-dark full-button"
                    disabled={submitting || !verifiedChecked}
                    onClick={() => handleStatusAction("Approved")}
                  >
                    <CheckCircle2 size={15} /> Approve Application
                  </button>

                  <button
                    type="button"
                    className="button button-light full-button"
                    disabled={submitting}
                    onClick={() => handleStatusAction("More Info Needed")}
                  >
                    <HelpCircle size={15} /> Request More Info
                  </button>

                  <button
                    type="button"
                    className="button button-light emi-reject-btn full-button"
                    disabled={submitting}
                    onClick={() => handleStatusAction("Rejected")}
                  >
                    <XCircle size={15} /> Reject Application
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="summary-card">
            <h2>Status History</h2>
            {application.customerNote && (
              <div className="emi-feedback-box">
                <span className="eyebrow">LATEST CUSTOMER NOTE</span>
                <p>{application.customerNote}</p>
              </div>
            )}
            <div className="emi-history-list">
              {[...(application.statusHistory || [])]
                .reverse()
                .map((entry, idx) => (
                  <div className="emi-history-item" key={idx}>
                    <div className="emi-history-top">
                      <span className={statusBadgeClass(entry.status)}>
                        {entry.status}
                      </span>
                      <span className="muted">
                        {new Date(entry.timestamp).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="emi-history-message">
                      {entry.message || `Status updated to ${entry.status}.`}
                    </p>
                    <span className="muted">Actor: {entry.actorRole}</span>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
