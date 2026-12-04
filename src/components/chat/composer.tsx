"use client";

import * as React from "react";
import {
  ArrowUp,
  Paperclip,
  SlidersHorizontal,
  Square,
  X,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { ModelPicker } from "@/components/chat/model-picker";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, formatBytes, uid } from "@/lib/utils";
import { estimateTokens } from "@/lib/text";
import { useI18n } from "@/components/language-provider";
import type { Attachment } from "@/lib/types";

const TEXT_EXT = /\.(txt|md|mdx|csv|tsv|json|jsonl|ts|tsx|js|jsx|py|rb|go|rs|java|kt|css|scss|html|xml|yml|yaml|toml|sql|sh|log|env)$/i;

async function readAttachment(file: File): Promise<Attachment | null> {
  const isImage = file.type.startsWith("image/");
  const isText = file.type.startsWith("text/") || /json|xml|javascript|typescript/.test(file.type) || TEXT_EXT.test(file.name);
  if (!isImage && !isText) return null;
  if (file.size > 6_000_000) return null;

  if (isImage) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    return { id: uid("att"), name: file.name, mime: file.type, size: file.size, dataUrl };
  }

  const text = await file.text();
  return { id: uid("att"), name: file.name, mime: file.type || "text/plain", size: file.size, text };
}

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  model,
  onModelChange,
  hasKey,
  ragEnabled,
  onToggleRag,
  onOpenContext,
  attachments,
  onAttachmentsChange,
  docsCount,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
  model: string;
  onModelChange: (model: string) => void;
  hasKey: boolean;
  ragEnabled: boolean;
  onToggleRag: () => void;
  onOpenContext: () => void;
  attachments: Attachment[];
  onAttachmentsChange: (attachments: Attachment[]) => void;
  docsCount: number;
  autoFocus?: boolean;
}) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const { t } = useI18n();

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  React.useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  const addFiles = async (files: FileList | File[]) => {
    const next: Attachment[] = [];
    for (const file of Array.from(files).slice(0, 6)) {
      const attachment = await readAttachment(file);
      if (attachment) next.push(attachment);
      else toast.error(`${file.name} is not a supported file (images or text under 6 MB).`);
    }
    if (next.length) onAttachmentsChange([...attachments, ...next].slice(0, 6));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!streaming) onSend();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    if (files.length) {
      e.preventDefault();
      await addFiles(files);
    }
  };

  return (
    <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-5">
      <div className="mx-auto max-w-3xl">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files.length) await addFiles(e.dataTransfer.files);
          }}
          className={cn(
            "relative rounded-2xl border border-white/[0.09] bg-[#0d0d15]/80 p-2 shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset,0_20px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-all",
            "focus-within:border-brand-500/35 focus-within:shadow-[0_0_0_1px_rgba(139,92,246,0.18),0_24px_70px_-30px_rgba(124,58,237,0.5)]",
            dragging && "border-brand-400/60 bg-brand-500/[0.06]",
          )}
        >
          {dragging && (
            <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl bg-[#0d0d15]/80 text-[12px] font-medium text-brand-200">
              Drop files to attach
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-1 pb-1.5 pt-0.5">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="group/att relative flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] py-1 pl-1.5 pr-6 text-[10.5px] text-muted-foreground"
                >
                  {att.dataUrl && att.mime.startsWith("image/") ? (
                    <img src={att.dataUrl} alt={att.name} className="size-7 rounded object-cover" />
                  ) : (
                    <span className="grid size-7 place-items-center rounded bg-white/[0.05]">
                      <Paperclip className="size-3" />
                    </span>
                  )}
                  <div className="max-w-[130px] leading-tight">
                    <div className="truncate text-foreground/80">{att.name}</div>
                    <div className="text-[9px] text-muted-foreground/60">{formatBytes(att.size)}</div>
                  </div>
                  <button
                    onClick={() => onAttachmentsChange(attachments.filter((a) => a.id !== att.id))}
                    className="absolute right-1 top-1 rounded p-0.5 text-muted-foreground/60 opacity-0 transition hover:text-foreground group-hover/att:opacity-100"
                    aria-label={`Remove ${att.name}`}
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            rows={1}
            placeholder={t("chat.placeholder")}
            className="scroll-thin max-h-[220px] w-full resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/55"
          />

          <div className="flex items-center gap-1 px-1 pb-0.5">
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              accept="image/*,.txt,.md,.csv,.json,.jsonl,.ts,.tsx,.js,.jsx,.py,.css,.html,.xml,.yml,.yaml,.sql,.log"
              onChange={async (e) => {
                if (e.target.files?.length) await addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Attach files"
                >
                  <Paperclip className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach images or text files</TooltipContent>
            </Tooltip>

            <ModelPicker value={model} onChange={onModelChange} hasKey={hasKey} compact />

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onToggleRag}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] transition",
                    ragEnabled
                      ? "bg-brand-500/10 text-brand-200"
                      : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                  )}
                >
                  <BookOpen className="size-3.5" />
                  <span className="hidden sm:inline">Knowledge</span>
                  {ragEnabled && docsCount > 0 && (
                    <span className="rounded-full bg-brand-500/20 px-1 text-[9px]">{docsCount}</span>
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {ragEnabled ? "Retrieval on вЂ” answers cite your documents" : "Retrieval off"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={onOpenContext} aria-label="Context settings">
                  <SlidersHorizontal className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Context &amp; parameters</TooltipContent>
            </Tooltip>

            <div className="ml-auto flex items-center gap-2">
              {value.trim() && (
                <span className="hidden text-[10px] text-muted-foreground/50 sm:inline">
                  ~{estimateTokens(value).toLocaleString()} tokens
                </span>
              )}
              {streaming ? (
                <Button size="icon" variant="outline" onClick={onStop} aria-label="Stop generating">
                  <Square className="size-3.5 fill-current" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  variant="brand"
                  onClick={onSend}
                  disabled={!value.trim() && attachments.length === 0}
                  aria-label="Send message"
                  className="size-8 rounded-lg disabled:bg-white/[0.06] disabled:text-muted-foreground disabled:shadow-none"
                >
                  <ArrowUp className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground/50">
          <span className="hidden sm:inline">
            <kbd className="font-sans">Enter</kbd> to send В· <kbd className="font-sans">Shift+Enter</kbd> for a new line
          </span>
          <span className="sm:hidden" />
          <span className="flex items-center gap-1.5">
            <span className={cn("size-1 rounded-full", hasKey ? "bg-loud" : "bg-gold")} />
            {hasKey ? t("sidebar.live") : "Demo"}
          </span>
        </div>
      </div>
    </div>
  );
}

