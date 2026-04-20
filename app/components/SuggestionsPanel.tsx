"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getApiKey,
  getLiveSuggestionsPrompt,
  getLiveSuggestionsContextSeconds,
} from "@/app/lib/settings";
import { DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS } from "@/app/lib/prompts";
import type {
  TranscriptLine,
  Suggestion,
  Batch,
  SuggestionType,
} from "@/app/page";

type Props = {
  lines: TranscriptLine[];
  isRecording: boolean;
  onSuggestionClick: (text: string) => void;
  batches: Batch[];
  setBatches: React.Dispatch<React.SetStateAction<Batch[]>>;
};

const TYPE_LABELS: Record<SuggestionType, string> = {
  question: "QUESTION",
  talking_point: "TALKING POINT",
  answer: "ANSWER",
  fact_check: "FACT-CHECK",
  clarification: "CLARIFY",
};

const TYPE_COLORS: Record<SuggestionType, string> = {
  question: "text-sky-400",
  talking_point: "text-purple-400",
  answer: "text-amber-400",
  fact_check: "text-green-400",
  clarification: "text-pink-400",
};

export default function SuggestionsPanel({
  lines,
  isRecording,
  onSuggestionClick,
  batches,
  setBatches,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linesRef = useRef(lines);
  const batchesRef = useRef(batches);
  const inFlightRef = useRef(false);
  const lastProcessedLineCountRef = useRef(0);

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);
  useEffect(() => {
    batchesRef.current = batches;
  }, [batches]);

  const fetchSuggestions = useCallback(async () => {
    if (inFlightRef.current) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      setError("No API key set. Open Settings to add one.");
      return;
    }

    const ctxSeconds = getLiveSuggestionsContextSeconds() ?? DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS;
    const cutoff = Date.now() - ctxSeconds * 1000;
    const recentLines = linesRef.current.filter((l) => l.timestamp >= cutoff);

    if (recentLines.length === 0) {
      setError("No recent transcript to analyze yet.");
      return;
    }

    const recentTranscript = recentLines.map((l) => l.text).join(" ");
    const previousBatch = batchesRef.current[0]?.suggestions;

    inFlightRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-groq-api-key": apiKey,
        },
        body: JSON.stringify({
          recentTranscript,
          previousBatch,
          customPrompt: getLiveSuggestionsPrompt() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Suggestion fetch failed");

      const newBatch: Batch = {
        id: Date.now(),
        timestamp: Date.now(),
        suggestions: data.suggestions,
      };

      setBatches((prev) => [newBatch, ...prev]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    if (lines.length > lastProcessedLineCountRef.current) {
      lastProcessedLineCountRef.current = lines.length;
      fetchSuggestions();
    }
  }, [lines, isRecording, fetchSuggestions]);

  function handleManualRefresh() {
    fetchSuggestions();
  }

  function handleSuggestionClick(s: Suggestion) {
    onSuggestionClick(s.preview);
  }

  return (
    <section className="flex flex-col h-full min-h-0 border-r border-neutral-800">
      <header className="flex items-center justify-between px-4 py-3 border-b border-neutral-800">
        <h2 className="text-xs font-semibold tracking-wider text-neutral-400">
          2. LIVE SUGGESTIONS
        </h2>
        <span className="text-xs text-neutral-500">
          {batches.length} BATCH{batches.length === 1 ? "" : "ES"}
        </span>
      </header>

      <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-800">
        <button
          onClick={handleManualRefresh}
          disabled={loading}
          className="text-sm text-neutral-300 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 px-3 py-1.5 rounded-md transition"
        >
          {loading ? "Refreshing..." : "↻ Reload suggestions"}
        </button>
        <span className="text-xs text-neutral-500">
          {isRecording
            ? "auto-refresh on new transcript"
            : "auto-refresh paused"}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6">
        {error && <p className="text-sm text-red-400">{error}</p>}

        {batches.length === 0 && !error && (
          <p className="text-sm text-neutral-500 text-center mt-20">
            Suggestions appear here once recording starts.
          </p>
        )}

        {batches.map((batch, batchIndex) => (
          <div
            key={batch.id}
            className={batchIndex === 0 ? "" : "opacity-50"}
          >
            <p className="text-xs text-neutral-600 mb-2">
              Batch {batches.length - batchIndex} ·{" "}
              {new Date(batch.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </p>
            <div className="space-y-2">
              {batch.suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(s)}
                  className="w-full text-left bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-md p-3 transition"
                >
                  <div
                    className={`text-xs font-semibold mb-1 ${TYPE_COLORS[s.type]}`}
                  >
                    {TYPE_LABELS[s.type]}
                  </div>
                  <div className="text-sm text-neutral-200">{s.preview}</div>
                  {s.rationale && (
                    <div className="text-xs text-neutral-500 mt-1 italic">
                      {s.rationale}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}