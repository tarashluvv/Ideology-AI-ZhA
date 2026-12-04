import { NextRequest, NextResponse } from "next/server";
import { readJson } from "@/lib/db";
import { toJsonl } from "@/lib/training";
import type { Dataset } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const datasets = await readJson<Dataset[]>("datasets", []);
  const dataset = datasets.find((d) => d.id === id);
  if (!dataset) return NextResponse.json({ error: "Dataset not found" }, { status: 404 });

  const filename = `${dataset.name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.jsonl`;
  return new NextResponse(toJsonl(dataset), {
    headers: {
      "Content-Type": "application/jsonl; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
