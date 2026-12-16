import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
  name: "message",
  initialState: {
    messages: [],
    artifacts: [],
  },
  reducers: {
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    updateMessageContent: (state, action) => {
      const { clientId, content } = action.payload;
      const message = state.messages.find((item) => item.clientId === clientId);
      if (message) {
        message.content = content;
      }
    },
    removeMessage: (state, action) => {
      state.messages = state.messages.filter(
        (message) => message.clientId !== action.payload,
      );
    },
    setArtifacts: (state, action) => {
      state.artifacts = action.payload;
    }
  },
});

export const {
  addMessage,
  setMessages,
  setArtifacts,
  updateMessageContent,
  removeMessage,
} = messageSlice.actions;
export default messageSlice.reducer;