import express from "express";
import { createdOrder, verifyPayment } from "../controllers/billing.controller.js";

const router = express.Router();

router.post("/create-order", createdOrder);
router.post("/verify-payment", verifyPayment);

export default router;