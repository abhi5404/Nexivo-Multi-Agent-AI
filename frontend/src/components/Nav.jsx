import { Code2, Menu, MessageSquare } from "lucide-react";
import { useSelector } from "react-redux";

function Nav({ onToggleSidebar, onOpenArtifacts }) {
  const selectedConversation = useSelector(
    (state) => state.conversation.selectedConversation,
  );
  const messages = useSelector((state) => state.message.messages);
  const artifacts = useSelector((state) => state.message.artifacts);

  return (
    <header className="app-topbar flex h-14 shrink-0 items-center gap-2.5 border-b border-white/[0.06] bg-[#0d0f14] px-4 dark:bg-transparent">
      <button
        type="button"
        onClick={onToggleSidebar}
        className="app-mobile-nav-button"
        aria-label="Toggle sidebar"
        title="Toggle sidebar"
      >
        <Menu size={18} />
      </button>
      {selectedConversation ? (
        <>
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10">
            <MessageSquare
              size={13}
              className="text-indigo-400"
              strokeWidth={2}
            />
          </div>
          <div className="text-[14px] font-semibold tracking-tight text-slate-100">
            {selectedConversation.title || "New Chat"}
          </div>
          <div className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-slate-600">
            {messages?.length || 0} Messages
          </div>
        </>
      ) : (
        <span className="text-sm font-semibold tracking-tight text-slate-100">
          Nexivo
        </span>
      )}
      <span className="flex-1" />
      {artifacts?.length > 0 && (
        <button
          type="button"
          onClick={onOpenArtifacts}
          className="app-mobile-artifact-button"
          aria-label="Open artifacts"
          title="Open artifacts"
        >
          <Code2 size={17} />
          <span>Artifacts</span>
        </button>
      )}
    </header>
  );
}

export default Nav;
