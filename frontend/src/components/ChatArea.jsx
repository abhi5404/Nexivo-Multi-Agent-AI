import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import getMessages from "../features/getMessages";
import { setMessages, setArtifacts } from "../redux/messageSlice";
import Nav from "./Nav";
import MessageList from "./MessageList";
import ChatInput from "./ChatInput";
import { getArtifactsFromMessage } from "../features/artifactsFromMessage";

function ChatArea({ onToggleSidebar, onOpenArtifacts }) {
  const dispatch = useDispatch();
  const selectedConversation = useSelector(
    (state) => state.conversation.selectedConversation,
  );
  const [loadingConversationId, setLoadingConversationId] = useState(null);
  const [loadingHistoryConversationId, setLoadingHistoryConversationId] =
    useState(() => selectedConversation?._id || null);
  const messages = useSelector((state) => state.message.messages);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    let active = true;
    const conversationId = selectedConversation?._id;

    const loadMessages = async () => {
      if (!conversationId) {
        dispatch(setMessages([]));
        setLoadingHistoryConversationId(null);
        return;
      }

      dispatch(setMessages([]));
      dispatch(setArtifacts([]));
      setLoadingHistoryConversationId(conversationId);
      try {
        const loadedMessages = await getMessages(conversationId);
        if (active) {
          const localMessages = messagesRef.current.filter(
            (message) => message.conversationId === conversationId,
          );
          const mergedMessages = [...loadedMessages];

          for (const localMessage of localMessages) {
            const alreadyLoaded = mergedMessages.some(
              (message) =>
                message._id === localMessage._id ||
                (message.role === localMessage.role &&
                  message.content === localMessage.content),
            );
            if (!alreadyLoaded) {
              mergedMessages.push(localMessage);
            }
          }

          mergedMessages.sort(
            (left, right) =>
              new Date(left.createdAt || 0) - new Date(right.createdAt || 0),
          );
          dispatch(setMessages(mergedMessages));
          const latestArtifactMessage = [...mergedMessages]
            .reverse()
            .find((message) => getArtifactsFromMessage(message).length);
          dispatch(
            setArtifacts(
              latestArtifactMessage
                ? getArtifactsFromMessage(latestArtifactMessage)
                : [],
            ),
          );
        }
      } finally {
        if (active) {
          setLoadingHistoryConversationId(null);
        }
      }
    };

    loadMessages();

    return () => {
      active = false;
    };
  }, [dispatch, selectedConversation?._id]);

  return (
    <main className="app-chat-main flex min-w-0 flex-1 flex-col bg-transparent">
      <Nav
        onToggleSidebar={onToggleSidebar}
        onOpenArtifacts={onOpenArtifacts}
      />
      <MessageList
        isLoading={loadingConversationId === selectedConversation?._id}
        isLoadingHistory={
          loadingHistoryConversationId === selectedConversation?._id
        }
      />
      <ChatInput
        onRequestStart={setLoadingConversationId}
        onRequestEnd={() => setLoadingConversationId(null)}
      />
    </main>
  );
}

export default ChatArea;
