import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      required: true,
      enum: ["Audio", "Mobile", "Laptop", "Accessories"],
    },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    sizes: [{ type: String, trim: true }],
    variantPrices: {
      type: Map,
      of: Number,
      default: {},
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Product", productSchema);
