import { NextRequest, NextResponse } from "next/server";
import { listConversations, createConversation, summarize } from "@/lib/conversations";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const conversations = await listConversations();
  return NextResponse.json({ conversations: conversations.map(summarize) });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const settings = await getSettings();
  const conversation = await createConversation({
    model: typeof body.model === "string" && body.model ? body.model : settings.defaultModel,
    systemPrompt: typeof body.systemPrompt === "string" ? body.systemPrompt : settings.defaultSystemPrompt,
    temperature: typeof body.temperature === "number" ? body.temperature : settings.temperature,
    title: typeof body.title === "string" ? body.title : undefined,
    rag: { enabled: settings.ragEnabled, docIds: [], topK: settings.ragTopK },
  });
  return NextResponse.json({ conversation }, { status: 201 });
}
