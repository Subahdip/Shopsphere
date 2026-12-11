import express from "express";
import crypto from "crypto";
import Razorpay from "razorpay";

const router = express.Router();

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

// 1. Create a Razorpay order (amount in paise)
router.post("/create-order", async (req, res) => {
  try {
    const amount = Math.round(Number(req.body.amount) * 100);
    if (!amount || amount < 100) {
      return res.status(400).json({ message: "Invalid payment amount." });
    }

    if (!razorpay) {
      return res.status(503).json({
        message: "Razorpay test keys not configured on server.",
        demoMode: true,
      });
    }

    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Payment init failed." });
  }
});

// 2. Verify Razorpay signature
router.post("/verify", (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.json({ verified: true, demo: true });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature." });
    }

    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({ message: "Signature verification failed." });
  }
});

export default router;
