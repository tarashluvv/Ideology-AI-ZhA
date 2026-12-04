"use client";

import * as React from "react";
import {
  BookOpen,
  Download,
  FileJson,
  FileText,
  MoreHorizontal,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, shortModelName } from "@/lib/utils";

export function ChatHeader({
  title,
  model,
  messageCount,
  ragEnabled,
  docsCount,
  onOpenContext,
  onToggleRag,
  onExportMarkdown,
  onExportJson,
  hasKey,
}: {
  title: string;
  model: string;
  messageCount: number;
  ragEnabled: boolean;
  docsCount: number;
  onOpenContext: () => void;
  onToggleRag: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  hasKey: boolean;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/[0.05] px-4 sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[13px] font-medium text-foreground/90">{title}</h1>
          {!hasKey && (
            <span className="hidden rounded-full border border-amber-500/25 bg-amber-500/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-amber-300 sm:inline">
              DEMO
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground/60">
          <span className="truncate">{shortModelName(model)}</span>
          <span>·</span>
          <span>{messageCount} messages</span>
        </div>
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onToggleRag}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition",
              ragEnabled
                ? "border-brand-500/25 bg-brand-500/10 text-brand-200"
                : "border-white/[0.08] bg-white/[0.02] text-muted-foreground hover:text-foreground",
            )}
          >
            <BookOpen className="size-3.5" />
            <span className="hidden sm:inline">RAG</span>
            <span
              className={cn(
                "ml-0.5 size-1.5 rounded-full",
                ragEnabled ? "bg-emerald-400" : "bg-white/25",
              )}
            />
            {ragEnabled && docsCount > 0 && <span className="text-[10px] opacity-70">{docsCount}</span>}
          </button>
        </TooltipTrigger>
        <TooltipContent>{ragEnabled ? "Retrieval is on" : "Retrieval is off"}</TooltipContent>
      </Tooltip>

      <Button variant="outline" size="sm" onClick={onOpenContext} className="gap-1.5">
        <SlidersHorizontal className="size-3.5" />
        <span className="hidden sm:inline">Context</span>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="More actions">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>Export conversation</DropdownMenuLabel>
          <DropdownMenuItem onClick={onExportMarkdown}>
            <FileText /> Markdown (.md)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportJson}>
            <FileJson /> JSON transcript
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onExportMarkdown}>
            <Download /> Download copy
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
