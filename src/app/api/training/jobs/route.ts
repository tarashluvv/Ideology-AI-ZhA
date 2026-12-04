import { NextRequest, NextResponse } from "next/server";
import { mutate, readJson } from "@/lib/db";
import { DEFAULT_TRAINING_CONFIG, startTrainingJob } from "@/lib/training";
import type { Dataset, TrainingConfig, TrainingJob } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET() {
  const jobs = await readJson<TrainingJob[]>("jobs", []);
  return NextResponse.json({ jobs: jobs.sort((a, b) => b.createdAt - a.createdAt) });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const datasetId = typeof body.datasetId === "string" ? body.datasetId : "";
  if (!datasetId) return NextResponse.json({ error: "datasetId is required." }, { status: 400 });

  const datasets = await readJson<Dataset[]>("datasets", []);
  const dataset = datasets.find((d) => d.id === datasetId);
  if (!dataset) return NextResponse.json({ error: "Dataset not found." }, { status: 404 });

  const incoming = (body.config ?? {}) as Partial<TrainingConfig>;
  const config: TrainingConfig = {
    ...DEFAULT_TRAINING_CONFIG,
    ...incoming,
    method: ["sft", "lora", "dpo"].includes(String(incoming.method)) ? (incoming.method as TrainingConfig["method"]) : "lora",
    epochs: Math.min(12, Math.max(1, Number(incoming.epochs) || DEFAULT_TRAINING_CONFIG.epochs)),
    batchSize: Math.min(64, Math.max(1, Number(incoming.batchSize) || DEFAULT_TRAINING_CONFIG.batchSize)),
    loraRank: Math.min(128, Math.max(1, Number(incoming.loraRank) || DEFAULT_TRAINING_CONFIG.loraRank)),
    learningRate: Number(incoming.learningRate) || DEFAULT_TRAINING_CONFIG.learningRate,
  };

  const now = Date.now();
  const job: TrainingJob = {
    id: uid("job"),
    name: typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 120) : `${dataset.name} run`,
    datasetId: dataset.id,
    datasetName: dataset.name,
    config,
    status: "queued",
    progress: 0,
    stage: "Queued",
    createdAt: now,
    logs: [],
  };

  await mutate<TrainingJob[]>("jobs", [], (all) => {
    all.unshift(job);
  });

  startTrainingJob(job.id);

  return NextResponse.json({ job }, { status: 201 });
}
