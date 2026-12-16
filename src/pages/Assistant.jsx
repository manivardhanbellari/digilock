import { History, MessageCirclePlus, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ChatView from "../components/assistant/ChatView";
import { Button, IconButton, PageHeader, SkeletonList, formatTime } from "../components/ui";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

export default function Assistant() {
  const [params, setParams] = useSearchParams();
  const selected = params.get("c");
  // Changes only when the person picks a chat or starts a new one, not when a new chat is saved
  const [chatKey, setChatKey] = useState(() => selected || "new-0");
  const { data, loading, error, reload } = useLoad("/assistant/conversations");
  const conversations = data?.conversations || [];

  const select = (id) => {
    setChatKey(id || `new-${Date.now()}`);
    setParams(id ? { c: id } : {});
  };
  const newChat = () => select(null);
  const onConversation = useCallback((id) => {
    if (params.get("c") !== id) setParams({ c: id }, { replace: true });
    reload();
  }, [params, setParams, reload]);

  const remove = async (conversation) => {
    const ok = await confirmAction({ title: "Delete this chat?", message: `"${conversation.title}" will be deleted for good.`, confirmLabel: "Delete", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete(`/assistant/conversations/${conversation.id}`);
      if (sessionStorage.getItem("assistantConversation") === conversation.id) sessionStorage.removeItem("assistantConversation");
      if (selected === conversation.id) newChat();
      reload();
      toast("Chat deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };
  const removeAll = async () => {
    const ok = await confirmAction({ title: "Delete all chats?", message: "Every conversation with the assistant will be deleted for good.", confirmLabel: "Delete all", tone: "danger" });
    if (!ok) return;
    try {
      await api.delete("/assistant/conversations");
      sessionStorage.removeItem("assistantConversation");
      newChat();
      reload();
      toast("All chats deleted");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Assistant" description="Ask about your documents, deadlines and what you need for life events." icon={Sparkles}>
        <Button tone="primary" onClick={newChat}><MessageCirclePlus size={16} /> New chat</Button>
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="order-2 rounded-2xl border border-slate-200/70 bg-white p-3 lg:order-1 dark:border-slate-800 dark:bg-slate-900" aria-label="Chat history">
          <div className="mb-2 flex items-center gap-2 px-1">
            <History size={16} className="text-slate-400" />
            <h2 className="flex-1 text-sm font-semibold text-slate-900 dark:text-white">Your chats</h2>
            {conversations.length > 0 && <button type="button" onClick={removeAll} className="text-xs font-medium text-red-600 hover:underline dark:text-red-400">Delete all</button>}
          </div>
          {loading && <SkeletonList rows={3} />}
          {error && <p className="px-1 text-sm text-red-600">{error}</p>}
          {!loading && !error && conversations.length === 0 && <p className="px-1 py-4 text-sm text-slate-500 dark:text-slate-400">No saved chats yet. Your conversations appear here, encrypted, until you delete them.</p>}
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
            {conversations.map((conversation) => (
              <li key={conversation.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => select(conversation.id)}
                  aria-current={selected === conversation.id ? "true" : undefined}
                  className={`min-w-0 flex-1 rounded-xl px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 ${selected === conversation.id ? "bg-indigo-50 dark:bg-indigo-500/15" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
                >
                  <span className={`block truncate text-sm font-medium ${selected === conversation.id ? "text-indigo-700 dark:text-indigo-200" : "text-slate-800 dark:text-slate-200"}`}>{conversation.title}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{formatTime(conversation.updatedAt)}</span>
                </button>
                <IconButton label={`Delete chat: ${conversation.title}`} onClick={() => remove(conversation)} className="opacity-70 hover:text-red-600 group-hover:opacity-100">
                  <Trash2 size={15} />
                </IconButton>
              </li>
            ))}
          </ul>
        </aside>

        <section className="order-1 flex h-[calc(100dvh-17rem)] min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm lg:order-2 dark:border-slate-800 dark:bg-slate-900" aria-label="Chat">
          <ChatView key={chatKey} loadId={selected} onConversation={onConversation} />
        </section>
      </div>
    </div>
  );
}
