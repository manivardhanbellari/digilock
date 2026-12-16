import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../services/api";

// Reads "event: x\ndata: {...}\n\n" blocks from a fetch response body
async function readEvents(response, onEvent) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let end;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const event = block.match(/^event: (.+)$/m)?.[1];
      const data = block.match(/^data: (.*)$/m)?.[1];
      if (event && data) onEvent(event, JSON.parse(data));
    }
  }
}

/**
 * One assistant conversation: sends messages to POST /assistant/chat and
 * renders the streamed reply as it arrives.
 */
export function useAssistantChat({ onDone } = {}) {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const controller = useRef(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  useEffect(() => () => controller.current?.abort(), []);

  const updateLast = (change) =>
    setMessages((list) => [...list.slice(0, -1), { ...list.at(-1), ...change(list.at(-1)) }]);

  const send = useCallback(async (text) => {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setMessages((list) => [...list, { role: "user", text: message }, { role: "assistant", text: "", streaming: true, activity: [] }]);
    controller.current = new AbortController();
    try {
      const response = await fetch(`${api.defaults.baseURL}/assistant/chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": "DigiNest" },
        body: JSON.stringify({ message, conversationId: conversationId || undefined }),
        signal: controller.current.signal,
      });
      if (response.status === 401) window.dispatchEvent(new Event("session-ended"));
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Something went wrong. Please try again.");
      }
      let finished = false;
      await readEvents(response, (event, data) => {
        if (event === "start") updateLast(() => ({ engine: data.engine }));
        if (event === "activity") updateLast((last) => ({ activity: [...last.activity.filter((a) => a !== data.label), data.label] }));
        if (event === "delta") updateLast((last) => ({ text: last.text + data.text }));
        if (event === "error") updateLast(() => ({ streaming: false, error: data.error }));
        if (event === "done") {
          finished = true;
          setConversationId(data.conversationId);
          updateLast(() => ({ ...data, streaming: false }));
          onDoneRef.current?.(data);
        }
      });
      if (!finished) updateLast((last) => ({ streaming: false, error: last.error || "The answer stopped early. Please try again." }));
    } catch (error) {
      if (error.name === "AbortError") return;
      const offline = error instanceof TypeError;
      updateLast(() => ({ streaming: false, error: offline ? "Can't reach the server. Check your connection and try again." : error.message }));
    } finally {
      setBusy(false);
    }
  }, [busy, conversationId]);

  // Messages that never reach the server, such as switching elder mode
  const addLocal = useCallback((userText, reply) => {
    setMessages((list) => [...list, { role: "user", text: userText }, { role: "assistant", text: reply, engine: "device" }]);
  }, []);

  const open = useCallback(async (id) => {
    controller.current?.abort();
    setBusy(false);
    if (!id) {
      setConversationId(null);
      setMessages([]);
      return;
    }
    setLoading(true);
    try {
      const { conversation } = await api.get(`/assistant/conversations/${encodeURIComponent(id)}`);
      setConversationId(conversation.id);
      setMessages(conversation.messages);
    } catch (error) {
      setConversationId(null);
      setMessages([{ role: "assistant", text: "", error: error.message }]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, conversationId, busy, loading, send, addLocal, open };
}
