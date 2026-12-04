import { NextRequest, NextResponse } from "next/server";
import { setFeedback } from "@/lib/conversations";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const messageId = typeof body.messageId === "string" ? body.messageId : "";
  const feedback = body.feedback === "up" || body.feedback === "down" ? body.feedback : null;
  if (!messageId) return NextResponse.json({ error: "messageId is required" }, { status: 400 });
  await setFeedback(id, messageId, feedback);
  return NextResponse.json({ ok: true });
}
