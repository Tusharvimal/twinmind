import { NextRequest, NextResponse } from "next/server";
import { transcribeAudio } from "@/app/lib/groq";

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-groq-api-key");
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing API key. Set it in Settings." },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio");

    if (!audioFile || !(audioFile instanceof Blob)) {
      return NextResponse.json(
        { error: "No audio file provided." },
        { status: 400 }
      );
    }

    const text = await transcribeAudio(apiKey, audioFile);
    return NextResponse.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Transcription error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}