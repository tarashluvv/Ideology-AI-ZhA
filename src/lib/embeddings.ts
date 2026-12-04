import { getSettings } from "./settings";
import { tokenize } from "./text";

export const EMBED_DIM = 384;

function hash32(input: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic, dependency-free local embedding: hashed bag of unigrams and
 * bigrams with sublinear term frequency, L2 normalized. Fast, offline, and good
 * enough for keyword-semantic retrieval over a personal knowledge base.
 */
export function embedLocal(text: string): number[] {
  const vec = new Array<number>(EMBED_DIM).fill(0);
  const tokens = tokenize(text);
  if (!tokens.length) return vec;

  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length; i++) {
    counts.set(tokens[i], (counts.get(tokens[i]) ?? 0) + 1);
    if (i > 0) {
      const bigram = `${tokens[i - 1]}_${tokens[i]}`;
      counts.set(bigram, (counts.get(bigram) ?? 0) + 0.65);
    }
  }

  for (const [term, count] of counts) {
    const h = hash32(term);
    const idx = h % EMBED_DIM;
    const sign = (h >>> 16) & 1 ? -1 : 1;
    vec[idx] += sign * (1 + Math.log(1 + count));
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < vec.length; i++) vec[i] /= norm;
  return vec;
}

export function cosine(a: number[], b: number[]) {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

async function embedRemote(texts: string[]): Promise<number[][]> {
  const settings = await getSettings();
  const base = settings.embeddingBaseUrl.replace(/\/+$/, "");
  const res = await fetch(`${base}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.embeddingApiKey}`,
    },
    body: JSON.stringify({ model: settings.embeddingModel, input: texts }),
  });
  if (!res.ok) throw new Error(`Embedding request failed (${res.status})`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data.map((d) => d.embedding);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  const settings = await getSettings();
  if (settings.embeddingProvider === "remote" && settings.embeddingApiKey) {
    try {
      return await embedRemote(texts);
    } catch {
      // Fall back to local embeddings so ingestion never hard-fails.
    }
  }
  return texts.map(embedLocal);
}

export async function embedOne(text: string): Promise<number[]> {
  const [vec] = await embedTexts([text]);
  return vec;
}
