import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { getKeyInfo } from "@/lib/openrouter";

export const dynamic = "force-dynamic";

export async function POST() {
  const settings = await getSettings();
  const key = settings.openrouterApiKey;

  if (!key) {
    return NextResponse.json(
      { ok: false, error: "OPENROUTER_API_KEY is not set. Add it to .env.local." },
      { status: 400 },
    );
  }

  try {
    const info = await getKeyInfo(key);
    return NextResponse.json({ ok: true, info: info.data });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Key check failed." },
      { status: 400 },
    );
  }
}
