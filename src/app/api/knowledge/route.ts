import { NextRequest, NextResponse } from "next/server";
import { ingestDocument, knowledgeStats, listDocs } from "@/lib/rag";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  const [docs, stats] = await Promise.all([listDocs(), knowledgeStats()]);
  return NextResponse.json({ docs, stats });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.text !== "string") {
    return NextResponse.json({ error: "Expected { name, text }" }, { status: 400 });
  }
  if (body.text.length > 6_000_000) {
    return NextResponse.json({ error: "Document is larger than 6 MB of text." }, { status: 413 });
  }
  try {
    const doc = await ingestDocument({
      name: String(body.name ?? "Untitled document").slice(0, 200),
      text: body.text,
      type: String(body.type ?? "text").slice(0, 80),
      source: String(body.source ?? "upload").slice(0, 500),
    });
    const stats = await knowledgeStats();
    return NextResponse.json({ doc, stats }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not ingest document" },
      { status: 400 },
    );
  }
}
