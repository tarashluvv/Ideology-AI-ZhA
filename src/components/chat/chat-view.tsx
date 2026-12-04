"use client";

import * as React from "react";
import { ArrowDown, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { ChatHeader } from "@/components/chat/chat-header";
import { Composer } from "@/components/chat/composer";
import { EmptyState } from "@/components/chat/empty-state";
import { MessageItem } from "@/components/chat/message-item";
import { ContextPanel } from "@/components/chat/context-panel";
import { ChatBackground } from "@/components/chat/chat-background";
import { readSSE } from "@/lib/sse";
import { cn, uid } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import type { Attachment, Conversation, Message, RagConfig } from "@/lib/types";

export interface ChatDefaults {
  model: string;
  temperature: number;
  systemPrompt: string;
  ragEnabled: boolean;
  ragTopK: number;
  hasKey: boolean;
}

const PLACEHOLDER = "__streaming__";

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function safeFilename(name: string) {
  return name.replace(/[^a-z0-9-_ ]+/gi, "").trim().slice(0, 60) || "conversation";
}

export function ChatView({
  initialConversation,
  defaults,
  docs,
  adapters,
}: {
  initialConversation: Conversation | null;
  defaults: ChatDefaults;
  docs: { id: string; name: string }[];
  adapters: { id: string; name: string; baseModel: string }[];
}) {
  const refreshConversations = useAppStore((s) => s.refresh);
  const setActiveId = useAppStore((s) => s.setActiveId);

  const [conversationId, setConversationId] = React.useState<string | null>(
    initialConversation?.id ?? null,
  );
  const [title, setTitle] = React.useState(initialConversation?.title ?? "New conversation");
  const [messages, setMessages] = React.useState<Message[]>(initialConversation?.messages ?? []);
  const [model, setModel] = React.useState(initialConversation?.model ?? defaults.model);
  const [temperature, setTemperature] = React.useState(
    initialConversation?.temperature ?? defaults.temperature,
  );
  const [systemPrompt, setSystemPrompt] = React.useState(
    initialConversation?.systemPrompt ?? defaults.systemPrompt,
  );
  const [rag, setRag] = React.useState<RagConfig>(
    initialConversation?.rag ?? {
      enabled: defaults.ragEnabled,
      docIds: [],
      topK: defaults.ragTopK,
    },
  );
  const [adapterId, setAdapterId] = React.useState<string | undefined>(
    initialConversation?.adapterId,
  );

  const [input, setInput] = React.useState("");
  const [attachments, setAttachments] = React.useState<Attachment[]>([]);
  const [streaming, setStreaming] = React.useState(false);
  const [contextOpen, setContextOpen] = React.useState(false);
  const [demo, setDemo] = React.useState(!defaults.hasKey);
  const [atBottom, setAtBottom] = React.useState(true);

  const abortRef = React.useRef<AbortController | null>(null);
  const streamingIdRef = React.useRef<string | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const stickRef = React.useRef(true);

  React.useEffect(() => {
    setActiveId(conversationId);
  }, [conversationId, setActiveId]);

  React.useEffect(() => {
    if (stickRef.current) {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    stickRef.current = near;
    setAtBottom(near);
  };

  const persist = React.useCallback(
    (patch: Record<string, unknown>) => {
      if (!conversationId) return;
      fetch(`/api/conversations/${conversationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => undefined);
    },
    [conversationId],
  );

  const updateModel = (value: string) => {
    setModel(value);
    persist({ model: value });
  };

  const updateTemperature = (value: number) => {
    setTemperature(value);
    persist({ temperature: value });
  };

  const updateSystemPrompt = (value: string) => {
    setSystemPrompt(value);
  };

  const updateRag = (value: RagConfig) => {
    setRag(value);
    persist({ rag: value });
  };

  const updateAdapter = (value?: string) => {
    setAdapterId(value);
    persist({ adapterId: value ?? null });
  };

  const runStream = async (opts: {
    content: string;
    attachments: Attachment[];
    regenerate?: boolean;
    tempUserId?: string;
    tempAssistantId: string;
  }) => {
    const { content, attachments: sentAttachments, regenerate, tempUserId, tempAssistantId } = opts;
    setStreaming(true);
    stickRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    streamingIdRef.current = tempAssistantId;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId,
          content,
          attachments: sentAttachments,
          regenerate: Boolean(regenerate),
          options: { model, temperature, systemPrompt, rag, adapterId: adapterId ?? null },
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }

      await readSSE(res, (event) => {
        if (event.type === "meta") {
          if (!conversationId) {
            setConversationId(event.conversationId);
            window.history.replaceState(null, "", `/chat/${event.conversationId}`);
            refreshConversations();
          }
          if (event.title) setTitle(event.title);
          setDemo(Boolean(event.demo));
          streamingIdRef.current = event.assistantId;
          setMessages((prev) =>
            prev.map((m) => {
              if (tempUserId && m.id === tempUserId) return { ...m, id: event.userMessageId };
              if (m.id === tempAssistantId)
                return { ...m, id: event.assistantId, sources: event.sources, model: event.model };
              return m;
            }),
          );
        } else if (event.type === "delta") {
          const id = streamingIdRef.current;
          setMessages((prev) =>
            prev.map((m) => (m.id === id ? { ...m, content: m.content + event.text } : m)),
          );
        } else if (event.type === "reasoning") {
          const id = streamingIdRef.current;
          setMessages((prev) =>
            prev.map((m) => (m.id === id ? { ...m, reasoning: (m.reasoning ?? "") + event.text } : m)),
          );
        } else if (event.type === "usage") {
          const id = streamingIdRef.current;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === id
                ? {
                    ...m,
                    usage: {
                      promptTokens: event.promptTokens,
                      completionTokens: event.completionTokens,
                      totalTokens: event.totalTokens,
                      cost: event.cost,
                    },
                  }
                : m,
            ),
          );
        } else if (event.type === "error") {
          const id = streamingIdRef.current;
          setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, error: event.message } : m)));
        } else if (event.type === "done") {
          setMessages((prev) => prev.map((m) => (m.id === event.message.id ? event.message : m)));
        }
      });
    } catch (error) {
      const aborted = error instanceof Error && error.name === "AbortError";
      const message = aborted
        ? "Generation stopped."
        : error instanceof Error
          ? error.message
          : "Something went wrong.";
      if (!aborted) toast.error(message);
      const id = streamingIdRef.current;
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, error: message } : m)));
    } finally {
      setStreaming(false);
      abortRef.current = null;
      streamingIdRef.current = null;
      refreshConversations();
    }
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (streaming) return;
    if (!text && attachments.length === 0) return;

    const sentAttachments = attachments;
    setInput("");
    setAttachments([]);

    const tempUserId = uid("tmp");
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        role: "user",
        content: text,
        createdAt: Date.now(),
        attachments: sentAttachments,
      },
      {
        id: PLACEHOLDER,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        model,
        adapterId,
      },
    ]);

    await runStream({
      content: text,
      attachments: sentAttachments,
      tempUserId,
      tempAssistantId: PLACEHOLDER,
    });
  };

  const regenerate = async () => {
    if (!conversationId || streaming) return;
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === lastUser.id);
      return idx >= 0 ? prev.slice(0, idx + 1) : prev;
    });
    setMessages((prev) => [
      ...prev,
      {
        id: PLACEHOLDER,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        model,
        adapterId,
      },
    ]);
    await runStream({
      content: lastUser.content,
      attachments: lastUser.attachments ?? [],
      regenerate: true,
      tempAssistantId: PLACEHOLDER,
    });
  };

  const stop = () => {
    abortRef.current?.abort();
  };

  const resetContext = () => {
    updateModel(defaults.model);
    updateTemperature(defaults.temperature);
    updateSystemPrompt(defaults.systemPrompt);
    updateRag({ enabled: defaults.ragEnabled, docIds: [], topK: defaults.ragTopK });
    updateAdapter(undefined);
  };

  const exportMarkdown = () => {
    const body = messages
      .map((m) => `## ${m.role === "user" ? "You" : "ZhanaAI"}\n\n${m.content}`)
      .join("\n\n---\n\n");
    download(`${safeFilename(title)}.md`, `# ${title}\n\n${body}\n`, "text/markdown");
  };

  const exportJson = () => {
    download(
      `${safeFilename(title)}.json`,
      JSON.stringify({ title, model, temperature, messages }, null, 2),
      "application/json",
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ChatHeader
        title={title}
        model={model}
        messageCount={messages.length}
        ragEnabled={rag.enabled}
        docsCount={docs.length}
        onOpenContext={() => setContextOpen(true)}
        onToggleRag={() => updateRag({ ...rag, enabled: !rag.enabled })}
        onExportMarkdown={exportMarkdown}
        onExportJson={exportJson}
        hasKey={!demo}
      />

      <div className="relative min-h-0 flex-1">
        <ChatBackground />
        {messages.length === 0 ? (
          <EmptyState onPick={(prompt) => setInput(prompt)} hasKey={!demo} ragDocs={docs.length} />
        ) : (
          <>
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="scroll-thin relative z-10 h-full overflow-y-auto px-4 pb-6 pt-6 sm:px-6"
            >
              <div className="mx-auto flex max-w-3xl flex-col gap-6">
                {messages.map((message, index) => (
                  <MessageItem
                    key={message.id}
                    message={message}
                    conversationId={conversationId}
                    streaming={streaming && index === messages.length - 1 && message.role === "assistant"}
                    isLast={index === messages.length - 1}
                    onRegenerate={regenerate}
                  />
                ))}
              </div>
            </div>

            {!atBottom && (
              <button
                onClick={() => {
                  stickRef.current = true;
                  setAtBottom(true);
                  scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
                }}
                className={cn(
                  "absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#101018]/90 px-3 py-1.5 text-[11px] text-foreground/80 shadow-xl backdrop-blur transition hover:bg-[#15151f]",
                )}
              >
                <ArrowDown className="size-3" /> Latest
              </button>
            )}
          </>
        )}
      </div>

      {demo && messages.length === 0 && (
        <div className="mx-auto -mb-1 flex w-full max-w-3xl items-center gap-2 px-4 text-[10.5px] text-muted-foreground/60 sm:px-6">
          <Sparkles className="size-3 text-amber-400/70" />
          Responses are simulated until you add an OpenRouter key in Settings.
        </div>
      )}

      <Composer
        value={input}
        onChange={setInput}
        onSend={() => send()}
        onStop={stop}
        streaming={streaming}
        model={model}
        onModelChange={updateModel}
        hasKey={!demo}
        ragEnabled={rag.enabled}
        onToggleRag={() => updateRag({ ...rag, enabled: !rag.enabled })}
        onOpenContext={() => setContextOpen(true)}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        docsCount={docs.length}
        autoFocus
      />

      <ContextPanel
        open={contextOpen}
        onOpenChange={setContextOpen}
        model={model}
        onModelChange={updateModel}
        hasKey={!demo}
        temperature={temperature}
        onTemperatureChange={updateTemperature}
        systemPrompt={systemPrompt}
        onSystemPromptChange={updateSystemPrompt}
        rag={rag}
        onRagChange={updateRag}
        adapterId={adapterId}
        onAdapterChange={updateAdapter}
        docs={docs}
        adapters={adapters}
        onReset={resetContext}
      />
    </div>
  );
}
