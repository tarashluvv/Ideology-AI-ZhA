import { NextRequest, NextResponse } from "next/server";
import { mutate, readJson } from "@/lib/db";
import type { TrainingJob } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const jobs = await readJson<TrainingJob[]>("jobs", []);
  const job = jobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json({ job });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await mutate<TrainingJob[]>("jobs", [], (all) => {
    const idx = all.findIndex((j) => j.id === id);
    if (idx >= 0) all.splice(idx, 1);
  });
  return NextResponse.json({ ok: true });
}
