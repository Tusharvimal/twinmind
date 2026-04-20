import { NextRequest, NextResponse } from "next/server";
import { chatCompletion, ChatMessage } from "@/app/lib/groq";
import { DEFAULT_LIVE_SUGGESTIONS_PROMPT } from "@/app/lib/prompts";

type Suggestion = {
  type: "question" | "talking_point" | "answer" | "fact_check" | "clarification";
  preview: string;
  rationale: string;
};

type RequestBody = {
  recentTranscript: string;
  previousBatch?: Suggestion[];
  customPrompt?: string;
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-groq-api-key");
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key. Set it in Settings." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as RequestBody;
    const { recentTranscript, previousBatch, customPrompt } = body;

    if (!recentTranscript || recentTranscript.trim().length === 0) {
      return NextResponse.json(
        { error: "No transcript provided." },
        { status: 400 }
      );
    }

    const systemPrompt = customPrompt || DEFAULT_LIVE_SUGGESTIONS_PROMPT;

    let userContent = `RECENT TRANSCRIPT:\n${recentTranscript}`;
    if (previousBatch && previousBatch.length > 0) {
      userContent += `\n\nPREVIOUS BATCH (do not repeat these themes):\n${JSON.stringify(
        previousBatch.map((s) => ({ type: s.type, preview: s.preview })),
        null,
        2
      )}`;
    }

    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ];

    const raw = await chatCompletion(apiKey, messages, {
      jsonMode: true,
      temperature: 0.6,
    });

    const parsed = parseSuggestions(raw);

    if (!parsed || parsed.length === 0) {
      return NextResponse.json(
        { error: "Failed to parse suggestions from model." },
        { status: 502 }
      );
    }

    return NextResponse.json({ suggestions: parsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Suggest error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function parseSuggestions(raw: string): Suggestion[] | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    const list = parsed.suggestions;

    if (!Array.isArray(list)) return null;

    return list
      .filter(
        (s) =>
          s &&
          typeof s.preview === "string" &&
          typeof s.type === "string"
      )
      .slice(0, 3)
      .map((s) => ({
        type: s.type,
        preview: s.preview,
        rationale: s.rationale || "",
      }));
  } catch {
    return null;
  }
}