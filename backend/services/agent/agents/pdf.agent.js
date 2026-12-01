import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import { getModels } from "../config/llmModels.js";
import { generatePdf } from "../utils/generatePdf.js";

const uploadPdfToCloudinary = (buffer, publicId) =>
    new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "generated-pdfs",
                public_id: publicId,
                resource_type: "raw",
            },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }
                if (!result?.secure_url) {
                    reject(new Error("Cloudinary did not return a secure PDF URL."));
                    return;
                }
                resolve(result.secure_url);
            },
        );
        uploadStream.end(buffer);
    });

export const pdfAgent = async (state) => {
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
            aiResponse: `PDF storage is not configured. Add ${missingCloudinaryVariables.join(", ")} to backend/services/agent/.env and restart the agent service.`,
            artifacts: [],
        };
    }

    const llm = await getModels("pdf");
    const prompt = `
You are an expert document writer.

Create a clear, accurate, well-organized document based on the user's topic.

Return ONLY valid JSON.
Do NOT return Markdown, explanations, or text outside the JSON.

Use exactly this structure:
{
  "title": "",
  "subtitle": "",
  "sections": [
    {
      "heading": "",
      "points": []
    }
  ]
}

Generate 4-8 sections.
Each section must have 3-6 concise bullet points.
Use informative headings and keep the content relevant to the user's topic.

Topic:
${state.prompt}
    `;

    const response = await llm.invoke(prompt);
    const data = JSON.parse(String(response.content).trim());
    const pdfBuffer = await generatePdf(data);
    const publicId = `pdf-${Date.now()}-${randomUUID()}.pdf`;
    const downloadUrl = await uploadPdfToCloudinary(pdfBuffer, publicId);

    return {
        ...state,
        aiResponse: `# PDF Generated\n\n**${data.title}**\n\n[Download PDF](${downloadUrl})`,
        artifacts: [],
    };
};
