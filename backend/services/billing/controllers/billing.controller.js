import crypto from "node:crypto";
import { plans as PLANS } from "../config/Plans.js";
import razorpay from "../config/razorpay.js";
import Payment from "../models/payment.model.js";

export const createdOrder = async (req, res) => {
  try {
    const { plan } = req.body;
    const userId = req.headers["x-user-id"];
    const selectedPlan = PLANS[plan];

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!selectedPlan || selectedPlan.amount <= 0) {
      return res.status(400).json({ message: "Invalid plan selected" });
    }

    if (!process.env.RAZORPAY_KEY_ID) {
      return res.status(503).json({ message: "Billing is not configured" });
    }

    const order = await razorpay.orders.create({
      amount: selectedPlan.amount * 100,
      currency: selectedPlan.currency || "INR",
      receipt: `nxv_${Date.now()}`,
    });

    await Payment.create({
      userId: String(userId),
      orderId: order.id,
      plan,
      amount: selectedPlan.amount,
      credits: selectedPlan.credits,
      currency: order.currency,
      status: "created",
    });

    return res.status(201).json({
      message: "Order created successfully",
      order,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    return res.status(500).json({ message: "Failed to create order" });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body;
    const userId = req.headers["x-user-id"];

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ message: "Payment details are incomplete" });
    }

    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ message: "Billing is not configured" });
    }

    const payment = await Payment.findOne({
      orderId,
      userId: String(userId),
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(signature);

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({ message: "Payment verification failed" });
    }

    if (payment.paymentId && payment.paymentId !== paymentId) {
      return res.status(409).json({ message: "This order has a different payment" });
    }

    const authServiceUrl = process.env.AUTH_SERVICE
      ?.replace(/\/+$/, "")
      .replace(/\/api\/auth$/, "")
      .replace(/\/auth$/, "");
    const billingServiceKey = process.env.BILLING_SERVICE_KEY;

    if (!authServiceUrl || !billingServiceKey) {
      return res.status(503).json({ message: "Billing is not configured" });
    }

    if (payment.status !== "completed") {
      payment.status = "processing";
      payment.paymentId = paymentId;
      await payment.save();
    }

    const authResponse = await fetch(`${authServiceUrl}/auth/update-plan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-billing-service-key": billingServiceKey,
        ...(req.headers.cookie ? { cookie: req.headers.cookie } : {}),
      },
      body: JSON.stringify({
        userId: String(userId),
        plan: payment.plan,
        credits: payment.credits,
        orderId,
      }),
    });
    const authResult = await authResponse.json();

    if (!authResponse.ok) {
      throw new Error(authResult.message || "Failed to update account plan");
    }

    payment.status = "completed";
    await payment.save();

    return res.status(200).json({
      message: "Payment verified successfully",
      user: authResult.user,
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    return res.status(500).json({ message: "Failed to verify payment" });
  }
};
