import fs from "node:fs/promises";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getModels } from "../config/llmModels.js";
import { deductUserCredits } from "../utils/deductCredits.js";
import { streamChatResponse } from "../utils/streamChatResponse.js";

export const imageAnalyser = async (state) => {
    try {
        const file = state.file;
        if (!file?.path || !file.mimetype?.startsWith("image/")) {
            return {
                ...state,
                aiResponse: "Please upload an image for me to analyze.",
            };
        }

        const llm = await getModels("imageAnalyser");
        const imageBuffer = await fs.readFile(file.path);
        const base64Image = imageBuffer.toString("base64");
        const messages = [
            new SystemMessage(`You are CortexAI image analyzer Agent.

Rules:
- Analyze only the uploaded image.
- Answer the user's question accurately.
- If text exists in the image, extract it.
- If charts or tables exist, explain them.
- If something is unclear, say so.
- Use Markdown when helpful.
- Do not hallucinate.`),
            new HumanMessage({
                content: [
                    {
                        type: "text",
                        text: state.prompt || "Analyze the image",
                    },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${file.mimetype};base64,${base64Image}`,
                        },
                    },
                ],
            }),
        ];

        const response = await streamChatResponse(llm, messages, {
            signal: state.signal,
            onToken: state.onToken,
        });
        await deductUserCredits(state.userId, state.agent);
        return {
            ...state,
            aiResponse: response,
        };
    } catch (error) {
        console.error("Image analysis failed:", error);
        return {
            ...state,
            aiResponse: "Failed to analyze the image.",
        };
    } finally {
        if (state.file?.path) {
            await fs.unlink(state.file.path).catch((error) => {
                console.error("Failed to remove uploaded image:", error);
            });
        }
    }
};
