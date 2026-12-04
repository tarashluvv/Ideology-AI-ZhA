import { readJson, writeJson } from "./db";
import { isOpenRouterKey } from "./key-format";
import { normalizeLang, type Lang } from "./i18n";

export interface AppSettings {
  openrouterApiKey: string;
  defaultModel: string;
  temperature: number;
  ragEnabled: boolean;
  ragTopK: number;
  embeddingProvider: "local" | "remote";
  embeddingModel: string;
  embeddingBaseUrl: string;
  embeddingApiKey: string;
  defaultSystemPrompt: string;
  appName: string;
  /** Injected into every request when RAG is on. */
  ragInstructions: string;
  language: Lang;
}

export const DEFAULT_SYSTEM_PROMPT = `You are ZhanaAI, a thoughtful, high-signal AI assistant.

Guidelines:
- Be direct and specific. Prefer concrete examples over vague advice.
- Use Markdown: short paragraphs, bullet lists, and fenced code blocks with a language tag.
- When given reference material, ground your answer in it and cite sources as [1], [2] matching the provided list.
- If you are unsure, say what you would need to know rather than inventing details.
- Respond in the same language the user is using when possible.`;

export const DEFAULT_SETTINGS: AppSettings = {
  openrouterApiKey: "",
  defaultModel: "openai/gpt-4o-mini",
  temperature: 0.7,
  ragEnabled: true,
  ragTopK: 5,
  embeddingProvider: "local",
  embeddingModel: "text-embedding-3-small",
  embeddingBaseUrl: "https://api.openai.com/v1",
  embeddingApiKey: "",
  defaultSystemPrompt: DEFAULT_SYSTEM_PROMPT,
  appName: "ZhanaAI",
  ragInstructions:
    "Reference material retrieved from the user's knowledge base is provided below. Use it when relevant, cite it inline as [n], and say so when the material does not contain the answer.",
  language: "en",
};

export async function getSettings(): Promise<AppSettings> {
  const stored = await readJson<Partial<AppSettings>>("settings", {});
  const envKey = (process.env.OPENROUTER_API_KEY ?? "").trim();
  const merged = {
    ...DEFAULT_SETTINGS,
    ...stored,
  } as AppSettings;
  return {
    ...merged,
    appName: stored.appName && stored.appName !== "Aether" && stored.appName !== "ZhAI" ? stored.appName : (stored.appName === "ZhAI" || stored.appName === "Aether" ? "ZhanaAI" : merged.appName),
    language: normalizeLang(stored.language ?? merged.language),
    // The OpenRouter key lives only in the environment. A stray value in the
    // data file is ignored so the app can't drift into a half-configured state.
    openrouterApiKey: isOpenRouterKey(envKey) ? envKey : "",
  };
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const stored = await readJson<Partial<AppSettings>>("settings", {});
  const { openrouterApiKey: _storedKey, ...storedRest } = stored;
  const { openrouterApiKey: _patchKey, ...rest } = patch;
  const next: AppSettings = { ...DEFAULT_SETTINGS, ...storedRest, ...rest };
  const { openrouterApiKey: _omit, ...persisted } = next;
  await writeJson("settings", persisted);
  return {
    ...next,
    openrouterApiKey: (process.env.OPENROUTER_API_KEY ?? "").trim(),
  };
}

export { isOpenRouterKey, KEY_FORMAT_ERROR } from "./key-format";

export function maskKey(key: string) {
  if (!key) return "";
  if (key.length <= 12) return "••••••••";
  return `${key.slice(0, 6)}••••••••${key.slice(-4)}`;
}

export function publicSettings(s: AppSettings) {
  const { openrouterApiKey, embeddingApiKey, ...rest } = s;
  return {
    ...rest,
    hasOpenRouterKey: Boolean(openrouterApiKey),
    openrouterKeyHint: maskKey(openrouterApiKey),
    hasEmbeddingKey: Boolean(embeddingApiKey),
    embeddingKeyHint: maskKey(embeddingApiKey),
    usingEnvKey: isOpenRouterKey(process.env.OPENROUTER_API_KEY ?? ""),
  };
}

export type PublicSettings = ReturnType<typeof publicSettings>;
