import { Router } from "express";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { emiAdminOnly, protect } from "../middleware/auth.js";
import { emiAdminStatusLimiter } from "../middleware/rateLimit.js";
import EmiApplication, {
  EMI_APPLICATION_STATUSES,
} from "../models/EmiApplication.js";
import {
  ALLOWED_DOCUMENT_FIELDS,
  CONTENT_TYPES,
  notifyCustomer,
  resolveAppDocumentPath,
  sanitizeApplication,
} from "../utils/emiApplicationHelpers.js";

const router = Router();

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid application ID.");

const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  status: z
    .union([z.literal(""), z.enum(EMI_APPLICATION_STATUSES)])
    .optional()
    .default(""),
  sort: z.enum(["newest", "oldest"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const statusUpdateSchema = z
  .object({
    status: z.enum([
      "Under Review",
      "Approved",
      "Rejected",
      "More Info Needed",
    ]),
    message: z
      .string()
      .trim()
      .max(1000, "Feedback message must be 1000 characters or fewer.")
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (
      (data.status === "Rejected" || data.status === "More Info Needed") &&
      data.message.length < 3
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["message"],
        message:
          "Please provide feedback remarks (at least 3 characters) for this decision.",
      });
    }
  });

const documentFieldSchema = z.enum(ALLOWED_DOCUMENT_FIELDS);

const ALLOWED_TRANSITIONS = {
  "Under Review": ["Submitted"],
  Approved: ["Submitted", "Under Review"],
  Rejected: ["Submitted", "Under Review"],
  "More Info Needed": ["Submitted", "Under Review"],
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.use(protect, emiAdminOnly);

// GET /api/admin/emi-applications/stats
router.get("/stats", async (_req, res, next) => {
  try {
    const [total, pending, approved, rejected] = await Promise.all([
      EmiApplication.countDocuments(),
      EmiApplication.countDocuments({
        status: { $in: ["Submitted", "Under Review", "More Info Needed"] },
      }),
      EmiApplication.countDocuments({ status: "Approved" }),
      EmiApplication.countDocuments({ status: "Rejected" }),
    ]);

    return res.json({ total, pending, approved, rejected });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/emi-applications
router.get("/", async (req, res, next) => {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const { q, status, sort, page, limit } = parsed.data;
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { applicationId: regex },
        { emiOrderId: regex },
        { "customer.fullName": regex },
        { "customer.email": regex },
        { "customer.accountEmail": regex },
        { "customer.phone": regex },
      ];
    }

    const skip = (page - 1) * limit;
    const sortDir = sort === "oldest" ? 1 : -1;

    const [applications, total] = await Promise.all([
      EmiApplication.find(filter)
        .sort({ createdAt: sortDir })
        .skip(skip)
        .limit(limit),
      EmiApplication.countDocuments(filter),
    ]);

    return res.json({
      applications: applications.map((app) =>
        sanitizeApplication(app, { maskSensitive: true })
      ),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/emi-applications/:id
router.get("/:id", async (req, res, next) => {
  try {
    const idCheck = objectIdSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ message: idCheck.error.issues[0].message });
    }

    const application = await EmiApplication.findById(idCheck.data);
    if (!application) {
      return res.status(404).json({ message: "EMI application not found." });
    }

    return res.json({
      application: sanitizeApplication(application, { maskSensitive: false }),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/emi-applications/:id/status
router.patch("/:id/status", emiAdminStatusLimiter, async (req, res, next) => {
  try {
    const idCheck = objectIdSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ message: idCheck.error.issues[0].message });
    }

    const bodyCheck = statusUpdateSchema.safeParse(req.body);
    if (!bodyCheck.success) {
      return res.status(400).json({ message: bodyCheck.error.issues[0].message });
    }

    const { status, message } = bodyCheck.data;
    const allowedFrom = ALLOWED_TRANSITIONS[status];

    const historyEntry = {
      status,
      message: message || `Marked as ${status}.`,
      adminId: req.user._id,
      actorRole: "admin",
      timestamp: new Date(),
    };

    const updated = await EmiApplication.findOneAndUpdate(
      {
        _id: idCheck.data,
        status: { $in: allowedFrom },
      },
      {
        $set: {
          status,
          adminFeedback: message,
        },
        $push: {
          statusHistory: historyEntry,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      const existing = await EmiApplication.findById(idCheck.data).select(
        "status"
      );
      if (!existing) {
        return res.status(404).json({ message: "EMI application not found." });
      }
      return res.status(409).json({
        message: `Cannot transition application from "${existing.status}" to "${status}".`,
      });
    }

    notifyCustomer(updated, historyEntry);

    return res.json({
      message: `Application updated to ${status}.`,
      application: sanitizeApplication(updated, { maskSensitive: false }),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/emi-applications/:id/documents/:field
router.get("/:id/documents/:field", async (req, res, next) => {
  try {
    const idCheck = objectIdSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ message: idCheck.error.issues[0].message });
    }

    const fieldCheck = documentFieldSchema.safeParse(req.params.field);
    if (!fieldCheck.success) {
      return res.status(400).json({ message: "Invalid document field requested." });
    }

    const application = await EmiApplication.findById(idCheck.data).select(
      "applicationId documents"
    );
    if (!application) {
      return res.status(404).json({ message: "EMI application not found." });
    }

    const storedPath = application.documents?.[fieldCheck.data];
    if (!storedPath) {
      return res.status(404).json({ message: "Document not uploaded." });
    }

    const filePath = resolveAppDocumentPath(application.applicationId, storedPath);
    if (!filePath) {
      return res.status(404).json({ message: "Document file not found." });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${path.basename(filePath)}"`
    );
    res.setHeader("X-Content-Type-Options", "nosniff");

    const stream = fs.createReadStream(filePath);
    stream.on("error", next);
    stream.pipe(res);
  } catch (err) {
    return next(err);
  }
});

export default router;
