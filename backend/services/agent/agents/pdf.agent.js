import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import { getModels } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";
import { generatePdf } from "../utils/generatePdf.js";
import { deductUserCredits } from "../utils/deductCredits.js";
import { getPreviousAssistantMessage } from "../utils/getPreviousAssistantMessage.js";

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
    const history = await getMemory(state.conversationId);
    const previousContent = getPreviousAssistantMessage(history, state.prompt);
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

If source content is provided, create a PDF from that content. Preserve its meaning and
specific details; do not replace it with a generic overview or invent facts. For stories
or other prose, preserve the prose rather than forcing it into bullet points.
If no source content is provided, create 4-7 logically ordered sections with informative
headings, concise paragraphs, and 2-5 points where useful. Add only links you are
confident are real; otherwise use an empty links array.

User request:
${state.prompt}

Source content, if the request refers to the previous response:
${previousContent || "No previous response was referenced."}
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

    await deductUserCredits(state.userId, state.agent);
    return {
        ...state,
        aiResponse: `# PDF Generated\n\n**${data.title}**\n\n[Download PDF](${downloadUrl})`,
        artifacts: [{
            id: Date.now(),
            type: "pdf",
            title: data.title,
            url: downloadUrl,
            downloadUrl,
        }],
    };
};
