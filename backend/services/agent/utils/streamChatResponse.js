const getChunkText = (content) => {
    if (typeof content === "string") return content;
    if (!Array.isArray(content)) return "";
    return content
        .filter((part) => part?.type === "text" && typeof part.text === "string")
        .map((part) => part.text)
        .join("");
};

export const streamChatResponse = async (llm, messages, { onToken, signal } = {}) => {
    const stream = await llm.stream(messages, signal ? { signal } : {});
    let response = "";

    for await (const chunk of stream) {
        const text = getChunkText(chunk.content);
        if (text) {
            response += text;
            onToken?.(text);
        }
    }

    return response.trim();
};
