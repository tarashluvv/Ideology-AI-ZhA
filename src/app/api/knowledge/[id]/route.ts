import { NextRequest, NextResponse } from "next/server";
import { deleteDocument, getDocChunks, knowledgeStats } from "@/lib/rag";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const chunks = await getDocChunks(id);
  return NextResponse.json({ chunks });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await deleteDocument(id);
  const stats = await knowledgeStats();
  return NextResponse.json({ ok: true, stats });
}
