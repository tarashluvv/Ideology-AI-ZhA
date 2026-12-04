import { NextRequest, NextResponse } from "next/server";
import { ingestDocument, knowledgeStats } from "@/lib/rag";
import { stripHtml } from "@/lib/text";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const raw = typeof body.url === "string" ? body.url.trim() : "";
  if (!raw) return NextResponse.json({ error: "url is required" }, { status: 400 });

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return NextResponse.json({ error: "That is not a valid URL." }, { status: 400 });
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    return NextResponse.json({ error: "Only http and https URLs are supported." }, { status: 400 });
  }

  try {
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(20_000),
      headers: { "User-Agent": "ZhanaAIKnowledgeBot/0.1 (+local)" },
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`The page returned ${res.status}.`);

    const contentType = res.headers.get("content-type") ?? "";
    const rawBody = await res.text();
    const isHtml = contentType.includes("html") || /<html[\s>]/i.test(rawBody.slice(0, 500));
    const title =
      (isHtml ? rawBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() : undefined) ||
      url.hostname;
    const text = isHtml ? stripHtml(rawBody) : rawBody;

    if (text.trim().length < 40) throw new Error("No readable text found on that page.");

    const doc = await ingestDocument({
      name: title.slice(0, 200),
      text,
      type: isHtml ? "url/html" : contentType.split(";")[0] || "url",
      source: url.toString(),
    });
    const stats = await knowledgeStats();
    return NextResponse.json({ doc, stats }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not fetch that URL." },
      { status: 400 },
    );
  }
}

