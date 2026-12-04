"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BookOpen, FlaskConical, MessageSquare, Moon, Plus, Settings, Sun, CornerDownLeft } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

type Item = { id: string; label: string; hint?: string; icon: React.ElementType; run: () => void };

export function CommandPalette({ appName }: { appName: string }) {
  const router = useRouter();
  const open = useAppStore((s) => s.commandOpen);
  const setOpen = useAppStore((s) => s.setCommandOpen);
  const [query, setQuery] = React.useState("");
  const [index, setIndex] = React.useState(0);

  const toggleTheme = () => {
    const root = document.documentElement;
    const light = root.classList.toggle("light");
    root.classList.toggle("dark", !light);
    localStorage.setItem("aether-theme", light ? "light" : "dark");
  };

  const items: Item[] = [
    { id: "new", label: "New chat", hint: "Start a fresh conversation", icon: Plus, run: () => router.push("/chat") },
    { id: "chat", label: "Go to Chat", icon: MessageSquare, run: () => router.push("/chat") },
    { id: "knowledge", label: "Go to Knowledge", icon: BookOpen, run: () => router.push("/knowledge") },
    { id: "training", label: "Go to Training", icon: FlaskConical, run: () => router.push("/training") },
    { id: "settings", label: "Go to Settings", icon: Settings, run: () => router.push("/settings") },
    { id: "theme", label: "Toggle theme", hint: "Light / dark", icon: Moon, run: toggleTheme },
  ];

  const filtered = items.filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const active = filtered[Math.min(index, Math.max(0, filtered.length - 1))];

  React.useEffect(() => {
    if (open) {
      setQuery("");
      setIndex(0);
    }
  }, [open]);

  const execute = (item: Item | undefined) => {
    if (!item) return;
    item.run();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent hideClose className="top-[22%] max-w-lg translate-y-0 gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">{appName} command palette</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] px-4">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-brand-300/80">⌘</span>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                execute(active);
              }
            }}
            autoFocus
            placeholder="Search commands…"
            className="h-14 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground/60"
          />
          <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-muted-foreground">
            esc
          </kbd>
        </div>
        <div className="max-h-[320px] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <div className="px-3 py-8 text-center text-[13px] text-muted-foreground">No commands found.</div>
          )}
          {filtered.map((item, i) => (
            <button
              key={item.id}
              onMouseEnter={() => setIndex(i)}
              onClick={() => execute(item)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                i === index ? "bg-white/[0.07]" : "hover:bg-white/[0.04]",
              )}
            >
              <item.icon className="size-4 text-muted-foreground" />
              <span className="flex-1 text-[13px]">{item.label}</span>
              {item.hint && <span className="text-[11px] text-muted-foreground/70">{item.hint}</span>}
              {i === index && <CornerDownLeft className="size-3.5 text-muted-foreground/60" />}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-white/[0.06] px-4 py-2 text-[10px] text-muted-foreground/60">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span className="ml-auto">{appName}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
