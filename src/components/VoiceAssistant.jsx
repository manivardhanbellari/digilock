import { Mic, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { usePreferences } from "../context/PreferencesContext";
import { useDocuments } from "../hooks/useDocuments";
import { parseCommand, replyText } from "../lib/commands";

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const speechLanguages = { en: "en-IN", hi: "hi-IN", te: "te-IN" };
const suggestions = {
  en: ["Show my passport", "What expires soon?", "Who accessed my documents?", "Turn on elder mode"],
  hi: ["मेरा पासपोर्ट दिखाओ", "क्या समाप्त होने वाला है?", "मेरे दस्तावेज़ किसने देखे?"],
  te: ["నా పాస్‌పోర్ట్ చూపించు", "ఏ పత్రాల గడువు ముగుస్తుంది?", "నా పత్రాలు ఎవరు చూశారు?"],
};

export default function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-indigo-600 text-white shadow-xl transition hover:bg-indigo-700" aria-label="Open voice assistant"><Mic size={24} /></button>
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
}

function Panel({ onClose }) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { setElderMode } = usePreferences();
  const { documents, loading, error } = useDocuments();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [reply, setReply] = useState("");
  const recognition = useRef(null);
  useEffect(() => () => recognition.current?.abort(), []);

  function runCommand(command) {
    if (!command.trim()) return;
    const result = parseCommand(command, documents);
    const message = replyText(result, language);
    setText(command);
    setReply(message);
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(message), { lang: speechLanguages[language] }));
    }
    if (result.elder !== undefined) setElderMode(result.elder);
    if (result.to) navigate(result.to);
  }

  function listen() {
    if (listening) return recognition.current.stop();
    const session = new Recognition();
    recognition.current = session;
    session.lang = speechLanguages[language];
    session.onresult = (event) => runCommand(event.results[0][0].transcript);
    session.onerror = (event) => event.error !== "aborted" && setReply(event.error === "not-allowed" ? "Please allow microphone access, or type your command." : "I couldn't hear that. Please try again.");
    session.onend = () => setListening(false);
    setReply("");
    setListening(true);
    session.start();
  }

  return (
    <div role="dialog" aria-label="Voice assistant" className="fixed bottom-24 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-4 text-white">
        <h3 className="text-lg font-semibold">How can I help?</h3>
        <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/15" aria-label="Close assistant"><X size={18} /></button>
      </div>
      <div className="space-y-3 p-5">
        {(reply || error) && <p role="status" className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800">{reply || error}</p>}
        <div className="flex flex-wrap gap-2">
          {(suggestions[language] || suggestions.en).map((item) => <button key={item} type="button" disabled={loading} onClick={() => runCommand(item)} className="rounded-full bg-indigo-50 px-3 py-2 text-left text-sm text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-200">{item}</button>)}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); runCommand(text); }} className="flex items-center gap-2 rounded-2xl border border-slate-200 p-2 dark:border-slate-700">
          <input value={text} onChange={(event) => setText(event.target.value)} aria-label="Command" placeholder="Type a command" className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none dark:text-white" />
          {Recognition && <button type="button" onClick={listen} disabled={loading} aria-label={listening ? "Stop listening" : "Speak"} className={`grid h-9 w-9 place-items-center rounded-full text-white ${listening ? "animate-pulse bg-red-500" : "bg-indigo-600"}`}><Mic size={16} /></button>}
          <button type="submit" disabled={loading} aria-label="Send command" className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500 text-white"><Send size={16} /></button>
        </form>
        <p className="text-xs text-slate-500 dark:text-slate-400">{Recognition ? "Your browser may send speech to its own online service to recognise it. Typed commands stay on this device." : "This browser can't recognise speech, so please type."}</p>
      </div>
    </div>
  );
}
