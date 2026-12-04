export type ORContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface ORMessage {
  role: "system" | "user" | "assistant";
  content: string | ORContentPart[];
}

export interface ORModel {
  id: string;
  name: string;
  description?: string;
  context_length: number;
  pricing: { prompt: string; completion: string; image?: string; request?: string };
  architecture?: {
    input_modalities?: string[];
    output_modalities?: string[];
    modality?: string;
  };
  top_provider?: { max_completion_tokens?: number };
}

export type StreamEvent =
  | { type: "delta"; text: string }
  | { type: "reasoning"; text: string }
  | { type: "usage"; promptTokens: number; completionTokens: number; totalTokens: number; cost?: number }
  | { type: "error"; message: string };

const BASE = "https://openrouter.ai/api/v1";

export const FALLBACK_MODELS: ORModel[] = [
  {
    id: "openai/gpt-4o-mini",
    name: "OpenAI: GPT-4o mini",
    description: "Fast, inexpensive general-purpose model. A solid default.",
    context_length: 128000,
    pricing: { prompt: "0.00000015", completion: "0.0000006" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "openai/gpt-4o",
    name: "OpenAI: GPT-4o",
    description: "High-quality multimodal flagship from OpenAI.",
    context_length: 128000,
    pricing: { prompt: "0.0000025", completion: "0.00001" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Anthropic: Claude 3.5 Sonnet",
    description: "Strong reasoning and writing, excellent for long documents.",
    context_length: 200000,
    pricing: { prompt: "0.000003", completion: "0.000015" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "google/gemini-2.0-flash-001",
    name: "Google: Gemini 2.0 Flash",
    description: "Very fast multimodal model with a huge context window.",
    context_length: 1000000,
    pricing: { prompt: "0.0000001", completion: "0.0000004" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    name: "Meta: Llama 3.3 70B Instruct",
    description: "Open-weights model with strong general capability.",
    context_length: 131072,
    pricing: { prompt: "0.00000023", completion: "0.0000004" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "deepseek/deepseek-chat",
    name: "DeepSeek: DeepSeek V3",
    description: "Cost-effective chat model with solid coding ability.",
    context_length: 64000,
    pricing: { prompt: "0.00000014", completion: "0.00000028" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "mistralai/mistral-large",
    name: "Mistral: Mistral Large",
    description: "European flagship model, good multilingual performance.",
    context_length: 128000,
    pricing: { prompt: "0.000002", completion: "0.000006" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "qwen/qwen-2.5-72b-instruct",
    name: "Qwen: Qwen 2.5 72B Instruct",
    description: "Strong open model, particularly good at structured output.",
    context_length: 131072,
    pricing: { prompt: "0.00000035", completion: "0.0000004" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
];

let modelCache: { at: number; models: ORModel[]; live: boolean } | null = null;

export async function getModels(apiKey?: string): Promise<{ models: ORModel[]; live: boolean }> {
  if (modelCache && Date.now() - modelCache.at < 10 * 60_000) {
    return { models: modelCache.models, live: modelCache.live };
  }
  try {
    const res = await fetch(`${BASE}/models`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`models ${res.status}`);
    const json = (await res.json()) as { data: ORModel[] };
    const models = (json.data ?? []).filter((m) => m.id && m.pricing);
    modelCache = { at: Date.now(), models, live: true };
    return { models, live: true };
  } catch {
    modelCache = { at: Date.now(), models: FALLBACK_MODELS, live: false };
    return { models: FALLBACK_MODELS, live: false };
  }
}

export async function getKeyInfo(apiKey: string) {
  const res = await fetch(`${BASE}/key`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(res.status === 401 ? "Invalid API key" : `OpenRouter responded ${res.status}`);
  }
  return (await res.json()) as {
    data: { label: string; usage: number; limit: number | null; is_free_tier: boolean; rate_limit?: unknown };
  };
}

export async function* streamChat(opts: {
  apiKey: string;
  model: string;
  messages: ORMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}): AsyncGenerator<StreamEvent> {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.APP_URL ?? "http://localhost:3000",
      "X-Title": "ZhanaAI",
    },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens,
      stream: true,
      stream_options: { include_usage: true },
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    let message = `OpenRouter error ${res.status}`;
    try {
      const parsed = JSON.parse(detail) as { error?: { message?: string } };
      if (parsed.error?.message) message = parsed.error.message;
    } catch {
      if (detail) message = detail.slice(0, 400);
    }
    if (res.status === 401 || res.status === 403) {
      message = `OpenRouter rejected the API key (${message}). Add a valid sk-or-v1-… key in Settings → Model provider.`;
    }
    yield { type: "error", message };
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const handle = function* (payload: string): Generator<StreamEvent> {
    if (payload === "[DONE]") return;
    let json: any;
    try {
      json = JSON.parse(payload);
    } catch {
      return;
    }
    if (json.error?.message) {
      yield { type: "error", message: json.error.message };
      return;
    }
    const choice = json.choices?.[0];
    const delta = choice?.delta;
    if (delta?.content) {
      const text =
        typeof delta.content === "string"
          ? delta.content
          : Array.isArray(delta.content)
            ? delta.content.map((p: any) => p?.text ?? "").join("")
            : "";
      if (text) yield { type: "delta", text };
    }
    if (delta?.reasoning) yield { type: "reasoning", text: String(delta.reasoning) };
    if (json.usage) {
      yield {
        type: "usage",
        promptTokens: json.usage.prompt_tokens ?? 0,
        completionTokens: json.usage.completion_tokens ?? 0,
        totalTokens: json.usage.total_tokens ?? 0,
        cost: typeof json.usage.total_cost === "number" ? json.usage.total_cost : undefined,
      };
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\n\n/);
    buffer = events.pop() ?? "";
    for (const event of events) {
      for (const line of event.split("\n")) {
        if (!line.startsWith("data:")) continue;
        yield* handle(line.slice(5).trim());
      }
    }
  }
}
