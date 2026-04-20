const API_KEY_STORAGE_KEY = "twinmind_groq_api_key";
const LIVE_SUGGESTIONS_PROMPT_KEY = "twinmind_live_suggestions_prompt";
const CHAT_PROMPT_KEY = "twinmind_chat_prompt";
const LIVE_SUGGESTIONS_CONTEXT_KEY = "twinmind_live_suggestions_context_seconds";
const CHAT_CONTEXT_KEY = "twinmind_chat_context_seconds";

export function getApiKey(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function setApiKey(key: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

export function clearApiKey(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function getLiveSuggestionsPrompt(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(LIVE_SUGGESTIONS_PROMPT_KEY);
}

export function setLiveSuggestionsPrompt(value: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LIVE_SUGGESTIONS_PROMPT_KEY, value);
}

export function getChatPrompt(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CHAT_PROMPT_KEY);
}

export function setChatPrompt(value: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHAT_PROMPT_KEY, value);
}

export function getLiveSuggestionsContextSeconds(): number | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(LIVE_SUGGESTIONS_CONTEXT_KEY);
  if (raw === null) return null;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? null : parsed;
}

export function setLiveSuggestionsContextSeconds(value: number): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LIVE_SUGGESTIONS_CONTEXT_KEY, String(value));
}

export function getChatContextSeconds(): number | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(CHAT_CONTEXT_KEY);
  if (raw === null) return null;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? null : parsed;
}

export function setChatContextSeconds(value: number): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHAT_CONTEXT_KEY, String(value));
}