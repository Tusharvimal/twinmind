"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import TranscriptPanel from "./components/TranscriptPanel";
import SuggestionsPanel from "./components/SuggestionsPanel";
import ChatPanel from "./components/ChatPanel";

export type TranscriptLine = {
  text: string;
  timestamp: number;
  chunkIndex: number;
};

export type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  fromSuggestion?: boolean;
  timestamp: number;
};

export type SuggestionType =
  | "question"
  | "talking_point"
  | "answer"
  | "fact_check"
  | "clarification";

export type Suggestion = {
  type: SuggestionType;
  preview: string;
  rationale: string;
};

export type Batch = {
  id: number;
  timestamp: number;
  suggestions: Suggestion[];
};

export default function Home() {
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const sendToChatRef = useRef<((text: string, fromSuggestion: boolean) => void) | null>(null);

  const registerSendToChat = useCallback(
    (fn: (text: string, fromSuggestion: boolean) => void) => {
      sendToChatRef.current = fn;
    },
    []
  );

  const sendSuggestionToChat = useCallback((text: string) => {
    if (sendToChatRef.current) {
      sendToChatRef.current(text, true);
    }
  }, []);

  const exportSession = useCallback(() => {
    const sessionData = {
      exportedAt: new Date().toISOString(),
      transcript: lines.map((l) => ({
        chunkIndex: l.chunkIndex,
        timestamp: new Date(l.timestamp).toISOString(),
        text: l.text,
      })),
      suggestionBatches: batches
        .slice()
        .reverse()
        .map((b, i) => ({
          batchNumber: i + 1,
          timestamp: new Date(b.timestamp).toISOString(),
          suggestions: b.suggestions,
        })),
      chat: messages.map((m) => ({
        role: m.role,
        timestamp: new Date(m.timestamp).toISOString(),
        fromSuggestion: m.fromSuggestion || false,
        content: m.content,
      })),
    };

    const json = JSON.stringify(sessionData, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `twinmind-session-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [lines, batches, messages]);

  const hasSessionData = lines.length > 0 || batches.length > 0 || messages.length > 0;

  return (
    <main className="h-screen flex flex-col bg-neutral-950 text-neutral-100">
      <header className="flex items-center justify-between px-6 py-3 border-b border-neutral-800">
        <h1 className="text-sm font-semibold">
          TwinMind — Live Suggestions
        </h1>
        <nav className="flex items-center gap-4 text-xs text-neutral-500">
          <span>3-column layout · Transcript · Live Suggestions · Chat</span>
          <button
            onClick={exportSession}
            disabled={!hasSessionData}
            className="text-neutral-300 hover:text-white disabled:text-neutral-600 disabled:cursor-not-allowed border border-neutral-700 disabled:border-neutral-800 rounded-md px-3 py-1 transition"
          >
            Export
          </button>
          <Link
            href="/settings"
            className="text-neutral-300 hover:text-white border border-neutral-700 rounded-md px-3 py-1"
          >
            Settings
          </Link>
        </nav>
      </header>

      <div className="flex-1 grid grid-cols-3 overflow-hidden min-h-0">
        <TranscriptPanel
          lines={lines}
          setLines={setLines}
          isRecording={isRecording}
          setIsRecording={setIsRecording}
        />
        <SuggestionsPanel
          lines={lines}
          isRecording={isRecording}
          onSuggestionClick={sendSuggestionToChat}
          batches={batches}
          setBatches={setBatches}
        />
        <ChatPanel
          lines={lines}
          messages={messages}
          setMessages={setMessages}
          registerSendToChat={registerSendToChat}
        />
      </div>
    </main>
  );
}