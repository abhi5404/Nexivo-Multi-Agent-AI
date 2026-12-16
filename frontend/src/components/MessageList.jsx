import { Bot } from "lucide-react";
import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import MessageBubble from "./messageBubble";

function MessageList({ isLoading, isLoadingHistory }) {
  const selectedConversation = useSelector(
    (state) => state.conversation.selectedConversation,
  );
  const messages = useSelector((state) => state.message.messages);
  const scrollContainerRef = useRef(null);
  const contentRef = useRef(null);
  const shouldStickToBottomRef = useRef(true);
  const previousConversationRef = useRef(selectedConversation?._id);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const conversationId = selectedConversation?._id;
    const conversationChanged = previousConversationRef.current !== conversationId;
    previousConversationRef.current = conversationId;

    if (conversationChanged) {
      shouldStickToBottomRef.current = true;
    }
    if (!container || !shouldStickToBottomRef.current) return;

    const frame = window.requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: conversationChanged ? "auto" : "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [messages, isLoading, isLoadingHistory, selectedConversation?._id]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const content = contentRef.current;
    if (!container || !content || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (shouldStickToBottomRef.current) {
        container.scrollTop = container.scrollHeight;
      }
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [selectedConversation?._id]);

  return (
    <section
      ref={scrollContainerRef}
      onScroll={(event) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        shouldStickToBottomRef.current =
          scrollHeight - scrollTop - clientHeight < 96;
      }}
      className="app-message-list flex-1 overflow-y-auto px-6 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-live="polite"
    >
      <div ref={contentRef} className="app-message-content">
        {!selectedConversation ||
        (messages.length === 0 && !isLoading && !isLoadingHistory) ? (
          <div className="app-empty-state flex h-full flex-col items-center justify-center gap-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/15 bg-indigo-500/10 text-indigo-300 shadow-[0_0_24px_rgba(99,102,241,0.12)]">
              <Bot size={23} strokeWidth={1.7} />
            </div>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[20px] font-semibold tracking-tight text-slate-900 dark:text-slate-200">
                Nexivo
              </h2>
              <p className="text-[15px] font-semibold tracking-tight text-slate-700 dark:text-slate-400">
                How can I help you?
              </p>
              <p className="max-w-[260px] text-[13px] leading-relaxed text-slate-600">
                Ask me anything - code, ideas, explanations, or just a quick
                question.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {["Write a Netflix clone", "Explain Redis", "Build a dashboard"].map(
                (suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white/70 px-2 py-1.5 text-[12px] text-slate-700 transition-colors duration-150 hover:bg-white dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
                  >
                    {suggestion}
                  </button>
                ),
              )}
            </div>
          </div>
        ) : isLoadingHistory && messages.length === 0 ? (
          <div
            className="app-history-loading mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-8"
            role="status"
            aria-label="Loading conversation"
          >
            <span className="sr-only">Loading conversation</span>
            <div className="app-history-skeleton-row is-user">
              <span className="app-history-skeleton is-short" />
            </div>
            <div className="app-history-skeleton-row">
              <span className="app-history-skeleton is-long" />
            </div>
            <div className="app-history-skeleton-row is-user">
              <span className="app-history-skeleton is-medium" />
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-8">
            {messages.map((message, index) => (
              <MessageBubble
                key={
                  message._id ||
                  `${message.role}-${message.createdAt || "pending"}-${index}`
                }
                role={message.role}
                content={message.content}
                images={message.images || []}
                file={message.file}
              />
            ))}
            {isLoading && !messages.some(
  (message) => message.role === "assistant" && !message.content?.trim()
) && (
              <div
                className="app-thinking-row flex items-center gap-3"
                role="status"
                aria-label="Nexivo is responding"
              >
                <span className="chat-message-avatar app-thinking-avatar">
                  <Bot size={15} />
                </span>
                <span className="app-thinking-bubble" aria-hidden="true">
                  <span className="app-thinking-label">Nexivo is thinking</span>
                  <span className="app-thinking-indicator">
                    <i />
                    <i />
                    <i />
                  </span>
                </span>
                <span className="sr-only">Nexivo is responding</span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default MessageList;
