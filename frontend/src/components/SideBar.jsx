import {
  Coins,
  LogIn,
  LogOut,
  MessageSquare,
  PanelLeft,
  PanelRight,
  PenSquare,
  Plus,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import { createConversation } from "../features/createConversation";
import {
  addConversation,
  selectConversation,
  setConversations,
} from "../redux/conversationSlice";
import { useEffect, useState } from "react";
import { getConversations } from "../features/getConversations";
import { auth } from "../../utils/firebase";
import BillingDrawer from "./billingDrawer";
import PanelResizeHandle from "./PanelResizeHandle";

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
                    <button
                      key={conversation._id}
                      type="button"
                      onClick={() => {
                        dispatch(selectConversation(conversation));
                        closeOnSmallScreen();
                      }}
                      className={`group mb-1 flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors duration-200 ${
                        isActive
                          ? "border-indigo-400/15 bg-indigo-500/[0.08]"
                          : "border-transparent text-slate-400 hover:border-indigo-300/10 hover:bg-indigo-400/[0.07] hover:text-slate-200"
                      }`}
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
    </>
  );
}

export default SideBar;
