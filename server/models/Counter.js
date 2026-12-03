import mongoose from "mongoose";

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Counter = mongoose.model("Counter", counterSchema);

/**
 * Atomically generates a sequential yearly application ID: EMI-<YYYY>-<0001>.
 */
export async function getNextApplicationId(year = new Date().getFullYear()) {
  const key = `emi-application-${year}`;
  const doc = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `EMI-${year}-${String(doc.seq).padStart(4, "0")}`;
}

export default Counter;
