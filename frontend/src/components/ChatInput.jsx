import { LoaderCircle, Mic, Paperclip, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createConversation } from "../features/createConversation";
import sendMessage from "../features/sendMessage";
import {
  MessageSquare,
  Code2,
  Image,
  FileText,
  Presentation,
  Zap,
  Globe,
} from "lucide-react";
import {
  addConversation,
  selectConversation,
  setConvTitle,
} from "../redux/conversationSlice";
import { updateConversation } from "../features/updateConversations";
import {
  addMessage,
  removeMessage,
  setArtifacts,
  updateMessageContent,
} from "../redux/messageSlice";
import { generateConversationTitle } from "../features/conversationTitle";

function ChatInput({ onRequestStart, onRequestEnd }) {
  const dispatch = useDispatch();
  const selectedConversation = useSelector(
    (state) => state.conversation.selectedConversation,
  );
  const [prompt, setPrompt] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("auto");
  const [selectedFile, setSelectedFile] = useState(null);
  const [sendError, setSendError] = useState("");
  const fileInputRef = useRef(null);
  const activeConversationIdRef = useRef(selectedConversation?._id || null);
  const maxFileSize = 20 * 1024 * 1024;

  useEffect(() => {
    activeConversationIdRef.current = selectedConversation?._id || null;
  }, [selectedConversation?._id]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.type !== "application/pdf" && !file.type.startsWith("image/")) {
      setSendError("Choose an image or PDF file.");
      return;
    }
    if (file.size > maxFileSize) {
      setSendError("Files must be 20 MB or smaller.");
      return;
    }

    setSelectedFile(file);
    setSendError("");
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setSendError("");
  };

  const handleSendMessage = async (event) => {
    event?.preventDefault();
    const fileToSend = selectedFile;
    const content =
      prompt.trim() ||
      (fileToSend?.type === "application/pdf"
        ? "Summarize this PDF"
        : "Analyze this image");
    if ((!prompt.trim() && !fileToSend) || isSending) return;

    setIsSending(true);
    setSendError("");
    setSelectedFile(null);
    let assistantClientId = null;

    try {
      let conversation = selectedConversation;
      if (!conversation?._id) {
        conversation = await createConversation();
        dispatch(addConversation(conversation));
        dispatch(selectConversation(conversation));
        activeConversationIdRef.current = conversation._id;
      }
      onRequestStart?.(conversation._id);

      if (
        !conversation.title ||
        conversation.title === "New Conversation" ||
        conversation.title === "New Chat"
      ) {
        const title = generateConversationTitle(content);
        if (title) {
          try {
            const updatedConversation = await updateConversation({
              id: conversation._id,
              title,
            });
            dispatch(
              setConvTitle({
                conversationId: conversation._id,
                title: updatedConversation.title,
              }),
            );
            conversation = updatedConversation;
          } catch (error) {
            console.error("Failed to update conversation title:", error);
          }
        }
      }

      setPrompt("");
      dispatch(
        addMessage({
          conversationId: conversation._id,
          role: "user",
          content,
          file: fileToSend
            ? {
                name: fileToSend.name,
                type: fileToSend.type,
                size: fileToSend.size,
              }
            : undefined,
        }),
      );

      assistantClientId = `${conversation._id}-${Date.now()}`;
      let streamedResponse = "";
      dispatch(
        addMessage({
          conversationId: conversation._id,
          clientId: assistantClientId,
          role: "assistant",
          content: "",
        }),
      );
      const data = await sendMessage({
        prompt: content,
        conversationId: conversation._id,
        agent: selectedAgent,
        file: fileToSend,
      }, {
        onToken: (token) => {
          streamedResponse += token;
          dispatch(
            updateMessageContent({
              clientId: assistantClientId,
              content: streamedResponse,
            }),
          );
        },
      });
      console.log("AI response:", data?.response);
      dispatch(removeMessage(assistantClientId));
      if (data?.response && activeConversationIdRef.current === conversation._id) {
        dispatch(
          addMessage({
            conversationId: conversation._id,
            role: "assistant",
            content: data.response,
            images: data.images || [],
            artifacts: data.artifacts || [],
          }),
        );
        dispatch(setArtifacts(data.artifacts || []));
        console.log(data)
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      if (assistantClientId) dispatch(removeMessage(assistantClientId));
      setSendError(
        error.message || error.response?.data?.message || "Could not send the message. Please try again.",
      );
      setPrompt(content);
      setSelectedFile(fileToSend);
    } finally {
      setIsSending(false);
      onRequestEnd?.();
    }
  };

  const agents = [
    {
      id:"auto",
      icon:Zap,
      label:"Auto",
    },
    {
      id:"chat",
      icon:MessageSquare,
      label:"Chat",
    },
    {
      id : "coding",
      icon:Code2,
      label:"Coding",
    },
    {
      id:"image",
      icon:Image,
      label:"Image",
    },
    {
      id : "pdf",
      icon:FileText,
      label:"PDF",
    },
    {
      id:"ppt",
      icon:Presentation,
      label:"PPT",
    },
    {
      id:"search",
      icon:Globe,
      label:"Search",
    },
  ]

  return (
    <div className="app-composer-area w-full border-t border-white/[0.06] bg-[#0d0f14] px-4 pb-4 pt-3 dark:bg-transparent md:px-6">
      <form
        className="app-composer-card mx-auto flex max-w-3xl flex-col gap-2 rounded-2xl border border-white/[0.1] bg-[#171a21] px-3 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.16)] transition-colors focus-within:border-indigo-400/30"
        onSubmit={handleSendMessage}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload an image or PDF"
        />
        <div className="flex w-full gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {agents.map((agent) => {
            const Icon = agent.icon;
            const isActive = selectedAgent === agent.id;

            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedAgent(agent.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-all duration-150 ${
                  isActive
                    ? "border border-indigo-400/20 bg-gradient-to-r from-indigo-500/20 to-violet-600/20 text-white shadow-[0_4px_14px_rgba(99,102,241,0.12)]"
                    : "border border-transparent text-slate-500 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-slate-300"
                }`}
                title={`${agent.label} agent`}
              >
                <Icon
                  size={14}
                  className={isActive ? "text-indigo-300" : "text-slate-500"}
                />
                {agent.label}
              </button>
            );
          })}
        </div>
        {selectedFile && (
          <div className="flex max-w-full items-center gap-2 self-start rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300">
            {selectedFile.type === "application/pdf" ? (
              <FileText size={14} className="shrink-0 text-rose-300" />
            ) : (
              <Image size={14} className="shrink-0 text-indigo-300" />
            )}
            <span className="max-w-[220px] truncate">{selectedFile.name}</span>
            <span className="shrink-0 text-slate-500">
              {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
            </span>
            <button
              type="button"
              onClick={clearSelectedFile}
              disabled={isSending}
              className="ml-1 rounded p-0.5 text-slate-500 hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
              aria-label="Remove attached file"
              title="Remove file"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex w-full items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSending}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent bg-transparent text-slate-600 transition-all duration-150 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-slate-300"
          title="Attach file"
          aria-label="Attach file"
        >
          <Paperclip size={16} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent bg-transparent text-slate-600 transition-all duration-150 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-slate-300"
          title="Voice input"
          aria-label="Voice input"
        >
          <Mic size={16} strokeWidth={1.8} />
        </button>
        <input
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          disabled={isSending}
          placeholder="Ask anything..."
          aria-label="Message"
          className="min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-slate-200 outline-none placeholder:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={(!prompt.trim() && !selectedFile) || isSending}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-0 bg-indigo-500 text-white transition-colors duration-150 hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-slate-600 ${
            isSending ? "app-send-button is-sending" : ""
          }`}
          title={isSending ? "Sending message" : "Send message"}
          aria-label={isSending ? "Sending message" : "Send message"}
        >
          {isSending ? (
            <LoaderCircle
              size={16}
              strokeWidth={2}
              className="animate-spin motion-reduce:animate-none"
            />
          ) : (
            <Send size={16} strokeWidth={2} />
          )}
        </button>
        </div>
      </form>
      {sendError && (
        <p role="alert" className="mx-auto mt-2 max-w-3xl text-xs text-rose-300">
          {sendError}
        </p>
      )}
      <p className="mt-2 text-center text-[10px] text-slate-600">
        Nexivo can make mistakes. Check important information.
      </p>
    </div>
  );
}

export default ChatInput;
