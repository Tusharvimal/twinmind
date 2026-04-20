"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getApiKey,
  setApiKey,
  clearApiKey,
  getLiveSuggestionsPrompt,
  setLiveSuggestionsPrompt,
  getChatPrompt,
  setChatPrompt,
  getLiveSuggestionsContextSeconds,
  setLiveSuggestionsContextSeconds,
  getChatContextSeconds,
  setChatContextSeconds,
} from "@/app/lib/settings";
import {
  DEFAULT_LIVE_SUGGESTIONS_PROMPT,
  DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS,
  DEFAULT_CHAT_DETAILED_PROMPT,
  DEFAULT_CHAT_CONTEXT_SECONDS,
} from "@/app/lib/prompts";

export default function SettingsPage() {
  const [key, setKey] = useState("");
  const [keySaved, setKeySaved] = useState(false);

  const [liveSuggPrompt, setLiveSuggPromptState] = useState(DEFAULT_LIVE_SUGGESTIONS_PROMPT);
  const [liveSuggPromptSaved, setLiveSuggPromptSaved] = useState(false);

  const [chatPrompt, setChatPromptState] = useState(DEFAULT_CHAT_DETAILED_PROMPT);
  const [chatPromptSaved, setChatPromptSaved] = useState(false);

  const [liveSuggCtx, setLiveSuggCtx] = useState(DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS);
  const [liveSuggCtxSaved, setLiveSuggCtxSaved] = useState(false);

  const [chatCtx, setChatCtx] = useState(DEFAULT_CHAT_CONTEXT_SECONDS);
  const [chatCtxSaved, setChatCtxSaved] = useState(false);

  useEffect(() => {
    const existingKey = getApiKey();
    if (existingKey) setKey(existingKey);

    const savedLiveSugg = getLiveSuggestionsPrompt();
    if (savedLiveSugg) setLiveSuggPromptState(savedLiveSugg);

    const savedChat = getChatPrompt();
    if (savedChat) setChatPromptState(savedChat);

    const savedLiveSuggCtx = getLiveSuggestionsContextSeconds();
    if (savedLiveSuggCtx !== null) setLiveSuggCtx(savedLiveSuggCtx);

    const savedChatCtx = getChatContextSeconds();
    if (savedChatCtx !== null) setChatCtx(savedChatCtx);
  }, []);

  function showSaved(setter: (v: boolean) => void) {
    setter(true);
    setTimeout(() => setter(false), 2000);
  }

  function handleSaveKey() {
    setApiKey(key.trim());
    showSaved(setKeySaved);
  }

  function handleClearKey() {
    clearApiKey();
    setKey("");
  }

  function handleSaveLiveSuggPrompt() {
    setLiveSuggestionsPrompt(liveSuggPrompt);
    showSaved(setLiveSuggPromptSaved);
  }

  function handleResetLiveSuggPrompt() {
    setLiveSuggPromptState(DEFAULT_LIVE_SUGGESTIONS_PROMPT);
    setLiveSuggestionsPrompt(DEFAULT_LIVE_SUGGESTIONS_PROMPT);
    showSaved(setLiveSuggPromptSaved);
  }

  function handleSaveChatPrompt() {
    setChatPrompt(chatPrompt);
    showSaved(setChatPromptSaved);
  }

  function handleResetChatPrompt() {
    setChatPromptState(DEFAULT_CHAT_DETAILED_PROMPT);
    setChatPrompt(DEFAULT_CHAT_DETAILED_PROMPT);
    showSaved(setChatPromptSaved);
  }

  function handleSaveLiveSuggCtx() {
    setLiveSuggestionsContextSeconds(liveSuggCtx);
    showSaved(setLiveSuggCtxSaved);
  }

  function handleResetLiveSuggCtx() {
    setLiveSuggCtx(DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS);
    setLiveSuggestionsContextSeconds(DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS);
    showSaved(setLiveSuggCtxSaved);
  }

  function handleSaveChatCtx() {
    setChatContextSeconds(chatCtx);
    showSaved(setChatCtxSaved);
  }

  function handleResetChatCtx() {
    setChatCtx(DEFAULT_CHAT_CONTEXT_SECONDS);
    setChatContextSeconds(DEFAULT_CHAT_CONTEXT_SECONDS);
    showSaved(setChatCtxSaved);
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-semibold">Settings</h1>
          <Link href="/" className="text-sm text-neutral-400 hover:text-neutral-200">
            ← Back to app
          </Link>
        </div>

        {/* API Key section */}
        <section className="border border-neutral-800 rounded-lg p-6 mb-6">
          <h2 className="text-sm font-semibold mb-2">Groq API Key</h2>
          <p className="text-xs text-neutral-500 mb-4">
            Your key is stored locally in this browser. Get one at{" "}
            <a href="https://console.groq.com" target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">
              console.groq.com
            </a>.
          </p>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="gsk_..."
            className="w-full bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-sky-500"
          />
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={handleSaveKey}
              disabled={!key.trim()}
              className="bg-sky-500 hover:bg-sky-400 disabled:bg-neutral-800 disabled:text-neutral-600 text-white text-sm font-medium px-4 py-2 rounded-md transition"
            >
              Save
            </button>
            <button onClick={handleClearKey} className="text-sm text-neutral-400 hover:text-neutral-200 px-4 py-2">
              Clear
            </button>
            {keySaved && <span className="text-sm text-green-400">✓ Saved</span>}
          </div>
        </section>

        {/* Live Suggestions Prompt */}
        <section className="border border-neutral-800 rounded-lg p-6 mb-6">
          <h2 className="text-sm font-semibold mb-2">Live Suggestions Prompt</h2>
          <p className="text-xs text-neutral-500 mb-4">
            System prompt used to generate the 3 suggestion cards every time new transcript arrives.
          </p>
          <textarea
            value={liveSuggPrompt}
            onChange={(e) => setLiveSuggPromptState(e.target.value)}
            rows={10}
            className="w-full bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-sky-500"
          />
          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleSaveLiveSuggPrompt} className="bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-4 py-2 rounded-md transition">
              Save
            </button>
            <button onClick={handleResetLiveSuggPrompt} className="text-sm text-neutral-400 hover:text-neutral-200 px-4 py-2">
              Reset to default
            </button>
            {liveSuggPromptSaved && <span className="text-sm text-green-400">✓ Saved</span>}
          </div>
        </section>

        {/* Chat Prompt */}
        <section className="border border-neutral-800 rounded-lg p-6 mb-6">
          <h2 className="text-sm font-semibold mb-2">Chat Prompt (Detailed Answers)</h2>
          <p className="text-xs text-neutral-500 mb-4">
            System prompt for chat answers, used when a suggestion is clicked or a question is typed.
          </p>
          <textarea
            value={chatPrompt}
            onChange={(e) => setChatPromptState(e.target.value)}
            rows={10}
            className="w-full bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-xs font-mono text-neutral-200 focus:outline-none focus:border-sky-500"
          />
          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleSaveChatPrompt} className="bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-4 py-2 rounded-md transition">
              Save
            </button>
            <button onClick={handleResetChatPrompt} className="text-sm text-neutral-400 hover:text-neutral-200 px-4 py-2">
              Reset to default
            </button>
            {chatPromptSaved && <span className="text-sm text-green-400">✓ Saved</span>}
          </div>
        </section>

        {/* Live Suggestions Context Window */}
        <section className="border border-neutral-800 rounded-lg p-6 mb-6">
          <h2 className="text-sm font-semibold mb-2">Live Suggestions Context Window</h2>
          <p className="text-xs text-neutral-500 mb-4">
            How many seconds of recent transcript to send with each suggestion request. Default: {DEFAULT_LIVE_SUGGESTIONS_CONTEXT_SECONDS}s.
          </p>
          <input
            type="number"
            min={10}
            max={600}
            value={liveSuggCtx}
            onChange={(e) => setLiveSuggCtx(parseInt(e.target.value, 10) || 0)}
            className="w-32 bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-sky-500"
          />
          <span className="text-xs text-neutral-500 ml-2">seconds</span>
          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleSaveLiveSuggCtx} className="bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-4 py-2 rounded-md transition">
              Save
            </button>
            <button onClick={handleResetLiveSuggCtx} className="text-sm text-neutral-400 hover:text-neutral-200 px-4 py-2">
              Reset to default
            </button>
            {liveSuggCtxSaved && <span className="text-sm text-green-400">✓ Saved</span>}
          </div>
        </section>

        {/* Chat Context Window */}
        <section className="border border-neutral-800 rounded-lg p-6 mb-6">
          <h2 className="text-sm font-semibold mb-2">Chat Context Window</h2>
          <p className="text-xs text-neutral-500 mb-4">
            How many seconds of transcript to send with each chat message. Use <code className="bg-neutral-800 px-1 rounded">0</code> to send the full transcript. Default: {DEFAULT_CHAT_CONTEXT_SECONDS} (full transcript).
          </p>
          <input
            type="number"
            min={0}
            max={3600}
            value={chatCtx}
            onChange={(e) => setChatCtx(parseInt(e.target.value, 10) || 0)}
            className="w-32 bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2 text-sm text-neutral-200 focus:outline-none focus:border-sky-500"
          />
          <span className="text-xs text-neutral-500 ml-2">seconds (0 = full)</span>
          <div className="flex items-center gap-3 mt-4">
            <button onClick={handleSaveChatCtx} className="bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium px-4 py-2 rounded-md transition">
              Save
            </button>
            <button onClick={handleResetChatCtx} className="text-sm text-neutral-400 hover:text-neutral-200 px-4 py-2">
              Reset to default
            </button>
            {chatCtxSaved && <span className="text-sm text-green-400">✓ Saved</span>}
          </div>
        </section>
      </div>
    </main>
  );
}