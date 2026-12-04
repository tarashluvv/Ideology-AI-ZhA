import { NextResponse } from "next/server";
import { readJson } from "@/lib/db";
import type { Adapter } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const adapters = await readJson<Adapter[]>("adapters", []);
  return NextResponse.json({
    adapters: adapters
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((a) => ({
        id: a.id,
        name: a.name,
        jobId: a.jobId,
        baseModel: a.baseModel,
        datasetName: a.datasetName,
        createdAt: a.createdAt,
        exampleCount: a.exampleCount,
        keywords: a.profile.keywords.slice(0, 8),
        styleNotes: a.profile.styleNotes,
      })),
  });
}
