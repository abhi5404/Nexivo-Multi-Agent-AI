import { StateGraph } from "@langchain/langgraph";
import { agentState } from "./state.js";
import { chatAgent } from "../agents/chat.agent.js";
import { codingAgent } from "../agents/coding.agent.js";
import { imageGenAgent } from "../agents/imageGen.agent.js";
import { pdfAgent } from "../agents/pdf.agent.js";
import { pptAgent } from "../agents/ppt.agent.js";
import { searchAgent } from "../agents/search.agent.js";
import { router } from "./router.js";
import { pdfRag } from "../agents/pdfRag.agent.js";
import { imageAnalyser } from "../agents/imageAnalyser.agent.js";

const workflow = new StateGraph(agentState);

workflow.addNode("chat", chatAgent);
workflow.addNode("coding", codingAgent);
workflow.addNode("imageGen", imageGenAgent);
workflow.addNode("pdf", pdfAgent);
workflow.addNode("ppt", pptAgent);
workflow.addNode("search", searchAgent);
workflow.addNode("route", router);
workflow.addNode("pdfRag", pdfRag);
workflow.addNode("imageAnalyser", imageAnalyser);

workflow.addEdge("__start__", "route");
workflow.addConditionalEdges("route", (state) => {
    switch (state.agent) {
        case "chat":
            return "chat";
        case "coding":
            return "coding";
        case "imageGen":
            return "imageGen";
        case "pdf":
            return "pdf";
        case "ppt":
            return "ppt";   
        case "search":
            return "search";
        case "pdfRag":
            return "pdfRag";
        case "imageAnalyser":
            return "imageAnalyser";
        default:
            return "chat";
    }
}, {
        chat: "chat",
        coding: "coding",
        imageGen: "imageGen",
        pdf: "pdf",
        ppt: "ppt",
        search: "search",
        pdfRag: "pdfRag",
        imageAnalyser: "imageAnalyser"
});

workflow.addEdge("chat", "__end__");
workflow.addEdge("coding", "__end__");
workflow.addEdge("imageGen", "__end__");
workflow.addEdge("pdf", "__end__");
workflow.addEdge("ppt", "__end__");
workflow.addEdge("search", "chat");
workflow.addEdge("pdfRag", "__end__");
workflow.addEdge("imageAnalyser", "__end__");

export const graph = workflow.compile();
