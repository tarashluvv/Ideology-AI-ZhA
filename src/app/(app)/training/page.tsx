import { TrainingView } from "@/components/training/training-view";
import { listConversations, summarize } from "@/lib/conversations";
import { readJson } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { datasetStats } from "@/lib/training";
import type { Adapter, Dataset, TrainingJob } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TrainingPage() {
  const [datasets, jobs, adapters, conversations, settings] = await Promise.all([
    readJson<Dataset[]>("datasets", []),
    readJson<TrainingJob[]>("jobs", []),
    readJson<Adapter[]>("adapters", []),
    listConversations(),
    getSettings(),
  ]);

  const initialDatasets = datasets
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((dataset) => ({
      id: dataset.id,
      name: dataset.name,
      description: dataset.description,
      createdAt: dataset.createdAt,
      updatedAt: dataset.updatedAt,
      stats: datasetStats(dataset),
      preview: dataset.examples.slice(0, 3).map((ex) => ({
        user: ex.messages.find((m) => m.role === "user")?.content.slice(0, 180) ?? "",
        assistant: ex.messages.find((m) => m.role === "assistant")?.content.slice(0, 180) ?? "",
      })),
    }));

  const initialJobs = jobs.sort((a, b) => b.createdAt - a.createdAt);

  const initialAdapters = adapters
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((adapter) => ({
      id: adapter.id,
      name: adapter.name,
      jobId: adapter.jobId,
      baseModel: adapter.baseModel,
      datasetName: adapter.datasetName,
      createdAt: adapter.createdAt,
      exampleCount: adapter.exampleCount,
      keywords: adapter.profile.keywords.slice(0, 8),
      styleNotes: adapter.profile.styleNotes,
    }));

  const conversationOptions = conversations.map((c) => ({
    id: c.id,
    title: c.title,
    messageCount: summarize(c).messageCount,
    updatedAt: c.updatedAt,
  }));

  return (
    <TrainingView
      initialDatasets={initialDatasets}
      initialJobs={initialJobs}
      initialAdapters={initialAdapters}
      conversations={conversationOptions}
      defaultModel={settings.defaultModel}
      hasKey={Boolean(settings.openrouterApiKey)}
    />
  );
}
