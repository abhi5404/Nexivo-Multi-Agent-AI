import { PLANS } from "../config/Plans.js";
import Payment from "../models/payment.model.js";
import Razorpay from "razorpay";

export const createdOrder = async (req, res) => {
  try {
    const { plan} = req.body;
    const userId = req.headers["x-user-id"];
    const selectedPlan = PLANS[plan];

    if (!selectedPlan) {
      return res.status(404).json({ message: "Invalid plan selected" });
    }

    // Create a new order in the database
    const order = await razorpay.orders.create({
      amount: selectedPlan.amount * 100, // Amount in paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });
    
    await Payment.create({
      userId,
      orderId: order.id,
      plan: selectedPlan.name,
      amount: selectedPlan.amount,
      credits: selectedPlan.credits,
      currency: "INR",
      status : "created"
    });

    return res.status(201).json({ message: "Order created successfully", order });
  } catch (error) {
    console.error("Error creating order:", error);
    return res.status(500).json({ message: "Failed to create order" });
  }
};

// verify payment 

export const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        const generateSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest('hex');

        if (generateSignature !== razorpay_signature) {
            return res.status(400).json({ message: "Payment verification failed" });
        }
        const payment = await Payment.findOne({ orderId: razorpay_order_id });
        if (!payment) {
            return res.status(404).json({ message: "Payment record not found" });
        }
        payment.status = "Paid";
        payment.paymentId = razorpay_payment_id;
        await payment.save();
        return res.status(200).json({ message: "Payment verified successfully" });
    } catch (error) {
        console.error("Error verifying payment:", error);
        return res.status(500).json({ message: "Failed to verify payment" });
    }
};