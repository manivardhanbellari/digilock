import { Cpu, Loader2, Lock, Mic, MicOff, RotateCcw, Send, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { usePreferences } from "../../context/PreferencesContext";
import { useLoad } from "../../hooks/useLoad";
import { parseCommand } from "../../lib/commands";
import { IconButton } from "../ui";
import AssistantCards from "./Cards";
import Markdown from "./Markdown";
import { useAssistantChat } from "./useAssistantChat";
import { useSpeech } from "./useSpeech";
import Photo from "../landing/Photo";

const ENGINE_LABEL = { claude: "Answered by Claude (AI)", local: "Answered on DigiNest's server", device: "Done on this device" };

function Chip({ children, onClick, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-left text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 disabled:opacity-50 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900">
      {children}
    </button>
  );
}

function AssistantMessage({ message, onNavigate, onRetry, last }) {
  return (
    <div className="max-w-[92%] space-y-1">
      {message.streaming && !message.text && (
        <div className="flex flex-wrap gap-1.5" aria-live="polite">
          {(message.activity.length ? message.activity : ["Thinking…"]).map((label) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Loader2 size={12} className="animate-spin" /> {label}
            </span>
          ))}
        </div>
      )}
      {message.text && (
        <div className="rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 dark:bg-slate-800 dark:text-slate-100">
          <Markdown text={message.text} onNavigate={onNavigate} />
          {message.streaming && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-indigo-500 align-middle" aria-hidden="true" />}
        </div>
      )}
      {message.error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
          <span className="flex-1">{message.error}</span>
          {last && onRetry && <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-semibold underline"><RotateCcw size={14} /> Try again</button>}
        </div>
      )}
      {!message.streaming && <AssistantCards cards={message.cards} actions={message.actions?.filter((a) => !a.auto)} onNavigate={onNavigate} />}
      {!message.streaming && (message.sources?.length > 0 || message.engine) && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {message.sources?.length > 0 && <span>Used: {message.sources.map((s) => s.title).join(", ")}</span>}
          {message.engine && <span className="inline-flex items-center gap-1">{message.engine === "claude" ? <Sparkles size={11} /> : <Cpu size={11} />}{ENGINE_LABEL[message.engine]}</span>}
        </p>
      )}
    </div>
  );
}

/**
 * The chat itself, used in the slide-over panel and on the /assistant page.
 * `loadId` opens a saved conversation; `onConversation` hears about new ones.
 */
export default function ChatView({ loadId = null, onConversation, onNavigate, autoFocus = true, compact = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { setElderMode } = usePreferences();
  const { data: status } = useLoad("/assistant/status");
  const [text, setText] = useState("");
  const input = useRef(null);
  const end = useRef(null);
  const speakRef = useRef(() => {});

  const onDone = useCallback((reply) => {
    onConversation?.(reply.conversationId);
    speakRef.current(reply.text);
    const auto = reply.actions?.find((a) => a.type === "navigate" && a.auto);
    if (auto) navigate(auto.to);
  }, [navigate, onConversation]);
  const chat = useAssistantChat({ onDone });
  const { open, conversationId } = chat;

  useEffect(() => {
    if ((loadId || null) !== conversationId) open(loadId);
    // Only when the requested conversation changes, not when a new chat gets its id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadId]);

  const submit = useCallback((value) => {
    const message = value.trim();
    if (!message) return;
    setText("");
    // Elder mode is a setting on this device, so it never needs the server
    const command = parseCommand(message, []);
    if (command.elder !== undefined) {
      setElderMode(command.elder);
      chat.addLocal(message, `Elder mode is now **${command.elder ? "on" : "off"}**.`);
      return;
    }
    chat.send(message);
  }, [chat, setElderMode]);

  const speech = useSpeech(language, { onInterim: setText, onFinal: submit });
  useEffect(() => {
    speakRef.current = speech.speak;
  }, [speech.speak]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [chat.messages]);
  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit(text);
    }
  };
  const lastUser = [...chat.messages].reverse().find((m) => m.role === "user");
  const last = chat.messages.at(-1);
  const engine = status?.engine;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite" aria-busy={chat.busy}>
        {chat.loading && <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading chat…</p>}
        {!chat.loading && chat.messages.length === 0 && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white"><Sparkles size={20} /></div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Hi {status?.name || user?.name?.split(" ")[0] || "there"}, how can I help?</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Ask about your documents, expiry dates, reminders, sharing, or what you need for a life event.</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {(status?.suggestions || ["What's expiring in the next 90 days?", "What do I need for a home loan?"]).map((item) => (
                  <Chip key={item} onClick={() => submit(item)} disabled={chat.busy}>{item}</Chip>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <div className="flex shrink-0" aria-hidden="true">
                {["woman-phone", "elders", "man-phone"].map((name, i) => (
                  <span key={name} className={`h-8 w-8 overflow-hidden rounded-full ring-2 ring-white dark:ring-slate-900 ${i ? "-ml-2.5" : ""}`}>
                    <Photo name={name} alt="" sizes="32px" position="50% 25%" />
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Families ask me what to bring for a passport, a home loan or school admission. Your answers stay private to you.</p>
            </div>
          </div>
        )}
        {chat.messages.map((message, index) =>
          message.role === "user" ? (
            <p key={index} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-sm text-white">{message.text}</p>
          ) : (
            <AssistantMessage key={index} message={message} onNavigate={onNavigate} last={index === chat.messages.length - 1} onRetry={lastUser && (() => chat.send(lastUser.text))} />
          ),
        )}
        {last?.role === "assistant" && !last.streaming && last.suggestions?.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Suggested replies">
            {last.suggestions.map((item) => <Chip key={item} onClick={() => submit(item)} disabled={chat.busy}>{item}</Chip>)}
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <form onSubmit={(event) => { event.preventDefault(); submit(text); }} className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950">
          <textarea
            ref={input}
            rows={1}
            value={text}
            maxLength={2000}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Message the assistant"
            placeholder={speech.listening ? "Listening…" : "Ask anything about your documents"}
            className="max-h-32 min-h-[2.25rem] min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-900 outline-none [field-sizing:content] placeholder:text-slate-400 dark:text-white"
          />
          {speech.canListen ? (
            <IconButton label={speech.listening ? "Stop listening" : "Speak"} onClick={speech.listen} disabled={chat.busy} tone={speech.listening ? "solidDanger" : "soft"} className={speech.listening ? "animate-pulse" : ""}>
              <Mic size={16} />
            </IconButton>
          ) : (
            <span className="grid h-9 w-9 place-items-center text-slate-300 dark:text-slate-600" title="Speech isn't supported in this browser"><MicOff size={16} aria-hidden="true" /></span>
          )}
          {speech.canSpeak && (
            <IconButton label={speech.voice ? "Turn off spoken replies" : "Read replies aloud"} onClick={speech.toggleVoice} aria-pressed={speech.voice}>
              {speech.voice ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </IconButton>
          )}
          <IconButton label="Send" type="submit" tone="primary" disabled={chat.busy || !text.trim()}><Send size={16} /></IconButton>
        </form>
        {speech.micError && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400" role="alert">{speech.micError}</p>}
        <p className={`mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400 ${compact ? "" : "sm:text-xs"}`}>
          <Lock size={12} className="mt-0.5 shrink-0" />
          <span>
            {engine === "claude"
              ? "AI on: questions and masked document details are sent to Anthropic's Claude. Full numbers never are."
              : "Answered on DigiNest's own server; nothing is sent to an AI service."}{" "}
            Chats are encrypted and you can delete them.{" "}
            <Link to="/settings" onClick={onNavigate} className="font-medium text-indigo-600 underline dark:text-indigo-300">
              {engine === "claude" ? "AI settings" : status?.aiAvailable ? "Turn on AI" : "Settings"}
            </Link>
          </span>
        </p>
      </div>
    </div>
  );
}
