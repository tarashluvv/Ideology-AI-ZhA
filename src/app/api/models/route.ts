import { NextRequest, NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { FALLBACK_MODELS, getModels } from "@/lib/openrouter";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSettings();
  const { models, live } = await getModels(settings.openrouterApiKey || undefined);
  return NextResponse.json({
    models: models.length ? models : FALLBACK_MODELS,
    live,
    hasKey: Boolean(settings.openrouterApiKey),
    defaultModel: settings.defaultModel,
  });
}
