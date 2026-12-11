import { Router } from "express";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { protect, storeAdminOnly } from "../middleware/auth.js";

const router = Router();

router.post("/", protect, async (req, res, next) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = "COD",
      paymentChannel = "",
      paymentId = "",
      isPaid = false,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty." });
    }

    if (paymentMethod === "ONLINE" && !String(paymentId || "").trim()) {
      return res.status(400).json({
        message: "Online payment must be completed before placing the order.",
      });
    }

    const requiredFields = [
      "fullName",
      "address",
      "city",
      "postalCode",
      "phone",
    ];
    if (
      !shippingAddress ||
      requiredFields.some(
        (field) => !String(shippingAddress[field] || "").trim(),
      )
    ) {
      return res
        .status(400)
        .json({ message: "Please complete all shipping fields." });
    }

    // Updated to allow ONLINE and EMI alongside COD & UNPAID
    if (!["COD", "UNPAID", "ONLINE", "EMI"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Unsupported payment method." });
    }

    const safeItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      const quantity = Number(item.quantity);

      if (!product || !Number.isInteger(quantity) || quantity < 1) {
        return res
          .status(400)
          .json({ message: "One of the cart items is invalid." });
      }
      if (product.stock < quantity) {
        return res
          .status(400)
          .json({ message: `${product.name} does not have enough stock.` });
      }
      if (
        item.size &&
        product.sizes.length &&
        !product.sizes.includes(item.size)
      ) {
        return res
          .status(400)
          .json({ message: `Invalid size for ${product.name}.` });
      }

      const selectedSize = item.size || "One Size";
      const rawVariantPrice =
        item.size && product.variantPrices?.get
          ? product.variantPrices.get(item.size)
          : item.size && product.variantPrices
            ? product.variantPrices[item.size]
            : undefined;

      const unitPrice =
        Number.isFinite(Number(rawVariantPrice)) && Number(rawVariantPrice) > 0
          ? Number(rawVariantPrice)
          : Number(product.price);

      safeItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: unitPrice,
        quantity,
        size: selectedSize,
      });
      subtotal += unitPrice * quantity;
    }

    // Stock is rechecked on the server; production deployments should use a MongoDB transaction for multi-item atomicity.
    for (const item of safeItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    const shipping = 0;
    const paidOnline =
      paymentMethod === "ONLINE" && (isPaid || Boolean(paymentId));

    const order = await Order.create({
      user: req.user._id,
      items: safeItems,
      shippingAddress,
      subtotal,
      shipping,
      total: subtotal + shipping,
      paymentMethod,
      paymentChannel,
      paymentId,
      isPaid: paidOnline,
      paymentStatus: paidOnline ? "paid" : "pending",
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

router.get("/my", protect, async (req, res, next) => {
  try {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

router.get("/", protect, storeAdminOnly, async (req, res, next) => {
  try {
    res.json(
      await Order.find().populate("user", "name email").sort({ createdAt: -1 }),
    );
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", protect, storeAdminOnly, async (req, res, next) => {
  try {
    const allowed = [
      "Placed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid order status." });
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    );
    if (!order) return res.status(404).json({ message: "Order not found." });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

export default router;
