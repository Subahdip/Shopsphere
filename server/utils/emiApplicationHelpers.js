import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(__dirname, "..", "uploads");
export const EMI_UPLOADS_DIR = path.resolve(UPLOADS_ROOT, "emi");
export const PRIVATE_UPLOADS_ROOT = path.resolve(__dirname, "..", "private-uploads");
export const EMI_APP_UPLOADS_DIR = path.resolve(
  PRIVATE_UPLOADS_ROOT,
  "emi-applications"
);

fs.mkdirSync(EMI_APP_UPLOADS_DIR, { recursive: true });

export const ALLOWED_DOCUMENT_FIELDS = [
  "panFile",
  "aadharFile",
  "verificationPhoto",
  "otherDocFile",
];

export const OTHER_DOC_TYPES = [
  "Driving Licence",
  "Passport",
  "Voter ID",
  "Utility Bill",
  "Bank Statement",
  "Other",
];

export const ALLOWED_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export function maskPan(pan = "") {
  const value = String(pan || "").trim();
  if (!value) return "";
  if (value.length <= 4) return "••••";
  return `${value.slice(0, 3)}${"•".repeat(value.length - 5)}${value.slice(-2)}`;
}

export function maskAadhar(aadhar = "") {
  const clean = String(aadhar || "").replace(/\s+/g, "").trim();
  if (!clean) return "";
  if (clean.length <= 4) return "••••";
  return `•••• •••• ${clean.slice(-4)}`;
}

export function maskBankAccount(account = "") {
  const clean = String(account || "").trim();
  if (!clean) return "";
  if (clean.length <= 4) return "••••";
  return `${"•".repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

/**
 * Returns a plain-object application with sensitive KYC fields masked when requested.
 */
export function sanitizeApplication(doc, { maskSensitive = true } = {}) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };

  if (maskSensitive && obj.customer) {
    obj.customer = {
      ...obj.customer,
      pan: maskPan(obj.customer.pan),
      aadhar: maskAadhar(obj.customer.aadhar),
      bankAccountNo: maskBankAccount(obj.customer.bankAccountNo),
    };
  }

  return obj;
}

/**
 * Future email notification hook (currently logs non-PII status transition).
 */
export function notifyCustomer(application, entry) {
  if (!application || !entry) return;
  console.info(
    `[notifyCustomer] Application ${application.applicationId} -> ${entry.status}`
  );
}

/**
 * Resolves a stored web path inside a specific base directory safely.
 */
function resolveInsideBase(baseDir, webPath) {
  const normalized = String(webPath || "")
    .trim()
    .replace(/^\/+/, "");
  if (!normalized) return null;

  const abs = path.resolve(UPLOADS_ROOT, "..", normalized);
  if (!abs.startsWith(baseDir + path.sep)) {
    return null;
  }
  return abs;
}

/**
 * Copies a document from /uploads/emi/... into server/private-uploads/emi-applications/<applicationId>/.
 * Returns the relative storage path private-uploads/emi-applications/<applicationId>/<random><ext>, or "" if unavailable.
 */
export function copyOrderDocumentToApp(sourceWebPath, applicationId, field) {
  if (!sourceWebPath || !applicationId || !ALLOWED_DOCUMENT_FIELDS.includes(field)) {
    return "";
  }

  const srcAbs = resolveInsideBase(EMI_UPLOADS_DIR, sourceWebPath);
  if (!srcAbs || !fs.existsSync(srcAbs)) {
    return "";
  }

  const ext = path.extname(srcAbs).toLowerCase() || ".bin";
  const destDir = path.resolve(EMI_APP_UPLOADS_DIR, applicationId);
  if (!destDir.startsWith(EMI_APP_UPLOADS_DIR + path.sep)) {
    return "";
  }

  fs.mkdirSync(destDir, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString("hex")}${ext}`;
  const destAbs = path.resolve(destDir, filename);
  fs.copyFileSync(srcAbs, destAbs);

  return `private-uploads/emi-applications/${applicationId}/${filename}`;
}

/**
 * Resolves a document path strictly within private-uploads/emi-applications/<applicationId>/.
 */
export function resolveAppDocumentPath(applicationId, storedPath) {
  if (!applicationId || !/^EMI-\d{4}-\d{4,}$/.test(applicationId)) {
    return null;
  }

  const appDir = path.resolve(EMI_APP_UPLOADS_DIR, applicationId);
  if (!appDir.startsWith(EMI_APP_UPLOADS_DIR + path.sep)) {
    return null;
  }

  const normalized = String(storedPath || "")
    .trim()
    .replace(/^\/+/, "");
  if (!normalized) return null;

  const abs = path.resolve(PRIVATE_UPLOADS_ROOT, "..", normalized);
  if (!abs.startsWith(appDir + path.sep)) {
    return null;
  }

  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
    return null;
  }

  return abs;
}
