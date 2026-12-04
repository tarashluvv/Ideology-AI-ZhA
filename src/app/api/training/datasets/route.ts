import { NextRequest, NextResponse } from "next/server";
import { mutate, readJson } from "@/lib/db";
import { datasetStats, examplesFromConversations, parseJsonl } from "@/lib/training";
import type { Conversation, Dataset, DatasetExample } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const datasets = await readJson<Dataset[]>("datasets", []);
  return NextResponse.json({
    datasets: datasets
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        stats: datasetStats(d),
        preview: d.examples.slice(0, 3).map((ex) => {
          const user = ex.messages.find((m) => m.role === "user")?.content ?? "";
          const assistant = ex.messages.find((m) => m.role === "assistant")?.content ?? "";
          return { user: user.slice(0, 180), assistant: assistant.slice(0, 180) };
        }),
      })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 120) : "";
  if (!name) return NextResponse.json({ error: "Dataset name is required." }, { status: 400 });

  let examples: DatasetExample[] = [];
  try {
    if (typeof body.jsonl === "string" && body.jsonl.trim()) {
      examples = parseJsonl(body.jsonl);
    } else if (Array.isArray(body.conversationIds) && body.conversationIds.length) {
      const conversations = await readJson<Conversation[]>("conversations", []);
      const selected = conversations.filter((c) => body.conversationIds.includes(c.id));
      examples = examplesFromConversations(selected);
    } else if (Array.isArray(body.examples)) {
      examples = body.examples
        .filter((ex: any) => ex && Array.isArray(ex.messages))
        .map((ex: any) => ({
          id: uid("ex"),
          messages: ex.messages
            .filter((m: any) => m && typeof m.content === "string")
            .map((m: any) => ({ role: m.role, content: m.content })),
        }));
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not parse examples." },
      { status: 400 },
    );
  }

  if (!examples.length) {
    return NextResponse.json(
      { error: "No examples found. Pick conversations, paste JSONL, or add examples manually." },
      { status: 400 },
    );
  }

  const now = Date.now();
  const dataset: Dataset = {
    id: uid("ds"),
    name,
    description: typeof body.description === "string" ? body.description.slice(0, 500) : "",
    createdAt: now,
    updatedAt: now,
    examples,
  };

  await mutate<Dataset[]>("datasets", [], (all) => {
    all.unshift(dataset);
  });

  return NextResponse.json({ dataset, stats: datasetStats(dataset) }, { status: 201 });
}
