"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import {
  getApiKey,
  getChatPrompt,
  getChatContextSeconds,
} from "@/app/lib/settings";
import type { TranscriptLine, ChatMessage } from "@/app/page";

type Props = {
  lines: TranscriptLine[];
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  registerSendToChat: (
    fn: (text: string, fromSuggestion: boolean) => void
  ) => void;
};

export default function ChatPanel({
  lines,
  messages,
  setMessages,
  registerSendToChat,
}: Props) {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const linesRef = useRef(lines);
  const messagesRef = useRef(messages);
  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string, fromSuggestion: boolean) => {
      const apiKey = getApiKey();
      if (!apiKey) {
        setError("No API key set. Open Settings to add one.");
        return;
      }

      const trimmed = text.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: Date.now(),
        role: "user",
        content: trimmed,
        fromSuggestion,
        timestamp: Date.now(),
      };

      const assistantMsg: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setStreaming(true);
      setError(null);

      try {
        const history = messagesRef.current
          .slice(-10)
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));

        const transcript = linesRef.current.map((l) => ({
          text: l.text,
          timestamp: l.timestamp,
        }));

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-groq-api-key": apiKey,
          },
          body: JSON.stringify({
            userMessage: trimmed,
            transcript,
            history,
            fromSuggestion,
            customPrompt: getChatPrompt() || undefined,
            contextSeconds: getChatContextSeconds() ?? undefined,
          })
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Chat failed (${res.status})`);
        }

        if (!res.body) throw new Error("No response body");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: m.content + chunk }
                : m
            )
          );
        }
      } catch (err) {
          const message = err instanceof Error ? err.message : "Unknown error";
          const isRateLimit = message.includes("429") || message.includes("rate_limit");
          const friendlyMessage = isRateLimit
            ? "Rate limit reached on Groq's free tier. Wait ~30 seconds and try again, or upgrade your Groq plan."
            : message;
          setError(friendlyMessage);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: `[${friendlyMessage}]` }
                : m
            )
          );
        } finally {
        setStreaming(false);
      }
    },
    [setMessages]
  );

  useEffect(() => {
    registerSendToChat(sendMessage);
  }, [registerSendToChat, sendMessage]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (streaming) return;
    sendMessage(input, false);
    setInput("");
  }

  return (
    <section className="flex flex-col h-full min-h-0">
      <header className="flex items-center justify-between px-4 py-3 border-b border-neutral-800">
        <h2 className="text-xs font-semibold tracking-wider text-neutral-400">
          3. CHAT (DETAILED ANSWERS)
        </h2>
        <span className="text-xs text-neutral-500">SESSION-ONLY</span>
      </header>

      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 && !error && (
          <p className="text-sm text-neutral-500 text-center mt-20">
            Click a suggestion or type a question below.
          </p>
        )}

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-sky-600 text-white"
                  : "bg-neutral-800 text-neutral-100"
              }`}
            >
              {m.fromSuggestion && (
                <div className="text-[10px] uppercase tracking-wider opacity-70 mb-1">
                  From suggestion
                </div>
              )}
              <div className="prose-chat">
                {m.content ? (
                  m.role === "assistant" ? (
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )
                ) : m.role === "assistant" && streaming ? (
                  "..."
                ) : (
                  ""
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-3 border-t border-neutral-800"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={streaming ? "Streaming..." : "Ask anything..."}
          disabled={streaming}
          className="flex-1 bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-500 focus:outline-none focus:border-sky-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="bg-sky-500 hover:bg-sky-400 disabled:bg-neutral-800 disabled:text-neutral-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
        >
          {streaming ? "..." : "Send"}
        </button>
      </form>
    </section>
  );
}