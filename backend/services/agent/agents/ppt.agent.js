import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import { getModels } from "../config/llmModels.js";
import { generatePpt } from "../utils/generatePpt.js";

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

Create 5-7 logically ordered content sections. Each section becomes one slide.
Each section should have one concise overview paragraph and 3-5 short points.
Use **bold** sparingly around key terms in paragraphs and points.
Add 0-2 relevant links per section as label/url objects. Only provide URLs you
are confident are real; never invent a source URL. Use an empty links array
when no reliable link is known.
Keep each slide focused, readable, accurate, and specific to the topic.

Topic:
${state.prompt}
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

    return {
        ...state,
        aiResponse: `# PPT Generated\n\n**${data.title}**\n\n[Download PPT](${downloadUrl})`,
        artifacts: [],
    };
};