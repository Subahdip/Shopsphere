import rateLimit from "express-rate-limit";

export const emiCustomerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      message: "Too many EMI application requests. Please try again later.",
    });
  },
});

export const emiAdminStatusLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      message: "Too many status updates. Please wait before trying again.",
    });
  },
});
