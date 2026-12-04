import { readJson } from "./db";
import { listDocs } from "./rag";
import { getSettings } from "./settings";
import type { Adapter } from "./types";
import type { ChatDefaults } from "@/components/chat/chat-view";

export async function getChatBootstrap(): Promise<{
  defaults: ChatDefaults;
  docs: { id: string; name: string }[];
  adapters: { id: string; name: string; baseModel: string }[];
}> {
  const [settings, docs, adapters] = await Promise.all([
    getSettings(),
    listDocs(),
    readJson<Adapter[]>("adapters", []),
  ]);

  return {
    defaults: {
      model: settings.defaultModel,
      temperature: settings.temperature,
      systemPrompt: settings.defaultSystemPrompt,
      ragEnabled: settings.ragEnabled,
      ragTopK: settings.ragTopK,
      hasKey: Boolean(settings.openrouterApiKey),
    },
    docs: docs.map((d) => ({ id: d.id, name: d.name })),
    adapters: adapters.map((a) => ({ id: a.id, name: a.name, baseModel: a.baseModel })),
  };
}
