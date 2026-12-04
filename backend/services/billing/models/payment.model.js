const paymentSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
        },
        orderId: {
            type: String,
            required: true,
        },
        PaymentId: String,
        amouunt: Number,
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
            enum: ["pending", "completed", "failed"],
            default: "pending",
        },
    },
    { timestamps: true }
);

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;