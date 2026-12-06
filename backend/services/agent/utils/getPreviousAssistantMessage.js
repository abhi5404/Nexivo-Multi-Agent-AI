const referencesPreviousContent =
    /\b(it|this|that|these|those|above|previous|earlier|same|aforementioned)\b|\b(last|previous)\s+(answer|response|message|story|content)\b|\bwhat\s+you\s+(wrote|generated|said)\b/i;

export const getPreviousAssistantMessage = (messages, prompt) => {
    if (!Array.isArray(messages) || !referencesPreviousContent.test(String(prompt || ""))) {
        return "";
    }

    let currentUserIndex = messages.length;
    for (let index = messages.length - 1; index >= 0; index -= 1) {
        if (
            messages[index]?.role === "user" &&
            messages[index]?.content === prompt
        ) {
            currentUserIndex = index;
            break;
        }
    }

    for (let index = currentUserIndex - 1; index >= 0; index -= 1) {
        const message = messages[index];
        if (message?.role === "assistant" && typeof message.content === "string") {
            return message.content.trim();
        }
    }

    return "";
};
