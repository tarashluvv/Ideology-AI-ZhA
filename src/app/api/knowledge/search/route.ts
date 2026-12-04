import { NextRequest, NextResponse } from "next/server";
import { retrieve } from "@/lib/rag";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query) return NextResponse.json({ error: "query is required" }, { status: 400 });
  const results = await retrieve(query, {
    docIds: Array.isArray(body.docIds) ? body.docIds : undefined,
    topK: typeof body.topK === "number" ? Math.min(20, Math.max(1, body.topK)) : 6,
    minScore: typeof body.minScore === "number" ? body.minScore : 0.05,
  });
  return NextResponse.json({ results });
}
