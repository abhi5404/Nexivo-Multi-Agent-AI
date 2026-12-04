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
You are an expert research writer creating a polished, easy-to-read PDF.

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

Create 4-7 logically ordered sections with informative headings.
Each section should include a short paragraph and 2-5 concise points where useful.
Use **bold** sparingly around important terms in paragraphs and points.
Add relevant links as label/url objects. Only provide URLs you are confident are real;
never invent a source URL. Use an empty links array when no reliable link is known.
Keep the writing specific, accurate, and focused on the user's topic.

Topic:
${state.prompt}
    `;

    const generationController = new AbortController();
    const generationTimeout = setTimeout(
        () => generationController.abort(),
        90_000,
    );
    let response;
    try {
        response = await llm.invoke(prompt, {
            signal: generationController.signal,
        });
    } catch (error) {
        if (generationController.signal.aborted) {
            const timeoutError = new Error("PDF generation timed out while waiting for Gemini.");
            timeoutError.code = "PDF_GENERATION_TIMEOUT";
            throw timeoutError;
        }
        throw error;
    } finally {
        clearTimeout(generationTimeout);
    }

    const content = String(response.content)
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
    const data = JSON.parse(content);
    const pdfBuffer = await generatePdf(data);
    const publicId = `pdf-${Date.now()}-${randomUUID()}.pdf`;
    const downloadUrl = await uploadPdfToCloudinary(pdfBuffer, publicId);

    return {
        ...state,
        aiResponse: `# PDF Generated\n\n**${data.title}**\n\n[Download PDF](${downloadUrl})`,
        artifacts: [],
    };
};
