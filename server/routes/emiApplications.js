import { Router } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { z } from "zod";
import { protect } from "../middleware/auth.js";
import { emiCustomerLimiter } from "../middleware/rateLimit.js";
import EmiOrder from "../models/EmiOrder.js";
import EmiProfile from "../models/EmiProfile.js";
import EmiApplication from "../models/EmiApplication.js";
import { getNextApplicationId } from "../models/Counter.js";
import {
  ALLOWED_DOCUMENT_FIELDS,
  ALLOWED_MIME,
  EMI_APP_UPLOADS_DIR,
  OTHER_DOC_TYPES,
  copyOrderDocumentToApp,
  notifyCustomer,
  sanitizeApplication,
} from "../utils/emiApplicationHelpers.js";

const router = Router();

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid application ID.");

const submitSchema = z.object({
  emiOrderId: z.string().trim().min(1, "emiOrderId is required.").max(100),
});

const myQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const resubmitBodySchema = z.object({
  customerNote: z
    .string()
    .trim()
    .max(1000, "Customer note must be 1000 characters or fewer.")
    .optional()
    .default(""),
  otherDocType: z
    .string()
    .trim()
    .max(60)
    .optional()
    .default(""),
});

function requireCustomer(req, res, next) {
  if (!req.user || req.user.role !== "customer") {
    return res.status(403).json({
      message: "Customer account required.",
    });
  }
  return next();
}

function removeUploadedFiles(files = {}) {
  Object.values(files)
    .flat()
    .forEach((file) => {
      if (file?.path) {
        fs.unlink(file.path, () => {});
      }
    });
}

const resubmitUpload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const appId = req.targetApplication?.applicationId;
      if (!appId || !/^EMI-\d{4}-\d{4,}$/.test(appId)) {
        const err = new Error("Invalid application storage folder.");
        err.status = 400;
        return cb(err);
      }
      const dest = path.resolve(EMI_APP_UPLOADS_DIR, appId);
      if (!dest.startsWith(EMI_APP_UPLOADS_DIR + path.sep)) {
        const err = new Error("Invalid application storage path.");
        err.status = 400;
        return cb(err);
      }
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME[file.mimetype] || "";
      cb(null, `${crypto.randomBytes(16).toString("hex")}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      const err = new Error("Only JPG, PNG, WEBP or PDF files are allowed.");
      err.status = 400;
      return cb(err);
    }
    if (
      file.fieldname === "verificationPhoto" &&
      file.mimetype === "application/pdf"
    ) {
      const err = new Error(
        "Verification photo must be an image (JPG, PNG or WEBP)."
      );
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

const uploadResubmitFields = resubmitUpload.fields([
  { name: "panFile", maxCount: 1 },
  { name: "aadharFile", maxCount: 1 },
  { name: "verificationPhoto", maxCount: 1 },
  { name: "otherDocFile", maxCount: 1 },
]);

async function preloadResubmitApplication(req, res, next) {
  try {
    const idCheck = objectIdSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ message: idCheck.error.issues[0].message });
    }

    const application = await EmiApplication.findOne({
      _id: idCheck.data,
      userId: req.user._id,
    });

    if (!application) {
      return res.status(404).json({ message: "EMI application not found." });
    }

    if (application.status !== "More Info Needed") {
      return res.status(400).json({
        message:
          "Only applications with status 'More Info Needed' can be resubmitted.",
      });
    }

    req.targetApplication = application;
    return next();
  } catch (err) {
    return next(err);
  }
}

router.use(emiCustomerLimiter, protect, requireCustomer);

// POST /api/emi-applications
router.post("/", async (req, res, next) => {
  try {
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const { emiOrderId } = parsed.data;
    const order = await EmiOrder.findOne({ orderId: emiOrderId });
    if (!order) {
      return res.status(404).json({ message: "EMI order not found." });
    }

    const existing = await EmiApplication.findOne({ emiOrderId });
    if (existing) {
      if (existing.userId.equals(req.user._id)) {
        return res.status(409).json({
          message: "An application already exists for this order.",
          application: sanitizeApplication(existing, { maskSensitive: true }),
        });
      }
      return res.status(409).json({
        message: "An application already exists for this order.",
      });
    }

    const userEmail = (req.user.email || "").toLowerCase().trim();
    const orderEmail = (order.profile?.email || "").toLowerCase().trim();
    const emailMatches = Boolean(userEmail && orderEmail && userEmail === orderEmail);
    const createdAtMs = order.createdAt ? new Date(order.createdAt).getTime() : 0;
    const within30Minutes =
      Number.isFinite(createdAtMs) &&
      createdAtMs > 0 &&
      Date.now() - createdAtMs <= 30 * 60 * 1000;

    if (!emailMatches && !within30Minutes) {
      return res.status(403).json({
        message: "You are not authorized to submit an application for this order.",
      });
    }

    let profile = await EmiProfile.findOne({
      $or: [
        { firebaseUid: req.user.firebaseUid },
        { userId: req.user._id },
      ],
    });
    if (!profile && orderEmail) {
      profile = await EmiProfile.findOne({ email: orderEmail });
    }

    const applicationId = await getNextApplicationId();

    const documents = {
      panFile: copyOrderDocumentToApp(profile?.panFile, applicationId, "panFile"),
      aadharFile: copyOrderDocumentToApp(
        profile?.aadharFile,
        applicationId,
        "aadharFile"
      ),
      verificationPhoto: copyOrderDocumentToApp(
        profile?.verificationPhoto,
        applicationId,
        "verificationPhoto"
      ),
      otherDocType: profile?.otherDocType || "",
      otherDocFile: copyOrderDocumentToApp(
        profile?.otherDocFile,
        applicationId,
        "otherDocFile"
      ),
    };

    const initialHistory = {
      status: "Submitted",
      message: "Application submitted for review.",
      adminId: null,
      actorRole: "customer",
      timestamp: new Date(),
    };

    const payload = {
      applicationId,
      userId: req.user._id,
      emiOrderId: order.orderId,
      product: (order.items || []).map((item) => ({
        productId: String(item.productId),
        name: item.name,
        image: item.image || "",
        price: Number(item.price),
        quantity: Number(item.quantity),
        size: item.size || "",
      })),
      price: Number(order.plan?.productPrice ?? order.total ?? 0),
      downPayment: Number(order.plan?.downPayment ?? 0),
      tenure: Number(order.plan?.tenure ?? 0),
      interest: {
        annualRate: Number(order.plan?.annualRate ?? 0),
        totalInterest: Number(order.plan?.totalInterest ?? 0),
      },
      monthlyEmi: Number(order.plan?.monthlyEMI ?? 0),
      totalPayable: Number(order.plan?.totalPayable ?? 0),
      customer: {
        fullName: order.profile?.fullName || "",
        name: order.profile?.fullName || "",
        email: orderEmail,
        accountEmail: userEmail,
        phone: order.profile?.phone || "",
        address: order.profile?.address || "",
        city: order.profile?.city || "",
        state: order.profile?.state || "",
        postalCode: order.profile?.postalCode || "",
        pan: order.profile?.pan || "",
        aadhar: order.profile?.aadhar || "",
        bankAccountNo: order.profile?.bankAccountNo || "",
        bankIfsc: order.profile?.bankIfsc || "",
        bankName: order.profile?.bankName || "",
        creditScore: Number(order.profile?.creditScore ?? 0),
      },
      documents,
      status: "Submitted",
      adminFeedback: "",
      customerNote: "",
      statusHistory: [initialHistory],
    };

    let created;
    try {
      created = await EmiApplication.create(payload);
    } catch (createErr) {
      if (createErr?.code === 11000) {
        const unusedDir = path.resolve(EMI_APP_UPLOADS_DIR, applicationId);
        if (unusedDir.startsWith(EMI_APP_UPLOADS_DIR + path.sep)) {
          fs.rm(unusedDir, { recursive: true, force: true }, () => {});
        }
        const concurrent = await EmiApplication.findOne({ emiOrderId });
        if (concurrent) {
          if (concurrent.userId.equals(req.user._id)) {
            return res.status(409).json({
              message: "An application already exists for this order.",
              application: sanitizeApplication(concurrent, {
                maskSensitive: true,
              }),
            });
          }
          return res.status(409).json({
            message: "An application already exists for this order.",
          });
        }
      }
      throw createErr;
    }

    notifyCustomer(created, initialHistory);

    return res.status(201).json({
      message: "EMI application submitted successfully.",
      application: sanitizeApplication(created, { maskSensitive: true }),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/emi-applications/my
router.get("/my", async (req, res, next) => {
  try {
    const parsed = myQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0].message });
    }

    const { page, limit } = parsed.data;
    const skip = (page - 1) * limit;

    const [applications, total] = await Promise.all([
      EmiApplication.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      EmiApplication.countDocuments({ userId: req.user._id }),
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

// GET /api/emi-applications/:id
router.get("/:id", async (req, res, next) => {
  try {
    const idCheck = objectIdSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ message: idCheck.error.issues[0].message });
    }

    const application = await EmiApplication.findOne({
      _id: idCheck.data,
      userId: req.user._id,
    });

    if (!application) {
      return res.status(404).json({ message: "EMI application not found." });
    }

    return res.json({
      application: sanitizeApplication(application, { maskSensitive: true }),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/emi-applications/:id/resubmit
router.patch(
  "/:id/resubmit",
  preloadResubmitApplication,
  uploadResubmitFields,
  async (req, res, next) => {
    const files = req.files || {};
    try {
      const parsedBody = resubmitBodySchema.safeParse(req.body || {});
      if (!parsedBody.success) {
        removeUploadedFiles(files);
        return res
          .status(400)
          .json({ message: parsedBody.error.issues[0].message });
      }

      const { customerNote, otherDocType } = parsedBody.data;
      const uploadedFields = ALLOWED_DOCUMENT_FIELDS.filter(
        (field) => Boolean(files[field]?.[0])
      );

      if (!customerNote && uploadedFields.length === 0) {
        removeUploadedFiles(files);
        return res.status(400).json({
          message:
            "Please provide a response note or upload at least one replacement document.",
        });
      }

      if (otherDocType && !OTHER_DOC_TYPES.includes(otherDocType)) {
        removeUploadedFiles(files);
        return res.status(400).json({
          message: "Invalid document type selected.",
        });
      }

      const appId = req.targetApplication.applicationId;
      const updates = {
        status: "Submitted",
        customerNote,
      };

      for (const field of uploadedFields) {
        updates[`documents.${field}`] = `private-uploads/emi-applications/${appId}/${files[field][0].filename}`;
      }

      if (otherDocType) {
        const hasOtherFile =
          Boolean(files.otherDocFile?.[0]) ||
          Boolean(req.targetApplication.documents?.otherDocFile);
        if (!hasOtherFile) {
          removeUploadedFiles(files);
          return res.status(400).json({
            message: "Please upload the file for the selected document type.",
          });
        }
        updates["documents.otherDocType"] = otherDocType;
      }

      const historyMessage = customerNote
        ? customerNote
        : `Customer resubmitted with updated document(s): ${uploadedFields.join(", ")}.`;

      const historyEntry = {
        status: "Submitted",
        message: historyMessage,
        adminId: null,
        actorRole: "customer",
        timestamp: new Date(),
      };

      const updated = await EmiApplication.findOneAndUpdate(
        {
          _id: req.targetApplication._id,
          userId: req.user._id,
          status: "More Info Needed",
        },
        {
          $set: updates,
          $push: { statusHistory: historyEntry },
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        removeUploadedFiles(files);
        return res.status(409).json({
          message:
            "Application status changed while resubmitting. Please refresh and try again.",
        });
      }

      notifyCustomer(updated, historyEntry);

      return res.json({
        message: "Application resubmitted for review.",
        application: sanitizeApplication(updated, { maskSensitive: true }),
      });
    } catch (err) {
      removeUploadedFiles(files);
      return next(err);
    }
  }
);

export default router;
