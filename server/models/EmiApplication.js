import mongoose from "mongoose";

export const EMI_APPLICATION_STATUSES = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "More Info Needed",
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: EMI_APPLICATION_STATUSES,
      required: true,
    },
    message: { type: String, default: "" },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorRole: {
      type: String,
      enum: ["customer", "admin", "system"],
      required: true,
    },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const emiApplicationSchema = new mongoose.Schema(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    emiOrderId: {
      type: String,
      required: true,
      unique: true,
    },
    product: [
      {
        productId: { type: String, required: true },
        name: { type: String, required: true },
        image: { type: String, default: "" },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        size: { type: String, default: "" },
      },
    ],
    price: { type: Number, required: true },
    downPayment: { type: Number, required: true },
    tenure: { type: Number, required: true },
    interest: {
      annualRate: { type: Number, required: true },
      totalInterest: { type: Number, required: true },
    },
    monthlyEmi: { type: Number, required: true },
    totalPayable: { type: Number, required: true },
    customer: {
      fullName: { type: String, required: true },
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      accountEmail: { type: String, default: "", lowercase: true, trim: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: "" },
      postalCode: { type: String, required: true },
      pan: { type: String, required: true },
      aadhar: { type: String, required: true },
      bankAccountNo: { type: String, required: true },
      bankIfsc: { type: String, required: true },
      bankName: { type: String, default: "" },
      creditScore: { type: Number, required: true },
    },
    documents: {
      panFile: { type: String, default: "" },
      aadharFile: { type: String, default: "" },
      verificationPhoto: { type: String, default: "" },
      otherDocType: { type: String, default: "" },
      otherDocFile: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: EMI_APPLICATION_STATUSES,
      default: "Submitted",
    },
    adminFeedback: { type: String, default: "" },
    customerNote: { type: String, default: "" },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

emiApplicationSchema.index({ status: 1 });
emiApplicationSchema.index({ createdAt: -1 });
emiApplicationSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model("EmiApplication", emiApplicationSchema);
