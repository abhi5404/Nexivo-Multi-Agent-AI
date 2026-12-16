import { Annotation } from "@langchain/langgraph";

export const agentState = Annotation.Root({
    prompt: Annotation(),
    aiResponse: Annotation(),
    agent: Annotation(),
    conversationId: Annotation(),
    searchResults: Annotation(),
    searchContext: Annotation(),
    images: Annotation(),
    artifacts: Annotation(),
    userId: Annotation(),
    file: Annotation(),
    files: Annotation(),
    onToken: Annotation(),
    signal: Annotation(),
});