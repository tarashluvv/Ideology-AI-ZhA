import { NextRequest, NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { createConversation, getConversation, appendMessage, titleFor } from "@/lib/conversations";
import { mutate } from "@/lib/db";
import { getAdapterContext } from "@/lib/training";
import { buildRagBlock, retrieve } from "@/lib/rag";
import { streamChat, type ORContentPart, type ORMessage } from "@/lib/openrouter";
import { demoReply } from "@/lib/demo";
import type { Attachment, Conversation, Message, SourceRef, Usage } from "@/lib/types";
import { sleep, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const encoder = new TextEncoder();

function sanitizeAttachments(input: unknown): Attachment[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((a): a is Attachment => Boolean(a) && typeof a === "object")
    .slice(0, 8)
    .map((a) => ({
      id: typeof a.id === "string" ? a.id : uid("att"),
      name: String(a.name ?? "attachment").slice(0, 200),
      mime: String(a.mime ?? "application/octet-stream"),
      size: Number(a.size ?? 0),
      dataUrl: typeof a.dataUrl === "string" && a.dataUrl.length < 8_000_000 ? a.dataUrl : undefined,
      text: typeof a.text === "string" ? a.text.slice(0, 200_000) : undefined,
    }));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });

  const settings = await getSettings();
  const options = body.options ?? {};
  const regenerate = Boolean(body.regenerate);

  let conversation: Conversation | null = body.conversationId
    ? await getConversation(String(body.conversationId))
    : null;

  if (!conversation) {
    conversation = await createConversation({
      model: typeof options.model === "string" ? options.model : settings.defaultModel,
      systemPrompt:
        typeof options.systemPrompt === "string" ? options.systemPrompt : settings.defaultSystemPrompt,
      temperature: typeof options.temperature === "number" ? options.temperature : settings.temperature,
      title: "New conversation",
      rag: {
        enabled: options.rag?.enabled ?? settings.ragEnabled,
        docIds: Array.isArray(options.rag?.docIds) ? options.rag.docIds : [],
        topK: options.rag?.topK ?? settings.ragTopK,
      },
    });
  }

  const conversationId = conversation.id;
  const model = typeof options.model === "string" && options.model ? options.model : conversation.model;
  const temperature =
    typeof options.temperature === "number"
      ? Math.min(2, Math.max(0, options.temperature))
      : conversation.temperature;
  const systemPrompt =
    typeof options.systemPrompt === "string" ? options.systemPrompt : conversation.systemPrompt;
  const adapterId: string | undefined =
    options.adapterId === null
      ? undefined
      : typeof options.adapterId === "string"
        ? options.adapterId
        : conversation.adapterId;

  const ragConfig = {
    enabled: Boolean(options.rag?.enabled ?? conversation.rag?.enabled ?? settings.ragEnabled),
    docIds: Array.isArray(options.rag?.docIds) ? options.rag.docIds : (conversation.rag?.docIds ?? []),
    topK: Number(options.rag?.topK ?? conversation.rag?.topK ?? settings.ragTopK),
  };

  let content = typeof body.content === "string" ? body.content.slice(0, 200_000) : "";
  let attachments = sanitizeAttachments(body.attachments);
  let userMessage: Message | null = null;
  let effectiveTitle = conversation.title;

  if (regenerate) {
    const lastUserIndex = [...conversation.messages].reverse().findIndex((m) => m.role === "user");
    if (lastUserIndex === -1) {
      return NextResponse.json({ error: "Nothing to regenerate yet." }, { status: 400 });
    }
    const index = conversation.messages.length - 1 - lastUserIndex;
    const lastUser = conversation.messages[index];
    content = lastUser.content;
    attachments = lastUser.attachments ?? [];

    const trimmed = conversation.messages.slice(0, index + 1);
    await mutate<Conversation[]>("conversations", [], (all) => {
      const found = all.find((c) => c.id === conversationId);
      if (!found) return;
      found.messages = trimmed;
      found.updatedAt = Date.now();
    });
    conversation.messages = trimmed;
  } else {
    if (!content.trim() && !attachments.length) {
      return NextResponse.json({ error: "Message is empty" }, { status: 400 });
    }

    userMessage = {
      id: uid("msg"),
      role: "user",
      content,
      createdAt: Date.now(),
      attachments: attachments.map((a) => ({ ...a, dataUrl: undefined })),
    };

    const isFirst = conversation.messages.length === 0;
    effectiveTitle =
      isFirst && conversation.title === "New conversation"
        ? titleFor(content || attachments[0]?.name || "New conversation")
        : conversation.title;

    await appendMessage(conversationId, userMessage, {
      model,
      temperature,
      systemPrompt,
      adapterId,
      rag: ragConfig,
      ...(effectiveTitle !== conversation.title ? { title: effectiveTitle } : {}),
    });
    conversation.messages.push(userMessage);
  }

  // ---- Retrieval ---------------------------------------------------------
  let sources: SourceRef[] = [];
  if (ragConfig.enabled) {
    const query = [content, ...attachments.map((a) => a.text ?? "")].join("\n").trim();
    if (query) {
      try {
        sources = await retrieve(query, {
          docIds: ragConfig.docIds,
          topK: Math.min(12, Math.max(1, ragConfig.topK)),
        });
      } catch {
        sources = [];
      }
    }
  }

  const adapterCtx = adapterId
    ? await getAdapterContext(adapterId, content).catch(() => null)
    : null;

  // ---- Prompt assembly ---------------------------------------------------
  const systemParts: string[] = [];
  if (systemPrompt?.trim()) systemParts.push(systemPrompt.trim());
  if (adapterCtx?.styleNotes.length) {
    systemParts.push(
      `### Learned style (fine-tuned adapter)\nMatch the following response style, learned from this workspace's own data:\n${adapterCtx.styleNotes
        .map((n) => `- ${n}`)
        .join("\n")}`,
    );
  }
  if (sources.length) systemParts.push(buildRagBlock(sources, settings.ragInstructions));

  const messages: ORMessage[] = [];
  if (systemParts.length) messages.push({ role: "system", content: systemParts.join("\n\n") });

  if (adapterCtx?.shots.length) {
    for (const shot of adapterCtx.shots) {
      messages.push({ role: "user", content: shot.user });
      messages.push({ role: "assistant", content: shot.assistant });
    }
  }

  const history = conversation.messages
    .filter((m) => (!userMessage || m.id !== userMessage.id) && !m.error && m.content.trim())
    .slice(-20);
  for (const m of history) {
    messages.push({ role: m.role, content: m.content.slice(0, 12_000) });
  }

  const parts: ORContentPart[] = [];
  if (content.trim()) parts.push({ type: "text", text: content });
  for (const att of attachments) {
    if (att.dataUrl && att.mime.startsWith("image/")) {
      parts.push({ type: "image_url", image_url: { url: att.dataUrl } });
    }
  }
  const textFiles = attachments.filter((a) => a.text);
  if (textFiles.length) {
    parts.push({
      type: "text",
      text: `Attached files:\n\n${textFiles
        .map((f) => `### ${f.name}\n${f.text}`)
        .join("\n\n")
        .slice(0, 200_000)}`,
    });
  }
  messages.push({
    role: "user",
    content: parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts,
  });

  // ---- Streaming response ------------------------------------------------
  const assistantId = uid("msg");
  const apiKey = settings.openrouterApiKey;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const abort = new AbortController();
      req.signal.addEventListener("abort", () => abort.abort());

      let text = "";
      let reasoning = "";
      let usage: Usage | undefined;
      let error: string | undefined;

      send({
        type: "meta",
        conversationId,
        assistantId,
        userMessageId: userMessage?.id ?? null,
        sources,
        model,
        adapterId: adapterId ?? null,
        demo: !apiKey,
        title: effectiveTitle,
      });

      try {
        if (!apiKey) {
          const reply = demoReply(content, { hasSources: sources.length > 0, adapter: adapterId });
          const pieces = reply.match(/[\s\S]{1,22}/g) ?? [reply];
          for (const piece of pieces) {
            if (abort.signal.aborted) break;
            await sleep(16);
            text += piece;
            send({ type: "delta", text: piece });
          }
        } else {
          for await (const event of streamChat({
            apiKey,
            model,
            messages,
            temperature,
            signal: abort.signal,
          })) {
            if (event.type === "delta") {
              text += event.text;
              send(event);
            } else if (event.type === "reasoning") {
              reasoning += event.text;
              send(event);
            } else if (event.type === "usage") {
              usage = {
                promptTokens: event.promptTokens,
                completionTokens: event.completionTokens,
                totalTokens: event.totalTokens,
                cost: event.cost,
              };
              send(event);
            } else if (event.type === "error") {
              error = event.message;
              send(event);
            }
          }
        }
      } catch (e) {
        error = abort.signal.aborted
          ? "Generation stopped."
          : e instanceof Error
            ? e.message
            : "The request failed.";
        send({ type: "error", message: error });
      }

      const assistant: Message = {
        id: assistantId,
        role: "assistant",
        content: text,
        reasoning: reasoning || undefined,
        createdAt: Date.now(),
        model,
        sources: sources.length ? sources : undefined,
        usage,
        error: error && !text ? error : undefined,
        adapterId,
      };

      try {
        await appendMessage(conversationId, assistant, {
          model,
          temperature,
          systemPrompt,
          adapterId,
          rag: ragConfig,
        });
      } catch {
        /* persistence is best-effort once streaming starts */
      }

      send({ type: "done", message: assistant });
      closed = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
    cancel() {
      /* client disconnected — generation aborts via req.signal */
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
