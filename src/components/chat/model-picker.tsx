"use client";

import * as React from "react";
import { Check, ChevronDown, Loader2, Search, Sparkles } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatNumber, shortModelName } from "@/lib/utils";
import type { ORModel } from "@/lib/openrouter";

export function ModelPicker({
  value,
  onChange,
  hasKey,
  compact,
}: {
  value: string;
  onChange: (model: string) => void;
  hasKey: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [models, setModels] = React.useState<ORModel[]>([]);
  const [live, setLive] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!open || models.length) return;
    setLoading(true);
    fetch("/api/models")
      .then((r) => r.json())
      .then((data) => {
        setModels(data.models ?? []);
        setLive(Boolean(data.live));
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [open, models.length]);

  const filtered = React.useMemo(() => {
    const q = query.toLowerCase().trim();
    const list = q
      ? models.filter(
          (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
        )
      : models;
    return list.slice(0, 80);
  }, [models, query]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, ORModel[]>();
    for (const model of filtered) {
      const provider = model.id.split("/")[0] ?? "other";
      if (!map.has(provider)) map.set(provider, []);
      map.get(provider)!.push(model);
    }
    return [...map.entries()];
  }, [filtered]);

  const priceLabel = (model: ORModel) => {
    const prompt = Number(model.pricing?.prompt ?? 0) * 1_000_000;
    const completion = Number(model.pricing?.completion ?? 0) * 1_000_000;
    if (!prompt && !completion) return "free";
    return `$${prompt.toFixed(2)} / $${completion.toFixed(2)}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "flex max-w-[240px] items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1.5 text-[12px] text-foreground/85 transition hover:border-white/[0.14] hover:bg-white/[0.06]",
            compact && "border-0 bg-transparent px-1.5 hover:bg-white/[0.05]",
          )}
        >
          <Sparkles className="size-3 text-brand-300" />
          <span className="truncate">{shortModelName(value)}</span>
          <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[380px] p-0" side="top">
        <div className="flex items-center gap-2 border-b border-white/[0.07] px-3">
          <Search className="size-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search models…"
            className="h-10 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-muted-foreground/60"
            autoFocus
          />
          {!hasKey && (
            <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[9.5px] text-amber-300">
              demo
            </span>
          )}
        </div>
        <div className="scroll-thin max-h-[320px] overflow-y-auto p-1.5">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Loading catalog…
            </div>
          )}
          {!loading &&
            grouped.map(([provider, items]) => (
              <div key={provider} className="mb-1">
                <div className="px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/50">
                  {provider}
                </div>
                {items.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onChange(model.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.06]",
                      model.id === value && "bg-brand-500/10",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12.5px] font-medium text-foreground/90">
                          {model.name.replace(/^[^:]+:\s*/, "")}
                        </span>
                        {model.id === value && <Check className="size-3 text-brand-300" />}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] text-muted-foreground/70">
                        <span>{formatNumber(model.context_length)} ctx</span>
                        <span>·</span>
                        <span>{priceLabel(model)}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ))}
          {!loading && !grouped.length && (
            <div className="py-8 text-center text-[12px] text-muted-foreground">No models match.</div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-2 text-[10px] text-muted-foreground/60">
          <span>{live ? "Live OpenRouter catalog" : "Offline fallback catalog"}</span>
          <span>price per 1M tokens</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
