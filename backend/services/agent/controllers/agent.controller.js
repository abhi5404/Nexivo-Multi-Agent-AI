import axios from "axios";
import fs from "node:fs/promises";
import { addMessage } from "../config/memory.js";
import { checkAgentLimit } from "../config/agentLimit.js";


export const agent = async (req, res) => {
    try {
        const { conversationId, agent: selectedAgent } = req.body;
        const file = req.file; // Access the uploaded file
        const prompt = req.body.prompt?.trim() || (
            file?.mimetype === "application/pdf"
                ? "Summarize this PDF"
                : file?.mimetype?.startsWith("image/")
                  ? "Analyze this image"
                  : ""
        );
        const userId = req.headers["x-user-id"] || req.userId; // Get userId from headers or req.userId
        if (!prompt || !conversationId) {
            return res.status(400).json({ message: "prompt or an image/PDF file and conversationId are required" });
        }
        if (!userId) {
            return res.status(401).json({ message: "Authentication is required." });
        }

        const rateLimitAgent =
            file?.mimetype === "application/pdf"
                ? "pdf"
                : file?.mimetype?.startsWith("image/")
                  ? "image"
                  : selectedAgent || "chat";
        try {
            await checkAgentLimit(userId, rateLimitAgent);
        } catch (error) {
            if (file?.path) {
                await fs.unlink(file.path).catch((cleanupError) => {
                    console.error("Failed to remove rate-limited upload:", cleanupError);
                });
            }
            throw error;
        }

        await addMessage(conversationId, "user", prompt);
        const { graph } = await import("../graph/graph.js");
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId , role: "user", content: prompt
        })
        const result = await graph.invoke({
            prompt,
            conversationId,
            agent: selectedAgent || "auto",
            userId ,
            file // Pass the uploaded file to the graph.invoke function
        })
        const response = String(result.aiResponse || "");
        await addMessage(conversationId, "assistant", response);
        await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
            conversationId,
            role: "assistant",
            content: response,
            images: result.images || [],
            artifacts: result.artifacts || []
        })
        return res.status(200).json({
            response: result.aiResponse,
            images: result.images || [],
            artifacts: result.artifacts || []
        });
    } catch (error) {
        if (error?.status === 429 && error.data) {
            res.set("Retry-After", String(error.data.remainingTime));
            return res.status(429).json(error.data);
        }
        console.error("Error in agent controller:", error);
        if (error?.code === "PDF_GENERATION_TIMEOUT") {
            return res.status(504).json({
                message: "Gemini took too long to draft the PDF. Try a shorter or more focused topic.",
            });
        }
        return res.status(500).json({ message: "Error processing request" });
    }
}