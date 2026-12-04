"use client";

import * as React from "react";
import {
  AlertTriangle,
  Brain,
  Check,
  ChevronDown,
  Copy,
  Quote,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { Logo } from "@/components/logo";
import { cn, formatNumber, shortModelName } from "@/lib/utils";
import type { Message } from "@/lib/types";

function AttachmentStrip({ message }: { message: Message }) {
  const attachments = message.attachments ?? [];
  if (!attachments.length) return null;
  return (
    <div className="mb-2 flex flex-wrap justify-end gap-1.5">
      {attachments.map((att) =>
        att.dataUrl && att.mime.startsWith("image/") ? (
          <img
            key={att.id}
            src={att.dataUrl}
            alt={att.name}
            className="size-20 rounded-lg border border-white/10 object-cover"
          />
        ) : (
          <span
            key={att.id}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2 py-1 text-[10.5px] text-muted-foreground"
          >
            <Quote className="size-3" />
            {att.name}
          </span>
        ),
      )}
    </div>
  );
}

export function MessageItem({
  message,
  conversationId,
  streaming,
  isLast,
  onRegenerate,
}: {
  message: Message;
  conversationId: string | null;
  streaming: boolean;
  isLast: boolean;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const [feedback, setFeedback] = React.useState<"up" | "down" | undefined>(message.feedback);
  const [showReasoning, setShowReasoning] = React.useState(false);
  const [showSources, setShowSources] = React.useState(false);

  const isUser = message.role === "user";
  const isKeyError = /api key|authentication|unauthori[sz]ed|401/i.test(message.error ?? "");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard unavailable");
    }
  };

  const sendFeedback = async (value: "up" | "down") => {
    const next = feedback === value ? undefined : value;
    setFeedback(next);
    if (!conversationId) return;
    await fetch(`/api/conversations/${conversationId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: message.id, feedback: next ?? null }),
    }).catch(() => undefined);
    if (next) toast.success(next === "up" ? "Marked as helpful" : "Feedback recorded");
  };

  if (isUser) {
    return (
      <div className="group/msg flex animate-fade-up flex-col items-end">
        <AttachmentStrip message={message} />
        <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-white/[0.08] bg-white/[0.055] px-4 py-2.5 text-[14px] leading-relaxed text-foreground/95">
          {message.content}
        </div>
        <div className="mt-1 flex h-6 items-center gap-1 opacity-0 transition-opacity group-hover/msg:opacity-100">
          <button
            onClick={copy}
            className="rounded-md p-1 text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
            aria-label="Copy message"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  const empty = !message.content.trim();

  return (
    <div className="group/msg flex animate-fade-up gap-3">
      <div className="pt-0.5">
        <Logo size={26} className="rounded-lg" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-[12.5px] font-medium text-foreground/90">ZhanaAI</span>
          {message.model && (
            <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[9.5px] text-muted-foreground/80">
              {shortModelName(message.model)}
            </span>
          )}
          {message.adapterId && (
            <span className="rounded-full border border-brand-500/20 bg-brand-500/10 px-1.5 py-0.5 text-[9.5px] text-brand-200">
              adapter
            </span>
          )}
          {streaming && !empty && <span className="text-[10px] text-gold/80">generatingвЂ¦</span>}
        </div>

        {message.reasoning && (
          <div className="mb-2.5 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
            <button
              onClick={() => setShowReasoning((v) => !v)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] text-muted-foreground transition hover:text-foreground/80"
            >
              <Brain className="size-3.5 text-gold/80" />
              Reasoning
              <ChevronDown className={cn("ml-auto size-3.5 transition-transform", showReasoning && "rotate-180")} />
            </button>
            {showReasoning && (
              <div className="whitespace-pre-wrap border-t border-white/[0.05] px-3 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground/80">
                {message.reasoning}
              </div>
            )}
          </div>
        )}

        {empty && streaming ? (
          <div className="flex h-7 items-center gap-1">
            <span className="thinking-dot size-1.5 rounded-full bg-brand-400" />
            <span className="thinking-dot size-1.5 rounded-full bg-brand-400" />
            <span className="thinking-dot size-1.5 rounded-full bg-brand-400" />
          </div>
        ) : empty && message.error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.06] px-3 py-2.5 text-[12.5px] text-red-200/90">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {message.error}
              {isKeyError && (
                <Link
                  href="/settings"
                  className="ml-1 whitespace-nowrap underline decoration-dotted underline-offset-2 hover:text-red-100"
                >
                  Open settings
                </Link>
              )}
            </span>
          </div>
        ) : (
          <>
            <Markdown content={message.content} />
            {streaming && <span className="stream-caret" />}
          </>
        )}

        {message.error && message.content.trim() && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-2.5 py-1.5 text-[11.5px] text-amber-200/85">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" />
            <span>
              {message.error}
              {isKeyError && (
                <Link
                  href="/settings"
                  className="ml-1 whitespace-nowrap underline decoration-dotted underline-offset-2 hover:text-amber-100"
                >
                  Open settings
                </Link>
              )}
            </span>
          </div>
        )}

        {Boolean(message.sources?.length) && (
          <div className="mt-3">
            <button
              onClick={() => setShowSources((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[10.5px] text-muted-foreground transition hover:border-gold/30 hover:text-foreground"
            >
              <Quote className="size-3 text-gold/80" />
              {message.sources!.length} source{message.sources!.length === 1 ? "" : "s"}
              <ChevronDown className={cn("size-3 transition-transform", showSources && "rotate-180")} />
            </button>
            {showSources && (
              <div className="mt-2 space-y-1.5">
                {message.sources!.map((source, i) => (
                  <div
                    key={source.chunkId}
                    className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                  >
                    <div className="flex items-center gap-2 text-[10.5px] text-muted-foreground">
                      <span className="grid size-4 place-items-center rounded bg-brand-500/15 text-[9px] font-semibold text-brand-200">
                        {i + 1}
                      </span>
                      <span className="truncate font-medium text-foreground/70">{source.docName}</span>
                      <span className="ml-auto shrink-0 text-[9.5px] text-muted-foreground/60">
                        {Math.round(source.score * 100)}% match
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-muted-foreground/75">
                      {source.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-2 flex h-7 items-center gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100">
          <button
            onClick={copy}
            className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
            aria-label="Copy response"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </button>
          {isLast && !streaming && (
            <button
              onClick={onRegenerate}
              className="rounded-md p-1.5 text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
              aria-label="Regenerate response"
            >
              <RefreshCw className="size-3.5" />
            </button>
          )}
          <button
            onClick={() => sendFeedback("up")}
            className={cn(
              "rounded-md p-1.5 transition hover:bg-white/[0.06] hover:text-foreground",
              feedback === "up" ? "text-emerald-300" : "text-muted-foreground",
            )}
            aria-label="Good response"
          >
            <ThumbsUp className="size-3.5" />
          </button>
          <button
            onClick={() => sendFeedback("down")}
            className={cn(
              "rounded-md p-1.5 transition hover:bg-white/[0.06] hover:text-foreground",
              feedback === "down" ? "text-red-300" : "text-muted-foreground",
            )}
            aria-label="Bad response"
          >
            <ThumbsDown className="size-3.5" />
          </button>
          {message.usage && (
            <span className="ml-1.5 text-[9.5px] text-muted-foreground/50">
              {formatNumber(message.usage.totalTokens)} tokens
              {message.usage.cost ? ` В· $${message.usage.cost.toFixed(5)}` : ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

