import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
    firebaseUid: {
        type: String,
        required: true,
        unique: true
    },
    name : String ,
    email : String,
    avatar : String,
    plan: {
        type: String,
        default: "free",
    },
    credits: {
        type: Number,
        default: 1000,
    },
    totalCredits: {
        type: Number,
        default: 1000,
    },
    planExpiry: {
        type: Date,
        default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    },
    processedPaymentIds: {
        type: [String],
        default: [],
    },


},{
    timestamps: true
});

const User = mongoose.model("User", userSchema);
export default User;