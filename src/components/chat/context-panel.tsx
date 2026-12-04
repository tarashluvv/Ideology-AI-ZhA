"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Check, Cpu, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ModelPicker } from "@/components/chat/model-picker";
import { cn } from "@/lib/utils";
import type { RagConfig } from "@/lib/types";

export function ContextPanel({
  open,
  onOpenChange,
  model,
  onModelChange,
  hasKey,
  temperature,
  onTemperatureChange,
  systemPrompt,
  onSystemPromptChange,
  rag,
  onRagChange,
  adapterId,
  onAdapterChange,
  docs,
  adapters,
  onReset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: string;
  onModelChange: (model: string) => void;
  hasKey: boolean;
  temperature: number;
  onTemperatureChange: (value: number) => void;
  systemPrompt: string;
  onSystemPromptChange: (value: string) => void;
  rag: RagConfig;
  onRagChange: (rag: RagConfig) => void;
  adapterId?: string;
  onAdapterChange: (id?: string) => void;
  docs: { id: string; name: string }[];
  adapters: { id: string; name: string }[];
  onReset: () => void;
}) {
  const toggleDoc = (id: string) => {
    const has = rag.docIds.includes(id);
    onRagChange({
      ...rag,
      docIds: has ? rag.docIds.filter((d) => d !== id) : [...rag.docIds, id],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="scroll-thin max-h-[86vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-brand-300" />
            Context
          </DialogTitle>
          <DialogDescription>Shape how this conversation reasons and what it can see.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-1">
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
              <Cpu className="size-3.5" /> Model
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <Label>Model</Label>
                <p className="mt-1 text-[11px] text-muted-foreground/70">
                  {hasKey ? "Served live through OpenRouter." : "Demo mode until a key is added."}
                </p>
              </div>
              <ModelPicker value={model} onChange={onModelChange} hasKey={hasKey} />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Temperature</Label>
                <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] text-foreground/70">
                  {temperature.toFixed(2)}
                </span>
              </div>
              <p className="mb-2.5 mt-1 text-[11px] text-muted-foreground/70">
                Lower is precise and repeatable; higher is more creative.
              </p>
              <Slider
                value={[temperature]}
                min={0}
                max={1.5}
                step={0.05}
                onValueChange={(values) => onTemperatureChange(values[0])}
              />
            </div>

            <div>
              <Label htmlFor="system-prompt">System prompt</Label>
              <Textarea
                id="system-prompt"
                value={systemPrompt}
                onChange={(e) => onSystemPromptChange(e.target.value)}
                className="mt-2 min-h-[110px] text-[12.5px] leading-relaxed"
                placeholder="Describe the assistant's role, tone and constraints…"
              />
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
                <BookOpen className="size-3.5" /> Knowledge retrieval
              </div>
              <Switch
                checked={rag.enabled}
                onCheckedChange={(enabled) => onRagChange({ ...rag, enabled })}
              />
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground/70">
              Retrieve relevant passages from your documents and cite them inline as [1], [2].
            </p>

            <div className={cn("space-y-3", !rag.enabled && "pointer-events-none opacity-50")}>
              <div>
                <div className="flex items-center justify-between">
                  <Label>Passages to retrieve</Label>
                  <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] text-foreground/70">
                    top {rag.topK}
                  </span>
                </div>
                <Slider
                  className="mt-3"
                  value={[rag.topK]}
                  min={1}
                  max={12}
                  step={1}
                  onValueChange={(values) => onRagChange({ ...rag, topK: values[0] })}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label>Scope</Label>
                  <Link href="/knowledge" className="text-[11px] text-brand-300 hover:underline">
                    Manage documents
                  </Link>
                </div>
                {docs.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-white/[0.08] px-3 py-3 text-[11px] text-muted-foreground">
                    No documents yet. Upload files or URLs under Knowledge.
                  </div>
                ) : (
                  <div className="scroll-thin max-h-[132px] space-y-0.5 overflow-y-auto rounded-lg border border-white/[0.07] bg-white/[0.02] p-1">
                    <button
                      onClick={() => onRagChange({ ...rag, docIds: [] })}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] transition hover:bg-white/[0.05]",
                        rag.docIds.length === 0 ? "text-brand-200" : "text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-3.5 place-items-center rounded border",
                          rag.docIds.length === 0 ? "border-brand-400 bg-brand-500/20" : "border-white/15",
                        )}
                      >
                        {rag.docIds.length === 0 && <Check className="size-2.5" />}
                      </span>
                      All documents
                    </button>
                    {docs.map((doc) => {
                      const checked = rag.docIds.includes(doc.id);
                      return (
                        <button
                          key={doc.id}
                          onClick={() => toggleDoc(doc.id)}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] text-muted-foreground transition hover:bg-white/[0.05] hover:text-foreground"
                        >
                          <span
                            className={cn(
                              "grid size-3.5 shrink-0 place-items-center rounded border",
                              checked ? "border-brand-400 bg-brand-500/20" : "border-white/15",
                            )}
                          >
                            {checked && <Check className="size-2.5" />}
                          </span>
                          <span className="truncate">{doc.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
              <Sparkles className="size-3.5" /> Trained adapter
            </div>
            <select
              value={adapterId ?? ""}
              onChange={(e) => onAdapterChange(e.target.value || undefined)}
              className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#0f0f16] px-2.5 text-[12.5px] text-foreground outline-none focus:border-brand-500/40"
            >
              <option value="">None — base model only</option>
              {adapters.map((adapter) => (
                <option key={adapter.id} value={adapter.id}>
                  {adapter.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] leading-relaxed text-muted-foreground/70">
              Adapters inject learned style guidance and few-shot examples from your training runs.
              {adapters.length === 0 && (
                <>
                  {" "}
                  <Link href="/training" className="text-brand-300 hover:underline">
                    Train one →
                  </Link>
                </>
              )}
            </p>
          </section>
        </div>

        <DialogFooter className="pt-2">
          <Button variant="ghost" onClick={onReset}>
            Reset to defaults
          </Button>
          <DialogClose asChild>
            <Button>Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
