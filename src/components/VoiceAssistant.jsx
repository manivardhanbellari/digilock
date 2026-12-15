import { Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { usePreferences } from "../context/PreferencesContext";
import { useDocuments } from "../hooks/useDocuments";
import { parseCommand, replyText } from "../lib/commands";
import { IconButton } from "./ui";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
const speechLanguages = { en: "en-IN", hi: "hi-IN", te: "te-IN" };
const suggestions = {
  en: ["Show my passport", "What expires soon?", "Who accessed my documents?", "Show my reminders", "Turn on elder mode"],
  hi: ["मेरा पासपोर्ट दिखाओ", "क्या समाप्त होने वाला है?", "मेरे दस्तावेज़ किसने देखे?", "मेरे रिमाइंडर दिखाओ"],
  te: ["నా పాస్‌పోర్ట్ చూపించు", "ఏ పత్రాల గడువు ముగుస్తుంది?", "నా పత్రాలు ఎవరు చూశారు?", "నా రిమైండర్లు చూపించు"],
};
const micErrors = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser, or type your command.",
  "service-not-allowed": "Speech recognition isn't available here. Please type your command.",
  "no-speech": "I didn't hear anything. Tap the microphone and try again.",
  "audio-capture": "No microphone was found. Please type your command.",
  network: "Speech recognition needs an internet connection. Please type your command.",
};

export default function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []); // stable, so the panel doesn't reset on re-render
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Close assistant" : "Open voice assistant"}
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 transition hover:scale-105 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/40"
      >
        {open ? <X size={24} /> : <Mic size={24} />}
      </button>
      {open && <Panel onClose={close} />}
    </>
  );
}

function Panel({ onClose }) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { setElderMode } = usePreferences();
  const { documents, loading } = useDocuments();
  const [text, setText] = useState("");
  const [heard, setHeard] = useState("");
  const [listening, setListening] = useState(false);
  const [reply, setReply] = useState("");
  const [voice, setVoice] = useState(() => localStorage.getItem("assistantVoice") !== "off");
  const recognition = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      recognition.current?.abort();
      if (canSpeak) window.speechSynthesis.cancel();
    };
  }, [onClose]);

  function toggleVoice() {
    const next = !voice;
    setVoice(next);
    localStorage.setItem("assistantVoice", next ? "on" : "off");
    if (!next && canSpeak) window.speechSynthesis.cancel();
  }

  function runCommand(command) {
    if (!command.trim()) return;
    const result = parseCommand(command, documents);
    const message = replyText(result, language);
    setHeard(command);
    setText("");
    setReply(message);
    if (voice && canSpeak) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(message), { lang: speechLanguages[language] || "en-IN" }));
    }
    if (result.elder !== undefined) setElderMode(result.elder);
    if (result.to) navigate(result.to);
  }

  function listen() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const session = new Recognition();
    recognition.current = session;
    session.lang = speechLanguages[language] || "en-IN";
    session.interimResults = true;
    session.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      setText(result[0].transcript);
      if (result.isFinal) runCommand(result[0].transcript);
    };
    session.onerror = (event) => event.error !== "aborted" && setReply(micErrors[event.error] || "I couldn't hear that. Please try again.");
    session.onend = () => setListening(false);
    setReply("");
    try {
      session.start();
      setListening(true);
    } catch {
      setReply("The microphone couldn't start. Please try again or type your command.");
    }
  }

  return (
    <div role="dialog" aria-label="Voice assistant" className="fixed bottom-24 right-4 z-50 flex max-h-[calc(100vh-8rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-2xl animate-page-in dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3.5 text-white">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><Sparkles size={18} /></div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-tight">Assistant</h3>
          <p className="text-xs text-indigo-100">{listening ? "Listening…" : "Speak or type a command"}</p>
        </div>
        {canSpeak && (
          <button type="button" onClick={toggleVoice} className="rounded-full p-2 hover:bg-white/15" aria-label={voice ? "Turn off spoken replies" : "Turn on spoken replies"} title={voice ? "Spoken replies on" : "Spoken replies off"}>
            {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        )}
        <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/15" aria-label="Close assistant"><X size={18} /></button>
      </div>

      <div className="space-y-3 overflow-y-auto p-4">
        {heard && <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-sm text-white">{heard}</p>}
        {reply ? (
          <p role="status" className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-slate-100 px-3.5 py-2 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-100">{reply}</p>
        ) : (
          !heard && <p className="text-sm text-slate-500 dark:text-slate-400">Try one of these:</p>
        )}
        <div className="flex flex-wrap gap-2">
          {(suggestions[language] || suggestions.en).map((item) => (
            <button key={item} type="button" disabled={loading} onClick={() => runCommand(item)} className="rounded-full bg-indigo-50 px-3 py-1.5 text-left text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:bg-indigo-950 dark:text-indigo-200 dark:hover:bg-indigo-900">
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <form onSubmit={(event) => { event.preventDefault(); runCommand(text); }} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950">
          <input ref={input} value={text} onChange={(event) => setText(event.target.value)} aria-label="Command" placeholder={listening ? "Listening…" : "Type a command"} className="min-w-0 flex-1 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white" />
          {Recognition ? (
            <IconButton label={listening ? "Stop listening" : "Speak"} onClick={listen} disabled={loading} tone={listening ? "solidDanger" : "soft"} className={listening ? "animate-pulse" : ""}>
              <Mic size={16} />
            </IconButton>
          ) : (
            <span className="grid h-9 w-9 place-items-center text-slate-300 dark:text-slate-600" title="Speech isn't supported in this browser"><MicOff size={16} aria-hidden="true" /></span>
          )}
          <IconButton label="Send command" type="submit" tone="primary" disabled={loading || !text.trim()}><Send size={16} /></IconButton>
        </form>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {Recognition ? "Your browser may send speech to its own online service to recognise it. Typed commands stay on this device." : "This browser can't recognise speech, so please type. Chrome and Edge support voice."}
        </p>
      </div>
    </div>
  );
}
