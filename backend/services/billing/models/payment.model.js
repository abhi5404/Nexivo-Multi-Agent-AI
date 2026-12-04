import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    paymentId: String,
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    credits: {
      type: Number,
      default: 0,
    },
    plan: {
      type: String,
      enum: ["free", "basic", "standard", "premium"],
      required: true,
    },
    status: {
      type: String,
      enum: ["created", "processing", "completed", "failed"],
      default: "created",
    },
  },
  { timestamps: true },
);

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;
