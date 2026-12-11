import api from "../../utils/axios";

async function sendMessage(payload) {
  try {
    const formData = new FormData();
    formData.append("prompt", payload.prompt);
    formData.append("conversationId", payload.conversationId);
    formData.append("agent", payload.agent);
    if (payload.file) {
      formData.append("file", payload.file);
    }

    const { data } = await api.post("/api/agent/chat", formData);
    return data;
  } catch (error) {
    console.error("Failed to send message:", error);
    throw error;
  }
}

export default sendMessage;