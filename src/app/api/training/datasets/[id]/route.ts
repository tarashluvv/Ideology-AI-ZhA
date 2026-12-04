import { NextRequest, NextResponse } from "next/server";
import { mutate, readJson } from "@/lib/db";
import { datasetStats } from "@/lib/training";
import type { Dataset } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const datasets = await readJson<Dataset[]>("datasets", []);
  const dataset = datasets.find((d) => d.id === id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
  return NextResponse.json({ dataset, stats: datasetStats(dataset) });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const dataset = await mutate<Dataset[], Dataset | null>("datasets", [], (all) => {
    const found = all.find((d) => d.id === id);
    if (!found) return null;
    if (typeof body.name === "string" && body.name.trim()) found.name = body.name.trim().slice(0, 120);
    if (typeof body.description === "string") found.description = body.description.slice(0, 500);
    found.updatedAt = Date.now();
    return found;
  });
  if (!dataset) return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
  return NextResponse.json({ dataset, stats: datasetStats(dataset) });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await mutate<Dataset[]>("datasets", [], (all) => {
    const idx = all.findIndex((d) => d.id === id);
    if (idx >= 0) all.splice(idx, 1);
  });
  return NextResponse.json({ ok: true });
}
