import mongoose from "mongoose";

const fileSchema = new mongoose.Schema({
    name: String,
    content: String
}, {
    _id: false
});

const artifactSchema = new mongoose.Schema({
    id: Number,
    type: String,
    title: String,
    slides: Number,
    url: String,
    downloadUrl: String,
    files: [fileSchema]
}, {
    _id: false
});

const conversationSchema = new mongoose.Schema({
    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
    },
    role: {
        type: String,
        enum: ["user", "assistant"],
    },
    content: String,
    images: [String],
    artifacts: [artifactSchema]
}, { timestamps: true });

const Message = mongoose.model("Message", conversationSchema);
export default Message;