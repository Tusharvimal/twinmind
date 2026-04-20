"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMicRecorder } from "@/app/hooks/useMicRecorder";
import { getApiKey } from "@/app/lib/settings";
import type { TranscriptLine } from "@/app/page";

type Props = {
  lines: TranscriptLine[];
  setLines: React.Dispatch<React.SetStateAction<TranscriptLine[]>>;
  isRecording: boolean;
  setIsRecording: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function TranscriptPanel({
  lines,
  setLines,
  isRecording: isRecordingProp,
  setIsRecording,
}: Props) {
  const [transcribingCount, setTranscribingCount] = useState(0);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleChunk = useCallback(
    async (blob: Blob, chunkIndex: number) => {
      const apiKey = getApiKey();
      if (!apiKey) {
        setTranscribeError("No API key set. Open Settings to add one.");
        return;
      }

      setTranscribingCount((c) => c + 1);
      setTranscribeError(null);

      try {
        const formData = new FormData();
        formData.append("audio", blob, "chunk.webm");

        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "x-groq-api-key": apiKey },
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Transcription failed");

        const text = (data.text || "").trim();
        if (text.length > 0) {
          setLines((prev) => [
            ...prev,
            { text, timestamp: Date.now(), chunkIndex },
          ]);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setTranscribeError(message);
      } finally {
        setTranscribingCount((c) => c - 1);
      }
    },
    [setLines]
  );

  const { isRecording, chunkCount, error, start, stop } =
    useMicRecorder(handleChunk);

  useEffect(() => {
    setIsRecording(isRecording);
  }, [isRecording, setIsRecording]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  return (
    <section className="flex flex-col h-full min-h-0 border-r border-neutral-800">
      <header className="flex items-center justify-between px-4 py-3 border-b border-neutral-800">
        <h2 className="text-xs font-semibold tracking-wider text-neutral-400">
          1. MIC & TRANSCRIPT
        </h2>
        <span
          className={`text-xs ${
            isRecording ? "text-red-400" : "text-neutral-500"
          }`}
        >
          {isRecording ? "RECORDING" : "IDLE"}
        </span>
      </header>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={isRecording ? stop : start}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
              isRecording
                ? "bg-red-500 hover:bg-red-400"
                : "bg-sky-500 hover:bg-sky-400"
            }`}
            aria-label={isRecording ? "Stop recording" : "Start recording"}
          >
            {isRecording ? (
              <span className="w-3 h-3 bg-neutral-900 rounded-sm" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-900" />
            )}
          </button>
          <p className="text-sm text-neutral-400">
            {isRecording
              ? `Recording... ${chunkCount} chunk${chunkCount === 1 ? "" : "s"} captured`
              : "Click mic to start. Transcript appends every ~30s."}
          </p>
        </div>

        {transcribingCount > 0 && (
          <p className="text-xs text-sky-400 mb-2">
            Transcribing {transcribingCount} chunk
            {transcribingCount === 1 ? "" : "s"}...
          </p>
        )}

        {(error || transcribeError) && (
          <p className="text-sm text-red-400 mb-2">
            {error || transcribeError}
          </p>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 pb-4"
      >
        {lines.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center mt-20">
            No transcript yet — start the mic.
          </p>
        ) : (
          <div className="space-y-3">
            {lines.map((line) => (
              <div
                key={`${line.chunkIndex}-${line.timestamp}`}
                className="text-sm"
              >
                <span className="text-xs text-neutral-600 mr-2">
                  {new Date(line.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
                <span className="text-neutral-200">{line.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}