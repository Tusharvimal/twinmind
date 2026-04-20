"use client";

import { useState, useRef, useCallback, useEffect } from "react";

const CHUNK_DURATION_MS = 30_000;

type OnChunkCallback = (chunk: Blob, chunkIndex: number) => void;

export function useMicRecorder(onChunk: OnChunkCallback) {
  const [isRecording, setIsRecording] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunkIndexRef = useRef(0);
  const isActiveRef = useRef(false);

  const startNewChunkRecorder = useCallback(() => {
    if (!streamRef.current || !isActiveRef.current) return;

    const recorder = new MediaRecorder(streamRef.current, {
      mimeType: "audio/webm",
    });

    const localChunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) localChunks.push(e.data);
    };

    recorder.onstop = () => {
      if (localChunks.length === 0) return;
      const blob = new Blob(localChunks, { type: "audio/webm" });
      const idx = chunkIndexRef.current;
      chunkIndexRef.current += 1;
      setChunkCount(chunkIndexRef.current);
      onChunk(blob, idx);

      if (isActiveRef.current) {
        startNewChunkRecorder();
      }
    };

    recorder.start();
    recorderRef.current = recorder;

    setTimeout(() => {
      if (recorder.state === "recording") {
        recorder.stop();
      }
    }, CHUNK_DURATION_MS);
  }, [onChunk]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      isActiveRef.current = true;
      chunkIndexRef.current = 0;
      setChunkCount(0);
      setIsRecording(true);
      startNewChunkRecorder();
    } catch (err) {
      setError("Microphone permission denied or unavailable.");
      console.error(err);
    }
  }, [startNewChunkRecorder]);

  const stop = useCallback(() => {
    isActiveRef.current = false;
    setIsRecording(false);

    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  return { isRecording, chunkCount, error, start, stop };
}