import { NextRequest, NextResponse } from "next/server";
import { deleteConversation, getConversation, updateConversation } from "@/lib/conversations";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const conversation = await getConversation(id);
  if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  return NextResponse.json({ conversation });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") patch.title = body.title.slice(0, 120);
  if (typeof body.model === "string") patch.model = body.model;
  if (typeof body.temperature === "number") patch.temperature = Math.min(2, Math.max(0, body.temperature));
  if (typeof body.systemPrompt === "string") patch.systemPrompt = body.systemPrompt;
  if (typeof body.adapterId === "string" || body.adapterId === null) patch.adapterId = body.adapterId ?? undefined;
  if (typeof body.pinned === "boolean") patch.pinned = body.pinned;
  if (body.rag && typeof body.rag === "object") {
    patch.rag = {
      enabled: Boolean(body.rag.enabled),
      docIds: Array.isArray(body.rag.docIds) ? body.rag.docIds.filter((x: unknown) => typeof x === "string") : [],
      topK: typeof body.rag.topK === "number" ? Math.min(12, Math.max(1, body.rag.topK)) : 5,
    };
  }
  const conversation = await updateConversation(id, patch);
  if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  return NextResponse.json({ conversation });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await deleteConversation(id);
  return NextResponse.json({ ok: true });
}
