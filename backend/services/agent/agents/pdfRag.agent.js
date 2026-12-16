import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { PDFParse } from "pdf-parse";
import { getModels } from "../config/llmModels.js";
import { vectorStore } from "../config/pinecone.js";
import { deductUserCredits } from "../utils/deductCredits.js";
import { streamChatResponse } from "../utils/streamChatResponse.js";

export const pdfRag = async (state) => {
    let parser;

    try {
        const file = state.file;
        if (!file?.path || file.mimetype !== "application/pdf") {
            return {
                ...state,
                aiResponse: "Please upload a PDF for me to analyze.",
            };
        }

        const buffer = await fs.readFile(file.path);
        parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        const text = result.text.trim();
        if (!text) {
            return {
                ...state,
                aiResponse: "I couldn't extract readable text from the uploaded PDF.",
            };
        }

        const splitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200,
        });
        const documents = await splitter.createDocuments([text]);
        const namespace = `pdf-${randomUUID()}`;
        const store = await vectorStore(documents, namespace);
        const relevantDocuments = await store.similaritySearch(state.prompt, 5);
        const context = relevantDocuments
            .map((document) => document.pageContent)
            .join("\n\n");

        const llm = await getModels("pdfRag");
        const response = await streamChatResponse(llm, [
            new SystemMessage(`You are CortexAI PDF Assistant.

Rules:
- Answer only using information from the uploaded PDF provided in the context.
- Never make up information or use outside knowledge.
- If the answer is not present in the PDF, reply exactly:
  "I couldn't find this information in the uploaded PDF."
- Use Markdown formatting when helpful.`),
            new HumanMessage(`Context from the uploaded PDF:
${context || "(No relevant text was found in the uploaded PDF.)"}

Question: ${state.prompt}`),
        ], {
            signal: state.signal,
            onToken: state.onToken,
        });

        await deductUserCredits(state.userId, "pdf");
        return {
            ...state,
            aiResponse: response,
        };
    } catch (error) {
        console.error("PDF analysis failed:", error);
        const errorMessage =
            error instanceof Error ? error.message : String(error);
        const aiResponse = /document schema|documents API/i.test(errorMessage)
            ? "The configured Pinecone index uses a document schema, but this app uses PineconeStore with the vectors API. Create a new standard vector index (not a document-schema index) with 3072 dimensions and cosine metric, then set PINECONE_INDEX or PINECONE_INDEX_NAME to that index name."
            : "Failed to analyze PDF.";
        return {
            ...state,
            aiResponse,
        };
    } finally {
        if (parser) {
            await parser.destroy().catch((error) => {
                console.error("Failed to release PDF parser resources:", error);
            });
        }
        if (state.file?.path) {
            await fs.unlink(state.file.path).catch((error) => {
                console.error("Failed to remove uploaded PDF:", error);
            });
        }
    }
};
