import { readJson, mutate } from "./db";
import { cosine, embedOne, embedTexts } from "./embeddings";
import { chunkText, estimateTokens, tokenize, truncate } from "./text";
import type { Chunk, KnowledgeDoc, SourceRef } from "./types";
import { uid } from "./utils";

export async function listDocs() {
  const docs = await readJson<KnowledgeDoc[]>("docs", []);
  return docs.sort((a, b) => b.createdAt - a.createdAt);
}

export async function ingestDocument(input: {
  name: string;
  text: string;
  type?: string;
  source?: string;
}): Promise<KnowledgeDoc> {
  const text = input.text.trim();
  if (!text) throw new Error("Document is empty.");

  const pieces = chunkText(text);
  if (!pieces.length) throw new Error("Could not extract any text from this document.");

  const embeddings = await embedTexts(pieces);
  const docId = uid("doc");
  const now = Date.now();

  const doc: KnowledgeDoc = {
    id: docId,
    name: input.name || "Untitled document",
    source: input.source ?? "upload",
    type: input.type ?? "text",
    size: Buffer.byteLength(text, "utf8"),
    createdAt: now,
    status: "ready",
    chunkCount: pieces.length,
    tokens: estimateTokens(text),
    preview: truncate(text, 280),
  };

  const chunks: Chunk[] = pieces.map((piece, index) => ({
    id: uid("chk"),
    docId,
    docName: doc.name,
    index,
    text: piece,
    tokens: estimateTokens(piece),
    embedding: embeddings[index],
  }));

  await mutate<KnowledgeDoc[]>("docs", [], (docs) => {
    docs.unshift(doc);
  });
  await mutate<Chunk[]>("chunks", [], (all) => {
    all.push(...chunks);
  });

  return doc;
}

export async function deleteDocument(id: string) {
  await mutate<KnowledgeDoc[]>("docs", [], (docs) => {
    const idx = docs.findIndex((d) => d.id === id);
    if (idx >= 0) docs.splice(idx, 1);
  });
  await mutate<Chunk[]>("chunks", [], (all) => {
    for (let i = all.length - 1; i >= 0; i--) if (all[i].docId === id) all.splice(i, 1);
  });
}

export async function getDocChunks(id: string) {
  const all = await readJson<Chunk[]>("chunks", []);
  return all.filter((c) => c.docId === id).sort((a, b) => a.index - b.index);
}

export async function knowledgeStats() {
  const [docs, chunks] = await Promise.all([
    readJson<KnowledgeDoc[]>("docs", []),
    readJson<Chunk[]>("chunks", []),
  ]);
  return {
    docs: docs.length,
    chunks: chunks.length,
    tokens: docs.reduce((sum, d) => sum + d.tokens, 0),
    bytes: docs.reduce((sum, d) => sum + d.size, 0),
  };
}

/**
 * Hybrid retrieval: dense cosine similarity over local embeddings, blended with
 * BM25 lexical scoring so exact names and rare terms still rank highly.
 */
export async function retrieve(
  query: string,
  opts: { docIds?: string[]; topK?: number; minScore?: number } = {},
): Promise<SourceRef[]> {
  const { docIds, topK = 5, minScore = 0.08 } = opts;
  const all = await readJson<Chunk[]>("chunks", []);
  const pool = docIds?.length ? all.filter((c) => docIds.includes(c.docId)) : all;
  if (!pool.length) return [];

  const qVec = await embedOne(query);
  const qTokens = tokenize(query);
  const tokenized = pool.map((c) => tokenize(c.text));
  const avgLen = tokenized.reduce((s, t) => s + t.length, 0) / Math.max(1, tokenized.length);

  const df = new Map<string, number>();
  for (const tokens of tokenized) {
    for (const term of new Set(tokens)) df.set(term, (df.get(term) ?? 0) + 1);
  }

  const k1 = 1.5;
  const b = 0.75;
  const N = pool.length;

  const scored = pool.map((chunk, i) => {
    const tokens = tokenized[i];
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);

    let bm25 = 0;
    for (const term of qTokens) {
      const f = tf.get(term);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(term) ?? 0) + 0.5) / ((df.get(term) ?? 0) + 0.5));
      bm25 += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (tokens.length / Math.max(1, avgLen)))));
    }

    const cos = Math.max(0, cosine(qVec, chunk.embedding));
    return { chunk, cos, bm25 };
  });

  const maxBm25 = Math.max(1e-6, ...scored.map((s) => s.bm25));
  const ranked = scored
    .map((s) => ({
      chunk: s.chunk,
      score: 0.62 * s.cos + 0.38 * (s.bm25 / maxBm25),
    }))
    .filter((s) => s.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return ranked.map(({ chunk, score }) => ({
    chunkId: chunk.id,
    docId: chunk.docId,
    docName: chunk.docName,
    text: chunk.text,
    score: Number(score.toFixed(3)),
  }));
}

export function buildRagBlock(sources: SourceRef[], instructions: string) {
  const refs = sources
    .map((s, i) => `[${i + 1}] (${s.docName})\n${s.text}`)
    .join("\n\n---\n\n");
  return `${instructions}\n\n### Reference material\n${refs}`;
}
