import { Maximize2, MessageCirclePlus, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ChatView from "./assistant/ChatView";

const STORAGE_KEY = "assistantConversation";

// The assistant launcher shown on every app page, opening a slide-over chat
// (with voice input). The /assistant page has the full view with history.
export default function VoiceAssistant() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const launcher = useRef(null);
  const close = useCallback(() => {
    setOpen(false);
    launcher.current?.focus();
  }, []);

  if (pathname.startsWith("/assistant")) return null;
  return (
    <>
      <button
        ref={launcher}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={open ? "Close assistant" : "Open assistant"}
        className={`fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 px-4 text-white shadow-xl shadow-indigo-600/30 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/40 ${open ? "hidden sm:flex" : ""}`}
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
        <span className="hidden pr-1 text-sm font-semibold sm:inline">{open ? "Close" : "Ask DigiNest"}</span>
      </button>
      {open && <Panel onClose={close} />}
    </>
  );
}

function Panel({ onClose }) {
  const [conversationId, setConversationId] = useState(() => sessionStorage.getItem(STORAGE_KEY));
  const [loadId, setLoadId] = useState(conversationId);
  const panel = useRef(null);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const remember = useCallback((id) => {
    setConversationId(id);
    sessionStorage.setItem(STORAGE_KEY, id);
  }, []);
  const newChat = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setConversationId(null);
    setLoadId(`new-${Date.now()}`);
  };
  // Links inside the chat close the panel on small screens, where it covers the page
  const onNavigate = useCallback(() => {
    if (window.matchMedia("(max-width: 639px)").matches) onClose();
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[1px] animate-fade-in sm:bg-transparent sm:backdrop-blur-0" onClick={onClose} aria-hidden="true" />
      <section
        ref={panel}
        role="dialog"
        aria-modal="false"
        aria-label="DigiNest assistant"
        className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white shadow-2xl animate-drawer-in sm:inset-y-3 sm:left-auto sm:right-3 sm:w-[420px] sm:rounded-2xl sm:border sm:border-slate-200/70 dark:bg-slate-900 sm:dark:border-slate-800"
      >
        <header className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3 text-white">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><Sparkles size={18} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold leading-tight">Assistant</h2>
            <p className="truncate text-xs text-indigo-100">Answers from your own vault</p>
          </div>
          <button type="button" onClick={newChat} className="rounded-full p-2 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="New chat" title="New chat"><MessageCirclePlus size={18} /></button>
          <Link to={conversationId ? `/assistant?c=${conversationId}` : "/assistant"} onClick={onClose} className="rounded-full p-2 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Open full page with chat history" title="Open full page"><Maximize2 size={18} /></Link>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label="Close assistant"><X size={18} /></button>
        </header>
        <ChatView loadId={loadId?.startsWith("new-") ? null : loadId} key={loadId || "fresh"} onConversation={remember} onNavigate={onNavigate} compact />
      </section>
    </>
  );
}
