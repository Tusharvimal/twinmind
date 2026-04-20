import { NextRequest } from "next/server";
import { chatCompletionStream, ChatMessage } from "@/app/lib/groq";
import {
  DEFAULT_CHAT_DETAILED_PROMPT,
  DEFAULT_CHAT_CONTEXT_SECONDS,
} from "@/app/lib/prompts";

type TranscriptLine = {
  text: string;
  timestamp: number;
};

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

type RequestBody = {
  userMessage: string;
  transcript: TranscriptLine[];
  history: ChatHistoryMessage[];
  fromSuggestion?: boolean;
  customPrompt?: string;
  contextSeconds?: number;
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-groq-api-key");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Missing API key. Set it in Settings." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = (await req.json()) as RequestBody;
    const {
      userMessage,
      transcript,
      history,
      fromSuggestion,
      customPrompt,
      contextSeconds,
    } = body;

    if (!userMessage || userMessage.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "No user message provided." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = customPrompt || DEFAULT_CHAT_DETAILED_PROMPT;
    const ctxSeconds = contextSeconds ?? DEFAULT_CHAT_CONTEXT_SECONDS;

    const transcriptLines = ctxSeconds === 0
      ? transcript
      : transcript.filter(
          (l) => l.timestamp >= Date.now() - ctxSeconds * 1000
        );

    const transcriptText = transcriptLines.length > 0
      ? transcriptLines.map((l) => l.text).join(" ")
      : "(no transcript available yet)";

    const userContent = fromSuggestion
      ? `[This question came from clicking a suggestion card]\n\n${userMessage}`
      : userMessage;

    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      {
        role: "system",
        content: `MEETING TRANSCRIPT SO FAR:\n${transcriptText}`,
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userContent },
    ];

    const stream = await chatCompletionStream(apiKey, messages, {
      temperature: 0.3,
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Chat error:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}