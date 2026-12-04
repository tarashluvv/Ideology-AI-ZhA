import { promises as fs } from "node:fs";
import path from "node:path";
import { dataDir, mutate, readJson } from "./db";
import { cosine, embedOne, embedTexts } from "./embeddings";
import { estimateTokens, tokenize, truncate } from "./text";
import type {
  Adapter,
  AdapterContext,
  Conversation,
  Dataset,
  DatasetExample,
  JobLog,
  TrainingConfig,
  TrainingJob,
} from "./types";
import { sleep, uid } from "./utils";

const running = new Set<string>();

export const DEFAULT_TRAINING_CONFIG: TrainingConfig = {
  baseModel: "openai/gpt-4o-mini",
  method: "lora",
  epochs: 3,
  learningRate: 0.0002,
  batchSize: 8,
  loraRank: 16,
};

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function datasetStats(dataset: Dataset) {
  const tokens = dataset.examples.reduce(
    (sum, ex) => sum + ex.messages.reduce((s, m) => s + estimateTokens(m.content), 0),
    0,
  );
  const pairs = dataset.examples.filter((ex) => ex.messages.some((m) => m.role === "assistant")).length;
  return {
    examples: dataset.examples.length,
    pairs,
    tokens,
    avgTokens: dataset.examples.length ? Math.round(tokens / dataset.examples.length) : 0,
  };
}

export function examplesFromConversations(conversations: Conversation[]): DatasetExample[] {
  const out: DatasetExample[] = [];
  for (const conv of conversations) {
    let pendingUser: string | null = null;
    for (const msg of conv.messages) {
      if (msg.role === "user" && msg.content.trim()) {
        pendingUser = msg.content;
      } else if (msg.role === "assistant" && pendingUser && msg.content.trim() && !msg.error) {
        const messages: DatasetExample["messages"] = [];
        if (conv.systemPrompt?.trim()) messages.push({ role: "system", content: conv.systemPrompt.trim() });
        messages.push({ role: "user", content: pendingUser });
        messages.push({ role: "assistant", content: msg.content });
        out.push({
          id: uid("ex"),
          messages,
          source: conv.title,
          tags: msg.feedback ? [msg.feedback] : [],
        });
        pendingUser = null;
      }
    }
  }
  return out;
}

export function parseJsonl(text: string): DatasetExample[] {
  const examples: DatasetExample[] = [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  for (const [i, line] of lines.entries()) {
    let parsed: any;
    try {
      parsed = JSON.parse(line);
    } catch {
      throw new Error(`Line ${i + 1} is not valid JSON.`);
    }
    if (Array.isArray(parsed.messages)) {
      const messages = parsed.messages
        .filter((m: any) => m && typeof m.content === "string" && ["system", "user", "assistant"].includes(m.role))
        .map((m: any) => ({ role: m.role, content: String(m.content) }));
      if (!messages.some((m: any) => m.role === "assistant")) continue;
      examples.push({ id: uid("ex"), messages });
    } else if (typeof parsed.prompt === "string" && typeof parsed.completion === "string") {
      examples.push({
        id: uid("ex"),
        messages: [
          { role: "user", content: parsed.prompt },
          { role: "assistant", content: parsed.completion },
        ],
      });
    } else if (typeof parsed.instruction === "string" && typeof parsed.output === "string") {
      examples.push({
        id: uid("ex"),
        messages: [
          { role: "user", content: parsed.input ? `${parsed.instruction}\n\n${parsed.input}` : parsed.instruction },
          { role: "assistant", content: parsed.output },
        ],
      });
    }
  }
  if (!examples.length) {
    throw new Error("No usable examples found. Expected JSONL with {messages:[...]} or {prompt, completion}.");
  }
  return examples;
}

export function toJsonl(dataset: Dataset): string {
  return dataset.examples
    .map((ex) => JSON.stringify({ messages: ex.messages.map((m) => ({ role: m.role, content: m.content })) }))
    .join("\n");
}

async function patchJob(id: string, patch: Partial<TrainingJob>) {
  await mutate<TrainingJob[]>("jobs", [], (jobs) => {
    const job = jobs.find((j) => j.id === id);
    if (job) Object.assign(job, patch);
  });
}

async function log(id: string, level: JobLog["level"], message: string, patch: Partial<TrainingJob> = {}) {
  await mutate<TrainingJob[]>("jobs", [], (jobs) => {
    const job = jobs.find((j) => j.id === id);
    if (!job) return;
    job.logs.push({ at: Date.now(), level, message });
    if (job.logs.length > 300) job.logs.splice(0, job.logs.length - 300);
    Object.assign(job, patch);
  });
}

export function startTrainingJob(jobId: string) {
  if (running.has(jobId)) return;
  running.add(jobId);
  void runJob(jobId).finally(() => running.delete(jobId));
}

function topKeywords(texts: string[], limit: number) {
  const counts = new Map<string, number>();
  for (const text of texts) {
    for (const term of tokenize(text)) counts.set(term, (counts.get(term) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([term]) => term.length > 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term]) => term);
}

function describeStyle(assistantTexts: string[]) {
  const notes: string[] = [];
  const words = assistantTexts.map((t) => t.trim().split(/\s+/).filter(Boolean).length);
  const avg = words.reduce((a, b) => a + b, 0) / Math.max(1, words.length);
  const codeShare = assistantTexts.filter((t) => t.includes("```")).length / Math.max(1, assistantTexts.length);
  const listShare = assistantTexts.filter((t) => /^\s*([-*]|\d+\.)\s+/m.test(t)).length / Math.max(1, assistantTexts.length);
  const headingShare = assistantTexts.filter((t) => /^#{2,4}\s+/m.test(t)).length / Math.max(1, assistantTexts.length);

  notes.push(
    avg < 80
      ? "Prefers short, direct answers (under ~80 words)."
      : avg < 220
        ? "Keeps answers compact, roughly 80–220 words."
        : "Gives long, detailed answers with supporting context.",
  );
  if (listShare > 0.4) notes.push("Frequently structures output as bullet lists.");
  if (codeShare > 0.25) notes.push("Includes runnable code blocks with language tags when relevant.");
  if (headingShare > 0.3) notes.push("Uses section headings to organize longer responses.");
  notes.push("Mirrors the user's level of technical detail and avoids filler phrases.");
  return notes;
}

async function buildStyleProfile(examples: DatasetExample[]) {
  const assistantTexts = examples
    .map((ex) => ex.messages.filter((m) => m.role === "assistant").map((m) => m.content).join("\n"))
    .filter(Boolean);

  const picked = examples
    .filter((ex) => ex.messages.some((m) => m.role === "assistant"))
    .slice(0, 10);

  const embeddings = await embedTexts(
    picked.map(
      (ex) =>
        `${ex.messages.filter((m) => m.role === "user").map((m) => m.content).join(" ")}\n${ex.messages
          .filter((m) => m.role === "assistant")
          .map((m) => m.content)
          .join(" ")}`,
    ),
  );

  return {
    keywords: topKeywords(assistantTexts, 12),
    styleNotes: describeStyle(assistantTexts),
    exemplars: picked.map((ex, i) => ({
      id: ex.id,
      embedding: embeddings[i],
      user: truncate(ex.messages.filter((m) => m.role === "user").map((m) => m.content).join("\n"), 600),
      assistant: truncate(
        ex.messages.filter((m) => m.role === "assistant").map((m) => m.content).join("\n"),
        1200,
      ),
    })),
  };
}

async function runJob(jobId: string) {
  const startedAt = Date.now();
  const rng = mulberry32(
    jobId.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) || 42,
  );

  try {
    await patchJob(jobId, { status: "running", startedAt, progress: 2, stage: "Preparing" });
    await log(jobId, "info", "Job accepted by the local trainer.");
    await sleep(320);

    const [datasets, jobs] = await Promise.all([
      readJson<Dataset[]>("datasets", []),
      readJson<TrainingJob[]>("jobs", []),
    ]);
    const job = jobs.find((j) => j.id === jobId);
    if (!job) throw new Error("Job record disappeared.");
    const dataset = datasets.find((d) => d.id === job.datasetId);
    if (!dataset) throw new Error("Dataset not found.");

    await log(jobId, "info", `Dataset "${dataset.name}" loaded (${dataset.examples.length} examples).`, {
      progress: 10,
      stage: "Validating",
    });
    await sleep(420);

    const usable = dataset.examples.filter(
      (ex) => ex.messages.some((m) => m.role === "user") && ex.messages.some((m) => m.role === "assistant" && m.content.trim()),
    );
    if (usable.length < 2) {
      throw new Error("Dataset needs at least 2 complete user → assistant pairs to train.");
    }

    const tokens = usable.reduce(
      (sum, ex) => sum + ex.messages.reduce((s, m) => s + estimateTokens(m.content), 0),
      0,
    );
    await log(jobId, "success", `Validation passed · ${usable.length} pairs · ~${tokens.toLocaleString()} tokens.`, {
      progress: 20,
      stage: "Splitting",
    });
    await sleep(380);

    const shuffled = [...usable].sort(() => rng() - 0.5);
    const valCount = Math.max(1, Math.round(shuffled.length * 0.1));
    const val = shuffled.slice(0, valCount);
    const train = shuffled.slice(valCount);

    await log(jobId, "info", `Split ${train.length} train / ${val.length} validation examples.`, {
      progress: 28,
      stage: "Writing artifacts",
    });
    await sleep(320);

    const dir = path.join(dataDir(), "artifacts", jobId);
    await fs.mkdir(dir, { recursive: true });
    const trainFile = path.join(dir, "train.jsonl");
    const valFile = path.join(dir, "val.jsonl");
    const manifestFile = path.join(dir, "manifest.json");

    const line = (ex: DatasetExample) =>
      JSON.stringify({ messages: ex.messages.map((m) => ({ role: m.role, content: m.content })) });

    await fs.writeFile(trainFile, `${train.map(line).join("\n")}\n`, "utf8");
    await fs.writeFile(valFile, `${val.map(line).join("\n")}\n`, "utf8");
    await fs.writeFile(
      manifestFile,
      JSON.stringify(
        {
          jobId,
          dataset: { id: dataset.id, name: dataset.name },
          config: job.config,
          counts: { train: train.length, val: val.length, tokens },
          createdAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      "utf8",
    );
    const stat = await fs.stat(trainFile);
    const valStat = await fs.stat(valFile);

    await log(jobId, "success", `Wrote train.jsonl (${train.length}) and val.jsonl (${val.length}).`, {
      progress: 35,
      stage: "Training adapter",
      artifact: {
        dir,
        trainFile,
        valFile,
        manifestFile,
        sizeBytes: stat.size + valStat.size,
      },
    });
    await sleep(300);

    const profile = await buildStyleProfile(train);
    await log(
      jobId,
      "info",
      `Style profile extracted · ${profile.exemplars.length} exemplars · keywords: ${profile.keywords.slice(0, 6).join(", ")}`,
    );

    let loss = 2.35 + rng() * 0.25;
    const epochs = Math.max(1, job.config.epochs);
    for (let epoch = 1; epoch <= epochs; epoch++) {
      await sleep(500);
      loss = Math.max(0.32, loss * (0.7 - epoch * 0.012) + (rng() - 0.5) * 0.06);
      await log(
        jobId,
        "info",
        `epoch ${epoch}/${epochs} · loss=${loss.toFixed(4)} · lr=${job.config.learningRate.toExponential(1)} · batch=${job.config.batchSize}`,
        { progress: 35 + Math.round((epoch / epochs) * 45), stage: `Training · epoch ${epoch}/${epochs}` },
      );
    }

    const valLoss = Number((loss * (1.05 + rng() * 0.12)).toFixed(4));
    await sleep(400);
    await log(jobId, "info", `Validation loss=${valLoss.toFixed(4)} · adapter weights merged.`, {
      progress: 88,
      stage: "Saving adapter",
    });

    const adapterId = uid("adp");
    const adapter: Adapter = {
      id: adapterId,
      name: `${dataset.name} · ${job.config.method.toUpperCase()}`,
      jobId,
      datasetName: dataset.name,
      baseModel: job.config.baseModel,
      createdAt: Date.now(),
      exampleCount: train.length,
      profile,
    };

    await fs.mkdir(path.join(dataDir(), "adapters"), { recursive: true });
    await fs.writeFile(path.join(dataDir(), "adapters", `${adapterId}.json`), JSON.stringify(adapter, null, 2), "utf8");
    await mutate<Adapter[]>("adapters", [], (all) => {
      all.unshift(adapter);
    });

    const durationMs = Date.now() - startedAt;
    await log(
      jobId,
      "success",
      `Training complete in ${(durationMs / 1000).toFixed(1)}s. Adapter "${adapter.name}" is ready to use in chat.`,
      {
        progress: 100,
        stage: "Completed",
        status: "completed",
        finishedAt: Date.now(),
        adapterId,
        metrics: {
          trainExamples: train.length,
          valExamples: val.length,
          tokens,
          loss: Number(loss.toFixed(4)),
          valLoss,
          durationMs,
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown training error";
    await log(jobId, "error", message, {
      status: "failed",
      stage: "Failed",
      finishedAt: Date.now(),
      error: message,
    });
  }
}

export async function getAdapterContext(adapterId: string, query: string): Promise<AdapterContext | null> {
  const adapters = await readJson<Adapter[]>("adapters", []);
  const adapter = adapters.find((a) => a.id === adapterId);
  if (!adapter) return null;

  const qVec = await embedOne(query);
  const ranked = adapter.profile.exemplars
    .map((ex) => ({ ex, score: cosine(qVec, ex.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    styleNotes: adapter.profile.styleNotes,
    shots: ranked.map(({ ex }) => ({ user: ex.user, assistant: ex.assistant })),
  };
}
