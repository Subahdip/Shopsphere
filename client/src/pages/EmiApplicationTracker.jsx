import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileUp,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  fetchMyEmiApplicationById,
  resubmitEmiApplication,
} from "../services/emiApplicationsApi";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const OTHER_DOC_TYPES = [
  "Driving Licence",
  "Passport",
  "Voter ID",
  "Utility Bill",
  "Bank Statement",
  "Other",
];

function statusBadgeClass(status = "") {
  return `status-pill emi-status-badge emi-status-${String(status)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
}

export default function EmiApplicationTracker() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState("");

  // Resubmit state
  const [customerNote, setCustomerNote] = useState("");
  const [otherDocType, setOtherDocType] = useState("");
  const [files, setFiles] = useState({});
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitError, setResubmitError] = useState("");
  const [resubmitSuccess, setResubmitSuccess] = useState("");

  const loadApplication = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const data = await fetchMyEmiApplicationById(id);
        setApplication(data);
        setLastUpdatedLabel("Updated just now");
      } catch (err) {
        if (!silent) {
          setError(
            err.response?.data?.message ||
              "Could not load this EMI application."
          );
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  // Poll every 15s while visible and not in a terminal status
  useEffect(() => {
    if (!application) return;
    if (
      application.status === "Approved" ||
      application.status === "Rejected"
    ) {
      return;
    }

    const interval = setInterval(() => {
      if (!document.hidden) {
        loadApplication({ silent: true });
      }
    }, 15000);

    const handleVisibility = () => {
      if (!document.hidden) {
        loadApplication({ silent: true });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [application?.status, loadApplication]);

  function handleFileChange(field, fileList) {
    const file = fileList?.[0] || null;
    setFiles((prev) => ({ ...prev, [field]: file }));
  }

  async function handleResubmit(e) {
    e.preventDefault();
    setResubmitError("");
    setResubmitSuccess("");

    const trimmedNote = customerNote.trim();
    const hasFile = Object.values(files).some(Boolean);
    if (!trimmedNote && !hasFile) {
      setResubmitError(
        "Please enter a response note or attach at least one replacement document."
      );
      return;
    }

    const formData = new FormData();
    formData.append("customerNote", trimmedNote);
    if (otherDocType) {
      formData.append("otherDocType", otherDocType);
    }
    Object.entries(files).forEach(([field, file]) => {
      if (file) {
        formData.append(field, file);
      }
    });

    setResubmitting(true);
    try {
      const result = await resubmitEmiApplication(id, formData);
      setApplication(result.application);
      setCustomerNote("");
      setOtherDocType("");
      setFiles({});
      setResubmitSuccess(
        result.message || "Your updated details have been resubmitted."
      );
      setLastUpdatedLabel("Updated just now");
    } catch (err) {
      setResubmitError(
        err.response?.data?.message || "Failed to resubmit application."
      );
    } finally {
      setResubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="container page-section emi-tracker-page">
        <div className="summary-card">
          <p className="muted">Loading application status...</p>
        </div>
      </main>
    );
  }

  if (error || !application) {
    return (
      <main className="container page-section emi-tracker-page">
        <Link to="/my-emi-applications" className="back-link">
          <ArrowLeft size={15} /> Back to My EMI Applications
        </Link>
        <div className="notice error" role="alert">
          {error || "Application not found."}
        </div>
      </main>
    );
  }

  const status = application.status;
  const isSubmitted = status === "Submitted";
  const isUnderReview = status === "Under Review";
  const isMoreInfo = status === "More Info Needed";
  const isApproved = status === "Approved";
  const isRejected = status === "Rejected";

  const step1Done = true;
  const step2Active = isUnderReview || isMoreInfo;
  const step2Done = isApproved || isRejected;
  const step3Active = isApproved || isRejected;

  return (
    <main className="container page-section emi-tracker-page">
      <Link to="/my-emi-applications" className="back-link">
        <ArrowLeft size={15} /> Back to My EMI Applications
      </Link>

      <div className="emi-page-header">
        <div>
          <p className="eyebrow">APPLICATION REFERENCE</p>
          <h1 className="page-heading">
            {application.applicationId}
            <span>.</span>
          </h1>
          <p className="muted">
            Order: {application.emiOrderId} · Submitted on{" "}
            {new Date(application.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="emi-tracker-header-right">
          <span className={statusBadgeClass(status)}>{status}</span>
          {lastUpdatedLabel && (
            <span className="emi-poll-indicator">
              <Clock size={12} /> {lastUpdatedLabel}
            </span>
          )}
          <button
            type="button"
            className="button button-light"
            onClick={() => loadApplication({ silent: true })}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Horizontal Stepper */}
      <section className="summary-card emi-stepper-card">
        <div className="emi-stepper">
          <div
            className={`emi-step ${isSubmitted ? "is-current" : ""} ${step1Done ? "is-done" : ""}`}
          >
            <div className="emi-step-node">
              <CheckCircle2 size={18} />
            </div>
            <div className="emi-step-copy">
              <strong>Submitted</strong>
              <span>Application received</span>
            </div>
          </div>

          <div
            className={`emi-step-connector ${step2Active || step2Done ? "is-active" : ""}`}
          />

          <div
            className={`emi-step ${step2Active ? "is-current" : ""} ${step2Done ? "is-done" : ""}`}
          >
            <div className="emi-step-node">
              <Clock size={18} />
            </div>
            <div className="emi-step-copy">
              <strong>Under Review</strong>
              <span>KYC & eligibility check</span>

              {isMoreInfo && (
                <div className="emi-more-info-branch">
                  <AlertTriangle size={14} />
                  <span>Action required: More Info Needed</span>
                </div>
              )}
            </div>
          </div>

          <div
            className={`emi-step-connector ${step3Active ? "is-active" : ""}`}
          />

          <div
            className={`emi-step ${isApproved ? "is-done is-approved" : ""} ${isRejected ? "is-rejected" : ""}`}
          >
            <div className="emi-step-node">
              {isRejected ? (
                <XCircle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
            </div>
            <div className="emi-step-copy">
              <strong>{isRejected ? "Rejected" : "Approved"}</strong>
              <span>
                {isApproved
                  ? "EMI plan approved"
                  : isRejected
                    ? "Application declined"
                    : "Final decision"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {resubmitSuccess && (
        <p className="notice success" role="status">
          {resubmitSuccess}
        </p>
      )}

      {/* More Info Needed Banner & Resubmit Form */}
      {isMoreInfo && (
        <section className="summary-card emi-resubmit-card">
          <div className="emi-feedback-callout">
            <AlertTriangle size={19} />
            <div>
              <strong>Reviewer requested more information</strong>
              <p>
                {application.adminFeedback ||
                  "Please review the feedback and resubmit updated details or documents."}
              </p>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleResubmit}>
            <label>
              Response note for reviewer
              <textarea
                rows={3}
                maxLength={1000}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Explain your updates or clarify the requested details..."
                disabled={resubmitting}
              />
            </label>

            <div className="emi-resubmit-files">
              <label>
                Replace PAN Document (optional · JPG, PNG, WEBP, PDF · max 5 MB)
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => handleFileChange("panFile", e.target.files)}
                  disabled={resubmitting}
                />
              </label>

              <label>
                Replace Aadhaar Document (optional · JPG, PNG, WEBP, PDF · max 5 MB)
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) =>
                    handleFileChange("aadharFile", e.target.files)
                  }
                  disabled={resubmitting}
                />
              </label>

              <label>
                Replace Verification Photo (optional · JPG, PNG, WEBP · max 5 MB)
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) =>
                    handleFileChange("verificationPhoto", e.target.files)
                  }
                  disabled={resubmitting}
                />
              </label>

              <label>
                Supporting Document Type (optional)
                <select
                  value={otherDocType}
                  onChange={(e) => setOtherDocType(e.target.value)}
                  disabled={resubmitting}
                >
                  <option value="">Keep existing / none</option>
                  {OTHER_DOC_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Upload / Replace Supporting Document (optional)
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) =>
                    handleFileChange("otherDocFile", e.target.files)
                  }
                  disabled={resubmitting}
                />
              </label>
            </div>

            {resubmitError && (
              <p className="notice error" role="alert">
                {resubmitError}
              </p>
            )}

            <div>
              <button
                type="submit"
                className="button button-dark"
                disabled={resubmitting}
              >
                <FileUp size={15} />
                {resubmitting
                  ? "Submitting updates..."
                  : "Resubmit Application"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="emi-tracker-grid">
        {/* EMI Plan Summary */}
        <section className="summary-card">
          <h2>EMI Plan Summary</h2>
          <div className="summary-line">
            <span>Product Price</span>
            <strong>{money(application.price)}</strong>
          </div>
          <div className="summary-line">
            <span>Down Payment</span>
            <strong>{money(application.downPayment)}</strong>
          </div>
          <div className="summary-line">
            <span>Monthly EMI</span>
            <strong>{money(application.monthlyEmi)}</strong>
          </div>
          <div className="summary-line">
            <span>Tenure</span>
            <strong>{application.tenure} months</strong>
          </div>
          <div className="summary-line">
            <span>Interest Rate (p.a.)</span>
            <strong>{application.interest?.annualRate ?? 0}%</strong>
          </div>
          <div className="summary-line">
            <span>Total Interest</span>
            <strong>{money(application.interest?.totalInterest)}</strong>
          </div>
          <div className="summary-line total-line">
            <span>Total Payable</span>
            <strong>{money(application.totalPayable)}</strong>
          </div>

          <h3 className="emi-subhead">Items in Application</h3>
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
        </section>

        {/* Feedback & Status History */}
        <section className="summary-card">
          <h2>Review Feedback & History</h2>

          {application.adminFeedback && !isMoreInfo && (
            <div className="emi-feedback-box">
              <span className="eyebrow">LATEST REVIEWER REMARKS</span>
              <p>{application.adminFeedback}</p>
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
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="emi-history-message">
                    {entry.message || `Status updated to ${entry.status}.`}
                  </p>
                  <span className="muted">
                    By{" "}
                    {entry.actorRole === "admin"
                      ? "Reviewer"
                      : entry.actorRole === "customer"
                        ? "You"
                        : "System"}
                  </span>
                </div>
              ))}
          </div>
        </section>
      </div>
    </main>
  );
}
