import axios from "axios";
import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import { getModels } from "../config/llmModels.js";
import { deductUserCredits } from "../utils/deductCredits.js";
// import { uploadToS3 } from "../utils/uploadToS3.js";
// import { getFromS3 } from "../utils/getFromS3.js";

const uploadToCloudinary = (buffer, publicId) =>
    new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "generated-images",
                public_id: publicId,
                resource_type: "image",
            },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }
                if (!result?.secure_url) {
                    reject(new Error("Cloudinary did not return a secure image URL."));
                    return;
                }
                resolve(result.secure_url);
            },
        );
        uploadStream.end(buffer);
    });

export const visionAgent = async (state) => {
    const apiKey = process.env.POLLINATIONS_API_KEY;
    if (!apiKey) {
        return {
            ...state,
            aiResponse:
                "Image generation is not configured. Add POLLINATIONS_API_KEY to backend/services/agent/.env and restart the agent service.",
            images: [],
            artifacts: [],
        };
    }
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
            aiResponse: `Image storage is not configured. Add ${missingCloudinaryVariables.join(", ")} to backend/services/agent/.env and restart the agent service.`,
            images: [],
            artifacts: [],
        };
    }

    let stage = "prompt generation";
    try {
        const llm = await getModels("imageGen");
        const res = await llm.invoke(`
You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:
- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt.

User Request:
${state.prompt}
        `);

        const prompt = String(res.content).trim();
        const imageUrl = new URL(
            `https://gen.pollinations.ai/image/${encodeURIComponent(prompt)}`,
        );
        imageUrl.searchParams.set("model", "tongyi-mai/z-image-turbo");

        stage = "Pollinations request";
        const imageResponse = await axios.get(imageUrl.toString(), {
            responseType: "arraybuffer",
            timeout: 120000,
            headers: {
                Authorization: `Bearer ${apiKey}`,
            },
        });

        const buffer = Buffer.from(imageResponse.data);
        const contentType =
            String(imageResponse.headers["content-type"] || "")
                .split(";")[0]
                .trim()
                .toLowerCase();
        const extensions = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
        };
        const extension = extensions[contentType];
        if (!extension) {
            throw new Error(`Unexpected image response content type: ${contentType || "missing"}`);
        }

        const publicId = `${Date.now()}-${randomUUID()}`;
        // const filename = `generated-images/${publicId}.${extension}`;
        // stage = "S3 upload";
        // await uploadToS3(filename, buffer, contentType);
        // stage = "S3 URL signing";
        // const downloadUrl = await getFromS3(filename, 600);
        stage = "Cloudinary upload";
        const downloadUrl = await uploadToCloudinary(buffer, publicId);

        await deductUserCredits(state.userId, state.agent);
        return {
            ...state,
            aiResponse:
                "## Generated Image\n\n" +
                `[View Image](${downloadUrl})`,
            images: [downloadUrl],
            artifacts: [],
        };
    } catch (error) {
        const status = axios.isAxiosError(error)
            ? error.response?.status
            : error?.http_code || error?.$metadata?.httpStatusCode;
        const message = error instanceof Error ? error.message : String(error);
        const safeMessage = message.replace(
            /\b(api_key|api_secret)\b\s*[:=]?\s*[\w-]+/gi,
            "$1=[redacted]",
        );
        console.error("Image generation failed:", {
            stage,
            name: error?.name || "Error",
            status,
            message: safeMessage,
        });
        const aiResponse =
            stage === "Pollinations request" && (status === 401 || status === 403)
                ? "The image provider rejected POLLINATIONS_API_KEY. Verify the key and its permissions."
                : stage === "Cloudinary upload" && (status === 401 || status === 403)
                  ? "Cloudinary rejected its credentials. Verify CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET all come from the same product environment."
                : status
                  ? `${stage} failed with HTTP ${status}. Check its credentials and permissions.`
                  : `The ${stage} failed. Check the agent service logs for details.`;
        return {
            ...state,
            aiResponse,
            images: [],
            artifacts: [],
        };
    }
};

export const imageGenAgent = visionAgent;