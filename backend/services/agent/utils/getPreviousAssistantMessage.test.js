import test from "node:test";
import assert from "node:assert/strict";
import { getPreviousAssistantMessage } from "./getPreviousAssistantMessage.js";

test("returns the assistant response referenced by the current request", () => {
    const messages = [
        { role: "user", content: "Write a short story" },
        { role: "assistant", content: "A story about a lighthouse." },
        { role: "user", content: "make a pdf of it" },
    ];

    assert.equal(
        getPreviousAssistantMessage(messages, "make a pdf of it"),
        "A story about a lighthouse.",
    );
});

test("does not use prior assistant content for a new topic", () => {
    const messages = [
        { role: "assistant", content: "A story about a lighthouse." },
        { role: "user", content: "make a pdf about volcanoes" },
    ];

    assert.equal(
        getPreviousAssistantMessage(messages, "make a pdf about volcanoes"),
        "",
    );
});
