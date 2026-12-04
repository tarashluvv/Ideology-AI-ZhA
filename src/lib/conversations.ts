import { mutate, readJson } from "./db";
import type { Conversation, ConversationSummary, Message, RagConfig } from "./types";
import { titleFromText } from "./text";
import { uid } from "./utils";

export const DEFAULT_RAG: RagConfig = { enabled: true, docIds: [], topK: 5 };

export function summarize(c: Conversation): ConversationSummary {
  const last = [...c.messages].reverse().find((m) => m.role === "assistant" && m.content.trim());
  return {
    id: c.id,
    title: c.title,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    model: c.model,
    messageCount: c.messages.length,
    preview: last?.content.slice(0, 140) ?? "",
    pinned: c.pinned,
  };
}

export async function listConversations(): Promise<Conversation[]> {
  const all = await readJson<Conversation[]>("conversations", []);
  return all.sort((a, b) => Number(b.pinned ?? false) - Number(a.pinned ?? false) || b.updatedAt - a.updatedAt);
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const all = await readJson<Conversation[]>("conversations", []);
  return all.find((c) => c.id === id) ?? null;
}

export async function createConversation(input: {
  model: string;
  systemPrompt: string;
  temperature: number;
  title?: string;
  rag?: RagConfig;
}): Promise<Conversation> {
  const now = Date.now();
  const conversation: Conversation = {
    id: uid("cnv"),
    title: input.title?.trim() || "New conversation",
    createdAt: now,
    updatedAt: now,
    model: input.model,
    systemPrompt: input.systemPrompt,
    temperature: input.temperature,
    rag: input.rag ?? DEFAULT_RAG,
    messages: [],
  };
  await mutate<Conversation[]>("conversations", [], (all) => {
    all.unshift(conversation);
  });
  return conversation;
}

export async function updateConversation(
  id: string,
  patch: Partial<
    Pick<Conversation, "title" | "model" | "temperature" | "systemPrompt" | "adapterId" | "rag" | "pinned">
  >,
): Promise<Conversation | null> {
  return mutate<Conversation[], Conversation | null>("conversations", [], (all) => {
    const conversation = all.find((c) => c.id === id);
    if (!conversation) return null;
    const allowed: (keyof typeof patch)[] = [
      "title",
      "model",
      "temperature",
      "systemPrompt",
      "adapterId",
      "rag",
      "pinned",
    ];
    for (const key of allowed) {
      if (patch[key] !== undefined) (conversation as any)[key] = patch[key];
    }
    conversation.updatedAt = Date.now();
    return conversation;
  });
}

export async function deleteConversation(id: string) {
  await mutate<Conversation[]>("conversations", [], (all) => {
    const idx = all.findIndex((c) => c.id === id);
    if (idx >= 0) all.splice(idx, 1);
  });
}

export async function appendMessage(
  conversationId: string,
  message: Message,
  extra: Partial<Pick<Conversation, "title" | "model" | "temperature" | "systemPrompt" | "adapterId" | "rag">> = {},
) {
  await mutate<Conversation[]>("conversations", [], (all) => {
    const conversation = all.find((c) => c.id === conversationId);
    if (!conversation) return;
    conversation.messages.push(message);
    conversation.updatedAt = Date.now();
    Object.assign(conversation, extra);
  });
}

export async function setFeedback(conversationId: string, messageId: string, feedback: "up" | "down" | null) {
  await mutate<Conversation[]>("conversations", [], (all) => {
    const conversation = all.find((c) => c.id === conversationId);
    if (!conversation) return;
    const message = conversation.messages.find((m) => m.id === messageId);
    if (!message) return;
    if (feedback) message.feedback = feedback;
    else delete message.feedback;
  });
}

export function titleFor(content: string) {
  return titleFromText(content);
}
