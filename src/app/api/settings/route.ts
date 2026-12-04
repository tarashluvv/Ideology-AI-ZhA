import { NextRequest, NextResponse } from "next/server";
import { getSettings, publicSettings, saveSettings, type AppSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSettings();
  return NextResponse.json({ settings: publicSettings(settings) });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const patch: Partial<AppSettings> = {};
  if (typeof body.defaultModel === "string" && body.defaultModel) patch.defaultModel = body.defaultModel;
  if (typeof body.temperature === "number") patch.temperature = Math.min(2, Math.max(0, body.temperature));
  if (typeof body.ragEnabled === "boolean") patch.ragEnabled = body.ragEnabled;
  if (typeof body.ragTopK === "number") patch.ragTopK = Math.min(12, Math.max(1, body.ragTopK));
  if (body.embeddingProvider === "local" || body.embeddingProvider === "remote") {
    patch.embeddingProvider = body.embeddingProvider;
  }
  if (typeof body.embeddingModel === "string") patch.embeddingModel = body.embeddingModel;
  if (typeof body.embeddingBaseUrl === "string") patch.embeddingBaseUrl = body.embeddingBaseUrl;
  if (typeof body.embeddingApiKey === "string") patch.embeddingApiKey = body.embeddingApiKey.trim();
  if (typeof body.defaultSystemPrompt === "string") patch.defaultSystemPrompt = body.defaultSystemPrompt;
  if (typeof body.ragInstructions === "string") patch.ragInstructions = body.ragInstructions;
  if (typeof body.appName === "string" && body.appName.trim()) patch.appName = body.appName.trim().slice(0, 40);
  if (body.language === "en" || body.language === "ru" || body.language === "kk") patch.language = body.language;

  const settings = await saveSettings(patch);
  return NextResponse.json({ settings: publicSettings(settings) });
}
