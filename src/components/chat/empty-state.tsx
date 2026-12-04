"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { BookOpen, Code2, FileText, Lightbulb, LineChart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/language-provider";

const Logo3D = dynamic(() => import("@/components/chat/logo-3d").then((m) => m.Logo3D), {
  ssr: false,
  loading: () => <div className="h-[120px] w-[120px] sm:h-[220px] sm:w-[220px]" />,
});

export function EmptyState({
  onPick,
  hasKey,
  ragDocs,
}: {
  onPick: (prompt: string) => void;
  hasKey: boolean;
  ragDocs: number;
}) {
  const { t } = useI18n();

  const suggestions = [
    { icon: FileText, title: t("suggest.summarize"), prompt: t("suggest.summarizePrompt") },
    { icon: Code2, title: t("suggest.build"), prompt: t("suggest.buildPrompt") },
    { icon: LineChart, title: t("suggest.analyze"), prompt: t("suggest.analyzePrompt") },
    { icon: Lightbulb, title: t("suggest.brainstorm"), prompt: t("suggest.brainstormPrompt") },
  ];
  const quick = [t("quick.explain"), t("quick.debug"), t("quick.email"), t("quick.plan")];

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-3 py-4 sm:justify-center sm:px-5 sm:py-10">
      <div className="relative flex animate-fade-up flex-col items-center">
        <div className="absolute top-4 h-24 w-24 rounded-full bg-gold/20 blur-3xl sm:top-8 sm:h-40 sm:w-40" />
        <div className="sm:hidden">
          <Logo3D className="relative" size={120} />
        </div>
        <div className="hidden sm:block">
          <Logo3D className="relative" size={220} />
        </div>
      </div>

      <h1 className="relative mt-2 max-w-xl text-balance text-center text-[24px] font-bold leading-[1.15] tracking-tight text-white sm:mt-4 sm:text-[42px]">
        {t("chat.title")}
      </h1>
      <p className="relative mt-2 hidden max-w-md text-center text-[14px] leading-relaxed text-white/75 sm:mt-3 sm:block">
        {t("chat.subtitle")}
      </p>

      <div className="relative mt-4 grid w-full max-w-2xl grid-cols-2 gap-2 sm:mt-8 sm:gap-2.5">
        {suggestions.map((item, i) => (
          <button
            key={item.title}
            onClick={() => onPick(item.prompt)}
            style={{ animationDelay: `${i * 60}ms` }}
            className={cn(
              "group flex animate-fade-up flex-col items-start gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] p-2.5 text-left backdrop-blur-sm transition-all sm:flex-row sm:gap-3 sm:p-3.5",
              "hover:-translate-y-0.5 hover:border-gold/40 hover:bg-white/[0.08]",
            )}
          >
            <div className="grid size-7 shrink-0 place-items-center rounded-lg border border-white/[0.12] bg-white/[0.06] text-gold transition group-hover:border-gold/40 group-hover:bg-gold/15 sm:size-8">
              <item.icon className="size-3.5 sm:size-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-semibold leading-tight text-white sm:text-[13px]">{item.title}</div>
              <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/65 sm:text-[11.5px] sm:leading-relaxed sm:text-white/70">
                {item.prompt}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="relative mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:mt-6">
        {quick.map((q) => (
          <button
            key={q}
            onClick={() => onPick(q)}
            className="rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-white/75 transition hover:border-gold/40 hover:text-white sm:px-3 sm:py-1.5 sm:text-[11.5px]"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="relative mt-3 flex items-center gap-2 pb-1 text-[10px] text-white/55 sm:mt-8 sm:text-[11px]">
        <BookOpen className="size-3" />
        {ragDocs > 0 ? t("chat.kbDocs", { count: ragDocs }) : t("chat.emptyKb")}
      </div>
    </div>
  );
}
