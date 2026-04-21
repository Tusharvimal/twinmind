# TwinMind — Live Suggestions

A web app that listens to live audio and surfaces 3 context-aware suggestions in real time. Built for the TwinMind Full Stack / Prompt Engineer assignment.

**Live:** https://twinmind-gules.vercel.app · **Repo:** https://github.com/Tusharvimal/twinmind

---

## Setup

```bash
git clone https://github.com/Tusharvimal/twinmind
cd twinmind
npm install
npm run dev
```

Open `http://localhost:3000`, go to Settings, paste your Groq API key. No `.env` needed — the key is stored in `localStorage` and sent per-request via `x-groq-api-key` header.

---

## Stack

- **Next.js 15 App Router + TypeScript** — API routes colocated with the frontend, no separate backend
- **Groq** — Whisper Large V3 for transcription (~1s per 30s chunk), GPT-OSS 120B for suggestions and chat
- **Tailwind CSS** — three-column layout matching the reference prototype

---

## Architecture

State lives in `app/page.tsx`. Three columns, three concerns:

- **Transcript** — `MediaRecorder` stops and restarts every 30s (Approach B chunking). Each chunk hits `/api/transcribe` as a blob, returned text appends to the list.
- **Suggestions** — every new transcript chunk fires an event that calls `/api/suggest` with the last 90s of transcript. Returns exactly 3 typed suggestions. New batches stack at the top.
- **Chat** — clicking a suggestion or typing sends to `/api/chat` with full transcript context. History sliced to last 10 messages to bound tokens.

---

## Prompt Strategy

Suggestions use a five-type taxonomy: `question`, `talking_point`, `answer`, `fact_check`, `clarification`. The model picks types based on what the moment needs — if a question was just asked, surface an `answer`; if a contestable claim was made, surface a `fact_check`. This is what makes suggestions feel contextually aware rather than generic.

Key rules in the prompt:
- Preview must be useful on its own, not a teaser
- Never fabricate first-person claims or invent stats for the user
- Don't repeat themes from the previous batch
- On near-empty transcript, return generic opening questions only — no invented context
- Only use `clarification` for genuinely ambiguous terms, not words the speaker already used confidently

Chat prompt prioritizes brevity — 2-4 sentences by default. Adds knowledge beyond the transcript only when needed, prefixed with "Beyond the transcript:" so the user knows what's grounded vs. inferred.

**Context windows:** 90s for suggestions (tested 60s and 120s — 90s was the sweet spot), full transcript for chat.

---

## Tradeoffs

**30s chunking over continuous streaming** — simpler, more reliable. For suggestions operating on the last 90s of context, the lag is acceptable.

**Client-side API key** — no auth system, so the key lives in `localStorage`. Visible in devtools but acceptable given the assignment constraints.

**Chat history slice at 10** — keeps token usage bounded without losing conversational coherence.

**Suggestion repetition** — the prompt handles this reasonably well but isn't perfect in long single-topic conversations. A proper fix would track surfaced themes in state and pass them as an explicit blocklist to the prompt.

---

## Known Limitations

- Whisper hallucinates on near-silent audio. A post-transcription filter drops transcripts under 10 characters or consisting only of punctuation, which catches most cases without risking false positives on real speech.
- Mic only — no tab audio capture. Adding `getDisplayMedia({ audio: true })` would cover the other side of a call but is out of scope here.

---

## File Structure

```
app/
  page.tsx                  # Root state: transcript, suggestions, chat
  api/
    transcribe/route.ts     # Whisper Large V3
    suggest/route.ts        # Live suggestions
    chat/route.ts           # Chat responses
  components/
    TranscriptPanel.tsx
    SuggestionsPanel.tsx
    ChatPanel.tsx
  hooks/
    useMicRecorder.ts       # MediaRecorder logic
  lib/
    groq.ts                 # Groq API wrappers
    prompts.ts              # Default prompts and context window constants
    settings.ts             # Settings helpers
  settings/
    page.tsx                # Settings UI
```