import {
  Coins,
  LogIn,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Pencil,
  PenSquare,
  Plus,
  Trash2,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import { createConversation } from "../features/createConversation";
import {
  addConversation,
  removeConversation,
  selectConversation,
  setConversations,
  setConvTitle,
} from "../redux/conversationSlice";
import { useEffect, useState } from "react";
import { getConversations } from "../features/getConversations";
import { auth } from "../../utils/firebase";
import BillingDrawer from "./billingDrawer";
import PanelResizeHandle from "./PanelResizeHandle";
import { deleteConversation, updateConversation } from "../features/updateConversations";

function SideBar({
  onLogin,
  onLogout,
  isDarkMode,
  onToggleTheme,
  collapsed,
  setCollapsed,
  width,
  artifactWidth,
  onResize,
}) {
  const dispatch = useDispatch();
  const { conversations, selectedConversation } = useSelector(
    (state) => state.conversation,
  );
  const { user } = useSelector((state) => state.user);
  const avatarUrl =
    user?.avatar ||
    user?.photoURL ||
    user?.picture ||
    auth.currentUser?.photoURL;
  const plan = user?.plan || "free";
  const credits = user?.credits ?? 0;
  const [imageErrorUrl, setImageErrorUrl] = useState(null);
  const [showBilling, setShowBilling] = useState(false);
  const [openConversationMenu, setOpenConversationMenu] = useState(null);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [conversationError, setConversationError] = useState("");
  const maxWidth =
    window.innerWidth <= 1023
      ? Math.min(480, window.innerWidth * 0.88)
      : Math.min(480, window.innerWidth - artifactWidth - 360);

  const closeOnSmallScreen = () => {
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setCollapsed(true);
    }
  };

  const handleCreateConversation = async () => {
    const data = await createConversation();
    dispatch(addConversation(data));
    dispatch(selectConversation(data));
    closeOnSmallScreen();
  };

  const handleRename = async (event) => {
    event.preventDefault();
    const title = renameTitle.trim();
    if (!renameTarget || !title) return;

    try {
      const updatedConversation = await updateConversation({
        id: renameTarget._id,
        title,
      });
      dispatch(
        setConvTitle({
          conversationId: renameTarget._id,
          title: updatedConversation.title,
        }),
      );
      setRenameTarget(null);
      setConversationError("");
    } catch (error) {
      console.error("Failed to rename conversation:", error);
      setConversationError(
        error.response?.data?.message || "Could not rename this conversation.",
      );
    }
  };

  const handleDelete = async (conversation) => {
    const confirmed = window.confirm(
      `Delete "${conversation.title || "New Chat"}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      await deleteConversation(conversation._id);
      dispatch(removeConversation(conversation._id));
      setOpenConversationMenu(null);
      setConversationError("");
    } catch (error) {
      console.error("Failed to delete conversation:", error);
      setConversationError(
        error.response?.data?.message || "Could not delete this conversation.",
      );
    }
  };

  useEffect(() => {
    if (!user) {
      return;
    }

    const loadConversations = async () => {
      try {
        const data = await getConversations();
        dispatch(setConversations(data));
      } catch (error) {
        console.error("Failed to load conversations:", error);
        dispatch(setConversations([]));
      }
    };

    loadConversations();
  }, [dispatch, user]);

  if (collapsed) {
    return (
      <>
        <aside className="sidebar-rail app-sidebar-rail">
          <button
            type="button"
            title="Expand sidebar"
            aria-label="Expand sidebar"
            onClick={() => setCollapsed(false)}
            className="sidebar-icon-button"
          >
            <PanelRight size={16} />
          </button>
          <button
            type="button"
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            onClick={onToggleTheme}
            className="sidebar-icon-button"
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            title="New chat"
            aria-label="New chat"
            onClick={handleCreateConversation}
            className="sidebar-icon-button sidebar-new-chat"
          >
            <Plus size={17} />
          </button>
          <div className="sidebar-conversations">
            {conversations.map((conversation) => {
              const isActive = selectedConversation?._id === conversation?._id;

              return (
                <button
                  key={conversation._id}
                  type="button"
                  title={conversation.title || "New Chat"}
                  aria-label={conversation.title || "New Chat"}
                  onClick={() => {
                    dispatch(selectConversation(conversation));
                    closeOnSmallScreen();
                  }}
                  className={`sidebar-conversation-icon ${
                    isActive ? "is-active" : ""
                  }`}
                >
                  <MessageSquare size={14} strokeWidth={1.7} />
                </button>
              );
            })}
          </div>
          <div className="sidebar-account">
            {user ? (
              <>
                {avatarUrl && imageErrorUrl !== avatarUrl ? (
                  <img
                    key={avatarUrl}
                    src={avatarUrl}
                    alt={user.name || "User"}
                    title={user.name || "User"}
                    referrerPolicy="no-referrer"
                    className="sidebar-avatar"
                    onError={() => setImageErrorUrl(avatarUrl)}
                  />
                ) : (
                  <div
                    title={user.name || "User"}
                    className="sidebar-avatar sidebar-avatar-fallback"
                  >
                    <UserRound size={17} strokeWidth={1.8} />
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={`${credits} credits`}
                    aria-label={`${credits} credits`}
                    aria-expanded={showBilling}
                    aria-controls="billing-drawer"
                    onClick={() => setShowBilling(true)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border-0 bg-transparent text-yellow-600"
                  >
                    <Coins size={16} />
                  </button>
                  <button
                    type="button"
                    title="Logout"
                    aria-label="Logout"
                    onClick={onLogout}
                    className="sidebar-icon-button sidebar-logout"
                  >
                    <LogOut size={15} strokeWidth={1.8} />
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                title="Login"
                aria-label="Login"
                onClick={onLogin}
                className="sidebar-icon-button"
              >
                <LogIn size={16} strokeWidth={1.8} />
              </button>
            )}
          </div>
        </aside>
        <BillingDrawer
          open={showBilling}
          onClose={() => setShowBilling(false)}
        />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="Close sidebar"
        onClick={() => setCollapsed(true)}
      />
      <aside
        className="app-sidebar-expanded h-screen w-[270px] shrink-0 border-r border-white/[0.06] bg-[#0d0f14] dark:bg-transparent"
        style={{ "--sidebar-width": `${width}px` }}
      >
      <div className="flex flex-col h-full">
        <div className="app-panel-header flex h-14 shrink-0 items-center gap-2.5 border-b border-white/[0.06] px-4">
          <button
            type="button"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            onClick={() => setCollapsed(true)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border-none bg-transparent text-slate-500 transition-colors duration-150 hover:bg-white/[0.05] hover:text-slate-200"
          >
            <PanelLeft size={16} />
          </button>
          <span className="text-[16px] font-semibold text-slate-100 tracking-tight flex-1">
            Nexivo
          </span>
          <button
            type="button"
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            onClick={onToggleTheme}
            className="flex h-7 w-7 items-center justify-center rounded-lg border-none bg-transparent text-slate-500 transition-colors duration-150 hover:bg-white/[0.05] hover:text-slate-200"
          >
            {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            type="button"
            title="New chat"
            aria-label="New chat"
            onClick={handleCreateConversation}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-slate-500 transition-colors duration-150 hover:bg-white/[0.05] hover:text-slate-200"
          >
            <PenSquare size={14} />
          </button>
        </div>
        <div className="px-4 pt-5">
          <button
            className="group relative flex w-full items-center gap-3 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-3 text-left text-sm font-medium text-slate-200 shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition-all duration-200 hover:border-indigo-400/30 hover:bg-white/[0.07] hover:shadow-[0_10px_28px_rgba(79,70,229,0.12)]"
            onClick={handleCreateConversation}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300 ring-1 ring-inset ring-indigo-400/20 transition-colors duration-200 group-hover:bg-indigo-500/25">
              <Plus size={16} strokeWidth={2.2} />
            </span>
            <span className="flex flex-col">
              <span className="leading-5">New chat</span>
              <span className="text-[11px] font-normal text-slate-500 transition-colors duration-200 group-hover:text-slate-400">
                Start a fresh conversation
              </span>
            </span>
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col px-4 py-6">
          {conversations.length === 0 ? (
            <div className="px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-slate-600">
              No Recent Conversations
            </div>
          ) : (
            <>
              <div className="px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-slate-600">
                Recents
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {conversations.map((conversation) => {
                  const isActive = selectedConversation?._id === conversation?._id;

                  return (
                    <div
                      key={conversation._id}
                      className={`group relative mb-1 flex w-full items-center rounded-lg border transition-colors duration-200 ${
                        isActive
                          ? "border-indigo-400/15 bg-indigo-500/[0.08]"
                          : "border-transparent text-slate-400 hover:border-indigo-300/10 hover:bg-indigo-400/[0.07] hover:text-slate-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          dispatch(selectConversation(conversation));
                          setOpenConversationMenu(null);
                          closeOnSmallScreen();
                        }}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 border-0 bg-transparent px-3 py-2 text-left"
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-200 ${
                            isActive
                              ? "bg-indigo-400/15 text-indigo-300"
                              : "bg-white/[0.035] text-slate-600 group-hover:bg-indigo-400/15 group-hover:text-indigo-300"
                          }`}
                        >
                          <MessageSquare size={13} strokeWidth={1.7} />
                        </span>
                        <span
                          className={`truncate text-[13px] font-medium tracking-[-0.01em] ${
                            isActive ? "text-slate-100" : "text-slate-400"
                          }`}
                        >
                          {conversation.title || "New Chat"}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Options for ${conversation.title || "New Chat"}`}
                        aria-expanded={openConversationMenu === conversation._id}
                        onClick={() =>
                          setOpenConversationMenu((current) =>
                            current === conversation._id ? null : conversation._id,
                          )
                        }
                        className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-slate-500 opacity-0 transition-all hover:bg-white/[0.08] hover:text-slate-200 focus:opacity-100 group-hover:opacity-100"
                      >
                        <MoreHorizontal size={16} />
                      </button>
                      {openConversationMenu === conversation._id && (
                        <div className="absolute right-1 top-9 z-30 w-36 rounded-lg border border-white/[0.1] bg-[#171a21] p-1 shadow-xl">
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(conversation);
                              setRenameTitle(conversation.title || "");
                              setOpenConversationMenu(null);
                              setConversationError("");
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.06] hover:text-white"
                          >
                            <Pencil size={13} />
                            Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(conversation)}
                            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-rose-300 hover:bg-rose-400/10"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <div className="border-t border-white/[0.06] px-4 py-3">
          {user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {avatarUrl && imageErrorUrl !== avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user.name || "User"}
                    className="h-8 w-8 rounded-full object-cover"
                    onError={() => setImageErrorUrl(avatarUrl)}
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300">
                    <UserRound size={17} strokeWidth={1.8} />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-200">
                    {user.name || "User"}
                  </p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium capitalize tracking-wide text-indigo-300">
                {plan}
              </span>
              <button
                type="button"
                title={`${credits} credits`}
                aria-label={`${credits} credits`}
                aria-expanded={showBilling}
                aria-controls="billing-drawer"
                onClick={() => setShowBilling(true)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent text-yellow-600"
              >
                <Coins size={16} />
              </button>
              <button
                type="button"
                title="Logout"
                aria-label="Logout"
                onClick={onLogout}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.05] hover:text-red-300"
              >
                <LogOut size={15} strokeWidth={1.8} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05] hover:text-slate-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300">
                <LogIn size={16} strokeWidth={1.8} />
              </span>
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
      <PanelResizeHandle
        label="sidebar"
        edge="right"
        value={width}
        min={220}
        max={Math.max(220, maxWidth)}
        onResize={onResize}
      />
      </aside>
      <BillingDrawer
        open={showBilling}
        onClose={() => setShowBilling(false)}
      />
      {conversationError && !renameTarget && (
        <div role="alert" className="fixed bottom-4 left-4 z-[80] rounded-lg border border-rose-400/20 bg-[#171a21] px-3 py-2 text-xs text-rose-200 shadow-xl">
          {conversationError}
        </div>
      )}
      {renameTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-conversation-title"
            onSubmit={handleRename}
            className="w-full max-w-sm rounded-2xl border border-white/[0.1] bg-[#11141b] p-5 shadow-2xl"
          >
            <h2 id="rename-conversation-title" className="text-sm font-semibold text-slate-100">
              Rename conversation
            </h2>
            <input
              autoFocus
              maxLength={48}
              value={renameTitle}
              onChange={(event) => setRenameTitle(event.target.value)}
              aria-label="Conversation name"
              className="mt-4 w-full rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400/40"
            />
            {conversationError && (
              <p role="alert" className="mt-2 text-xs text-rose-300">
                {conversationError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRenameTarget(null);
                  setConversationError("");
                }}
                className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!renameTitle.trim()}
                className="rounded-lg bg-indigo-500 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-400 disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default SideBar;
