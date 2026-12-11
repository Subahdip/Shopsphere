import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import orderRoutes from "./routes/orders.js";
import emiRoutes from "./routes/emi.js";
import emiApplicationRoutes from "./routes/emiApplications.js";
import adminEmiApplicationRoutes from "./routes/adminEmiApplications.js";
import paymentRoutes from "./routes/paymentRoutes.js";

const app = express();
app.set("trust proxy", 1);
const allowedOrigins = [
  process.env.CLIENT_URL || "https://shopshere-pi.vercel.app",
  process.env.EMI_URL || "https://shopshere-uedt.vercel.app",
  "https://shopshere-pi.vercel.app",
  "https://shopshere-uedt.vercel.app",
  "http://localhost:5173",
  "http://localhost:5174",
];
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.startsWith("http://localhost:")
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", app: "ShopSphere API" }),
);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/emi", emiRoutes);
app.use("/api/emi-applications", emiApplicationRoutes);
app.use("/api/admin/emi-applications", adminEmiApplicationRoutes);
app.use("/api/payments", paymentRoutes);
app.use((req, res) =>
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` }),
);
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === "MulterError")
    return res.status(400).json({
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Each file must be 5 MB or smaller."
          : err.message,
    });
  if (err.status === 400 && err.message)
    return res.status(400).json({ message: err.message });
  if (err.code === 11000)
    return res
      .status(409)
      .json({ message: "A record with that unique value already exists." });
  if (err.name === "ValidationError" || err.name === "CastError")
    return res.status(400).json({ message: err.message });
  res.status(500).json({ message: "Something went wrong on the server." });
});
const port = process.env.PORT || 5000;
connectDB()
  .then(() =>
    app.listen(port, () =>
      console.log(`ShopSphere API running on http://localhost:${port}`),
    ),
  )
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });

app.use("/api/payments", paymentRoutes);
