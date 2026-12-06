import { getAuth } from 'firebase-admin/auth';
import crypto from 'node:crypto';
import '../config/firebase.js';
import User from '../models/user.model.js';
import redis from '../../../shared/redis/redis.js';

export const login = async (req, res) => {
    try {
   const { token } = req.body;
   // Do something with the token, e.g., verify it or use it to authenticate the user
   const decoded = await getAuth().verifyIdToken(token);
   let user = await User.findOne({
    firebaseUid: decoded.uid
   })
   if (!user) {
    user = await User.create({
        firebaseUid: decoded.uid,
        name: decoded.name,
        email: decoded.email,
        avatar: decoded.picture
    })
   } else if (decoded.picture && user.avatar !== decoded.picture) {
    user.avatar = decoded.picture;
    await user.save();
   }
   const sessionId = crypto.randomUUID();

   //Connect to Redis and store the session data
   await redis.set(`session-${sessionId}`, JSON.stringify({
        userId: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        plan: user.plan,
        credits: user.credits,
        totalCredits: user.totalCredits,
        planExpiry: user.planExpiry
    }), 'EX', 7 * 24 * 60 * 60      
    ); // Store session in Redis for 7 days


   res.cookie('sessionId', sessionId, {
    httpOnly: true,
    secure: false, // Set to true if using HTTPS
    sameSite: 'strict',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
   });
return res.status(200).json({ message: 'Login successful', user });
    } catch (error) {
      return res.status(500).json({ message: 'Login failed', error: error.message });
    }
}

//for logout 

export const logout = async (req, res) => {
    try {
        const sessionId = req.cookies?.sessionId;

        if (sessionId) {
            await redis.del(`session-${sessionId}`);
        }

        res.clearCookie('sessionId', {
            httpOnly: true,
            secure: false,
            sameSite: 'strict',
            path: '/'
        });
        return res.status(200).json({ message: 'Logout successful' });
    } catch (error) {
        return res.status(500).json({ message: 'Logout failed', error: error.message });
    }
}

// ------------------update user payment plan and credit------------------- //

export const updateUserPayment = async (req, res) => {
    try {
        const serviceKey = process.env.BILLING_SERVICE_KEY;
        const providedKey = Buffer.from(req.get('x-billing-service-key') || '');
        const expectedKey = Buffer.from(serviceKey || '');

        if (
            !expectedKey.length ||
            providedKey.length !== expectedKey.length ||
            !crypto.timingSafeEqual(providedKey, expectedKey)
        ) {
            return res.status(403).json({ message: "Unauthorized billing request" });
        }

        const { userId, plan, credits, orderId } = req.body;
        const validPlans = ["basic", "standard", "premium"];
        const creditAmount = Number(credits);

        if (
            !userId ||
            !orderId ||
            !validPlans.includes(plan) ||
            !Number.isInteger(creditAmount) ||
            creditAmount <= 0
        ) {
            return res.status(400).json({ message: "Invalid billing update" });
        }

        const planExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        const updateResult = await User.updateOne(
            {
                _id: userId,
                processedPaymentIds: { $ne: orderId },
            },
            {
                $set: { plan, planExpiry },
                $inc: { credits: creditAmount, totalCredits: creditAmount },
                $addToSet: { processedPaymentIds: orderId },
            },
        );
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const sessionId = req.cookies?.sessionId;
        const sessionData = {
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            plan: user.plan,
            credits: user.credits,
            totalCredits: user.totalCredits,
            planExpiry: user.planExpiry
        };

        if (sessionId) {
            await redis.set(
                `session-${sessionId}`,
                JSON.stringify(sessionData),
                'EX',
                7 * 24 * 60 * 60
            );
        }

        if (
            updateResult.modifiedCount === 0 &&
            !user.processedPaymentIds.includes(orderId)
        ) {
            return res.status(409).json({ message: "Billing update could not be applied" });
        }

        return res.status(200).json({
            message: "User payment updated successfully",
            user: sessionData,
        });
    } catch (error) {
        console.error("Error updating user payment:", error);
        return res.status(500).json({ message: "Failed to update user payment" });
    }
};

//------------------get user payment plan and credit------------------- //

export const deductUserCredits = async (req, res) => {
    try {
        const { userId, agent } = req.body;
        const COST = {
            chat : 1,
            search : 2,
            image : 3,
            video : 5,
            pdf : 4,
            ppt : 4,
            coding : 3
        };
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

            const requiredCredits = COST[agent] || 1
            if(user.credits < requiredCredits) {
                return res.status(400).json({ message: "Insufficient credits" });
            }
            user.credits -= requiredCredits;
            await user.save();
        const sessionId = await redis.get(`session-${userId}`);
        console.log("Session ID:", sessionId);
        await redis.set(`session-${sessionId}`, JSON.stringify({
            userId: user._id,
            name: user.name,
            email: user.email,
            avatar: user.avatar,
            plan: user.plan,
            credits: user.credits,
            totalCredits: user.totalCredits,
            planExpiry: user.planExpiresAt
        }), 'EX', 7 * 24 * 60 * 60);
        return res.status(200).json({ message: "Credits deducted successfully", user });
    } catch (error) {
        console.error("Error deducting user credits:", error);
        return res.status(500).json({ message: "Failed to deduct user credits" });
    }
        };
