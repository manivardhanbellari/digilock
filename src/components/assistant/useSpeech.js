import { useCallback, useEffect, useRef, useState } from "react";
import { plainText } from "./markdownText";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;
const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
const speechLanguages = { en: "en-IN", hi: "hi-IN", te: "te-IN" };
const micErrors = {
  "not-allowed": "Microphone access is blocked. Allow it in your browser, or type instead.",
  "service-not-allowed": "Speech recognition isn't available here. Please type instead.",
  "no-speech": "I didn't hear anything. Tap the microphone and try again.",
  "audio-capture": "No microphone was found. Please type instead.",
  network: "Speech recognition needs an internet connection. Please type instead.",
};

/** Voice input (browser speech recognition) and optional spoken replies. */
export function useSpeech(language, { onInterim, onFinal }) {
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const [voice, setVoice] = useState(() => localStorage.getItem("assistantVoice") === "on");
  const recognition = useRef(null);
  const handlers = useRef({ onInterim, onFinal });
  useEffect(() => {
    handlers.current = { onInterim, onFinal };
  }, [onInterim, onFinal]);

  useEffect(() => () => {
    recognition.current?.abort();
    if (canSpeak) window.speechSynthesis.cancel();
  }, []);

  const listen = useCallback(() => {
    if (!Recognition) return;
    if (recognition.current && listening) {
      recognition.current.stop();
      return;
    }
    const session = new Recognition();
    recognition.current = session;
    session.lang = speechLanguages[language] || "en-IN";
    session.interimResults = true;
    session.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      handlers.current.onInterim?.(result[0].transcript);
      if (result.isFinal) handlers.current.onFinal?.(result[0].transcript);
    };
    session.onerror = (event) => event.error !== "aborted" && setMicError(micErrors[event.error] || "I couldn't hear that. Please try again.");
    session.onend = () => setListening(false);
    setMicError("");
    try {
      session.start();
      setListening(true);
    } catch {
      setMicError("The microphone couldn't start. Please try again or type.");
    }
  }, [language, listening]);

  const toggleVoice = useCallback(() => {
    setVoice((current) => {
      localStorage.setItem("assistantVoice", current ? "off" : "on");
      if (current && canSpeak) window.speechSynthesis.cancel();
      return !current;
    });
  }, []);

  const speak = useCallback((text) => {
    if (!voice || !canSpeak || !text) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(plainText(text).slice(0, 600)), { lang: speechLanguages[language] || "en-IN" }));
  }, [voice, language]);

  return { canListen: Boolean(Recognition), canSpeak, listening, micError, listen, voice, toggleVoice, speak };
}
