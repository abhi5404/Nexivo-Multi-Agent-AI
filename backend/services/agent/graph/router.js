import { getModels } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";

const explicitAgent = (selectedAgent) =>
    ({
        chat: "chat",
        coding: "coding",
        image: "imageGen",
        imagegen: "imageGen",
        pdf: "pdf",
        ppt: "ppt",
        search: "search",
    })[selectedAgent];

export const parseAgentIntent = (content) => {
    const match = String(content || "").match(/\b(chat|coding|imagegen|image|search|pdf|ppt)\b/i);
    if (!match) return null;

    return ({
        chat: "chat",
        coding: "coding",
        image: "imageGen",
        imagegen: "imageGen",
        search: "search",
        pdf: "pdf",
        ppt: "ppt",
    })[match[1].toLowerCase()];
};

export const inferAgentFromPrompt = (prompt) => {
    const text = String(prompt || "").toLowerCase();

    if (/\b(pdf|document)\b/.test(text)) return "pdf";
    if (/\b(ppt|presentation|slides|powerpoint)\b/.test(text)) return "ppt";
    if (
        /\b(generate|create|make|draw|paint|illustrate|render)\b.{0,40}\b(image|picture|photo|logo|illustration|artwork)\b|\b(image|picture|photo|logo|illustration|artwork)\b.{0,30}\b(of|showing|depicting)\b/.test(text) ||
        /\b(image|picture|photo|logo|illustration|artwork)\b/.test(text)
    ) {
        return "imageGen";
    }
    if (/\b(search|find|latest|news|current|internet|lookup|web)\b/.test(text)) {
        return "search";
    }
    if (
        /\b(website|web site|webpage|landing page|portfolio|dashboard|clone|food delivery|e-commerce|ecommerce|shop|store|code|coding|develop|debug|javascript|java|python|react|html|css|function|class|api|program|application|build a|make a)\b/.test(text)
    ) {
        return "coding";
    }

    return "chat";
};

export const router = async (state) => {
    const fileType = state.file?.mimetype;
    if (fileType === "application/pdf") {
        return {
            ...state,
            agent: "pdfRag",
        };
    }

    if (fileType?.startsWith("image/")) {
        return {
            ...state,
            agent: "imageAnalyser",
        };
    }

    const selectedAgent = String(state.agent || "auto").toLowerCase();
    const mappedAgent = explicitAgent(selectedAgent);
    if (mappedAgent) {
        return {
            ...state,
            agent: mappedAgent,
        };
    }

    let conversationContext = [];
    if (state.conversationId) {
        const history = await getMemory(state.conversationId);
        let currentUserIndex = history.length;
        for (let index = history.length - 1; index >= 0; index -= 1) {
            if (
                history[index]?.role === "user" &&
                history[index]?.content === state.prompt
            ) {
                currentUserIndex = index;
                break;
            }
        }
        conversationContext = history
            .slice(Math.max(0, currentUserIndex - 4), currentUserIndex)
            .map((message) => `${message.role}: ${String(message.content || "").slice(0, 500)}`);
    }

    const model = await getModels("chat");
    const response = await model.invoke(`
You are an intent router. Choose the single agent that should fulfill the user's latest request.
Return ONLY one label: chat, coding, imageGen, search, pdf, or ppt.

Agent responsibilities:
- chat: conversation, general answers, explanations, or writing that does not require another agent.
- coding: generate or modify software/code, review code, or debug a programming issue.
- imageGen: create or generate an image, picture, logo, or illustration.
- search: find information on the web, especially current facts, news, or requested sources.
- pdf: create or convert content into a downloadable PDF file.
- ppt: create or convert content into a downloadable PowerPoint presentation.

Choose based on the action the user wants, not just words mentioned in the request.
For example, asking how to create a PDF is chat; asking to make a PDF is pdf.
Use prior conversation only to resolve references such as "it", "this", or "the previous answer".
The latest request takes priority over earlier topics.

Prior conversation:
${conversationContext.join("\n") || "(none)"}

Latest user request:
${state.prompt}
    `);

    const agent = parseAgentIntent(response.content);
    if (!agent) {
        console.warn("Auto router returned an invalid agent label; using keyword fallback.");
    }

    return {
        ...state,
        agent: agent || inferAgentFromPrompt(state.prompt),
    };
};
