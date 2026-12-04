import { SettingsView } from "@/components/settings/settings-view";
import { listConversations } from "@/lib/conversations";
import { dataDir, readJson } from "@/lib/db";
import { getSettings, publicSettings } from "@/lib/settings";
import type { Adapter, Dataset, KnowledgeDoc, TrainingJob } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [settings, conversations, docs, datasets, jobs, adapters] = await Promise.all([
    getSettings(),
    listConversations(),
    readJson<KnowledgeDoc[]>("docs", []),
    readJson<Dataset[]>("datasets", []),
    readJson<TrainingJob[]>("jobs", []),
    readJson<Adapter[]>("adapters", []),
  ]);

  return (
    <SettingsView
      initialSettings={publicSettings(settings)}
      counts={{
        conversations: conversations.length,
        docs: docs.length,
        datasets: datasets.length,
        jobs: jobs.length,
        adapters: adapters.length,
      }}
      dataPath={dataDir()}
    />
  );
}
