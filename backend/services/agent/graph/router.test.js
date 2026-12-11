import test from "node:test";
import assert from "node:assert/strict";
import { inferAgentFromPrompt, parseAgentIntent, router } from "./router.js";

test("parses each supported agent label from the intent response", () => {
    const expectedAgents = ["chat", "coding", "imageGen", "search", "pdf", "ppt"];
    for (const agent of expectedAgents) {
        assert.equal(parseAgentIntent(agent), agent);
    }
});

test("falls back to the intended agent for artifact and task requests", () => {
    assert.equal(inferAgentFromPrompt("make a pdf of it"), "pdf");
    assert.equal(inferAgentFromPrompt("make a ppt of it"), "ppt");
    assert.equal(inferAgentFromPrompt("generate a picture of a lighthouse"), "imageGen");
    assert.equal(inferAgentFromPrompt("search the latest weather"), "search");
    assert.equal(inferAgentFromPrompt("debug this Python function"), "coding");
    assert.equal(inferAgentFromPrompt("tell me a joke"), "chat");
});

test("an explicitly selected agent takes precedence over auto routing", async () => {
    const result = await router({ agent: "coding", prompt: "make a pdf of it" });

    assert.equal(result.agent, "coding");
});

test("uploaded PDFs route to PDF analysis even when another agent is selected", async () => {
    const result = await router({
        agent: "chat",
        prompt: "Summarize this",
        file: { mimetype: "application/pdf" },
    });

    assert.equal(result.agent, "pdfRag");
});

test("uploaded images route to image analysis even when another agent is selected", async () => {
    const result = await router({
        agent: "image",
        prompt: "Describe this",
        file: { mimetype: "image/png" },
    });

    assert.equal(result.agent, "imageAnalyser");
});
