import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import { getModels } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";
import { generatePpt } from "../utils/generatePpt.js";
import { deductUserCredits } from "../utils/deductCredits.js";
import { getPreviousAssistantMessage } from "../utils/getPreviousAssistantMessage.js";

const uploadPptToCloudinary = (buffer, publicId) =>
    new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "generated-presentations",
                public_id: publicId,
                resource_type: "raw",
            },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }
                if (!result?.secure_url) {
                    reject(new Error("Cloudinary did not return a secure presentation URL."));
                    return;
                }
                resolve(result.secure_url);
            },
        );
        uploadStream.end(buffer);
    });

export const pptAgent = async (state) => {
    const cloudinaryVariables = [
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET",
    ];
    const missingCloudinaryVariables = cloudinaryVariables.filter(
        (name) => !process.env[name],
    );
    if (missingCloudinaryVariables.length) {
        return {
            ...state,
            aiResponse: `PPT storage is not configured. Add ${missingCloudinaryVariables.join(", ")} to backend/services/agent/.env and restart the agent service.`,
            artifacts: [],
        };
    }

    const llm = await getModels("ppt");
    const history = await getMemory(state.conversationId);
    const previousContent = getPreviousAssistantMessage(history, state.prompt);
    const prompt = `
You are an expert presentation writer and slide designer.

Return ONLY valid JSON. Do not include Markdown fences or text outside JSON.
Use exactly this structure:
{
  "title": "",
  "subtitle": "",
  "sections": [
    {
      "heading": "",
      "paragraphs": [],
      "points": [],
      "links": [
        {
          "label": "",
          "url": ""
        }
      ]
    }
  ]
}

If source content is provided, build the slides from it. Preserve its meaning and
important details; do not replace it with a generic presentation or invent facts.
Otherwise create 5-7 logically ordered slides with a concise overview and 3-5 short
points per slide. Add only links you are confident are real.

User request:
${state.prompt}

Source content, if the request refers to the previous response:
${previousContent || "No previous response was referenced."}
    `;

    const response = await llm.invoke(prompt);
    const content = String(response.content)
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
    const data = JSON.parse(content);
    const pptBuffer = await generatePpt(data);
    const publicId = `presentation-${Date.now()}-${randomUUID()}.pptx`;
    const downloadUrl = await uploadPptToCloudinary(pptBuffer, publicId);

    await deductUserCredits(state.userId, state.agent);
    return {
        ...state,
        aiResponse: `# PPT Generated\n\n**${data.title}**\n\n[Download PPT](${downloadUrl})`,
        artifacts: [{
            id: Date.now(),
            type: "ppt",
            title: data.title,
            slides: data.sections.length + 1,
            url: downloadUrl,
            downloadUrl,
        }],
    };
};