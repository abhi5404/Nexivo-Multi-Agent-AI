import api from "../../utils/axios";

async function sendMessage(payload, { onToken } = {}) {
  const formData = new FormData();
  formData.append("prompt", payload.prompt);
  formData.append("conversationId", payload.conversationId);
  formData.append("agent", payload.agent);
  if (payload.file) {
    formData.append("file", payload.file);
  }

  const response = await fetch(`${api.defaults.baseURL}/api/agent/chat`, {
    method: "POST",
    credentials: "include",
    headers: { Accept: "text/event-stream" },
    signal: AbortSignal.timeout(120000),
    body: formData,
  });

  if (!response.ok) {
    let message = "Could not send the message. Please try again.";
    try {
      const error = await response.json();
      message = error.message || message;
    } catch {
      // Keep the generic message when the server does not return JSON.
    }
    throw new Error(message);
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result = null;

  const processEvent = (block) => {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!data) return;

    const event = JSON.parse(data);
    if (event.type === "token") {
      onToken?.(event.content || "");
    } else if (event.type === "complete") {
      result = event;
    } else if (event.type === "error") {
      throw new Error(event.message || "The response could not be completed.");
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";
      blocks.forEach(processEvent);
      if (done) break;
    }
    if (buffer.trim()) processEvent(buffer);
  } finally {
    reader.releaseLock();
  }

  if (!result) {
    throw new Error("The server ended the response before it was complete.");
  }
  return result;
}

export default sendMessage;