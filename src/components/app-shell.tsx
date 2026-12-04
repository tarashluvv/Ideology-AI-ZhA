"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Command,
  FlaskConical,
  Menu,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LogoWord, LogoMark } from "@/components/logo";
import { CommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { useI18n } from "@/components/language-provider";
import { useAppStore } from "@/store/app-store";
import type { ConversationSummary } from "@/lib/types";

function groupConversations(conversations: ConversationSummary[]) {
  const now = Date.now();
  const day = 86_400_000;
  const groups: { label: string; items: ConversationSummary[] }[] = [
    { label: "Pinned", items: conversations.filter((c) => c.pinned) },
    { label: "Today", items: [] },
    { label: "Previous 7 days", items: [] },
    { label: "Older", items: [] },
  ];
  for (const c of conversations) {
    if (c.pinned) continue;
    const age = now - c.updatedAt;
    if (age < day) groups[1].items.push(c);
    else if (age < 7 * day) groups[2].items.push(c);
    else groups[3].items.push(c);
  }
  return groups.filter((g) => g.items.length);
}

export function AppShell({
  children,
  initialConversations,
  appName,
  hasKey,
}: {
  children: React.ReactNode;
  initialConversations: ConversationSummary[];
  appName: string;
  hasKey: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const conversations = useAppStore((s) => s.conversations);
  const setConversations = useAppStore((s) => s.setConversations);
  const removeConversation = useAppStore((s) => s.remove);
  const renameConversation = useAppStore((s) => s.rename);
  const togglePin = useAppStore((s) => s.togglePin);
  const setActiveId = useAppStore((s) => s.setActiveId);
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(true);
  const [renaming, setRenaming] = React.useState<ConversationSummary | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [deleting, setDeleting] = React.useState<ConversationSummary | null>(null);

  const NAV = React.useMemo(
    () => [
      { href: "/chat", label: t("nav.chat"), icon: MessageSquare },
      { href: "/knowledge", label: t("nav.knowledge"), icon: BookOpen },
      { href: "/training", label: t("nav.training"), icon: FlaskConical },
      { href: "/settings", label: t("nav.settings"), icon: Settings },
    ],
    [t],
  );

  React.useEffect(() => {
    setConversations(initialConversations);
  }, [initialConversations, setConversations]);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!pathname.startsWith("/chat")) setActiveId(null);
  }, [pathname, setActiveId]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setCommandOpen]);

  const storeActiveId = useAppStore((s) => s.activeId);
  const pathId = pathname.startsWith("/chat/") ? pathname.split("/")[2] : null;
  const activeId = pathId ?? storeActiveId;
  const groups = groupConversations(conversations);

  const startNewChat = () => router.push("/chat");

  const doRename = async () => {
    if (!renaming) return;
    const title = renameValue.trim();
    if (!title) return;
    renameConversation(renaming.id, title);
    setRenaming(null);
    await fetch(`/api/conversations/${renaming.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    }).catch(() => undefined);
  };

  const doDelete = async () => {
    if (!deleting) return;
    const id = deleting.id;
    removeConversation(id);
    setDeleting(null);
    await fetch(`/api/conversations/${id}`, { method: "DELETE" }).catch(() => undefined);
    if (pathname === `/chat/${id}`) router.push("/chat");
  };

  const doPin = async (conversation: ConversationSummary) => {
    const pinned = !conversation.pinned;
    togglePin(conversation.id, pinned);
    await fetch(`/api/conversations/${conversation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned }),
    }).catch(() => undefined);
  };

  const SidebarContent = ({ isCollapsed, onCloseMobile }: { isCollapsed: boolean; onCloseMobile?: () => void }) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center", isCollapsed ? "justify-center px-2" : "justify-between px-4")}>
        {isCollapsed ? (
          <button
            onClick={() => setCollapsed(false)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label={t("sidebar.expand")}
            title={t("sidebar.expand")}
          >
            <Menu className="size-5" />
          </button>
        ) : (
          <>
            <Link href="/chat" className="transition-opacity hover:opacity-90">
              <LogoWord appName={appName} />
            </Link>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCollapsed(true)}
                className="hidden rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white md:inline-flex"
                aria-label={t("sidebar.collapse")}
                title={t("sidebar.collapse")}
              >
                <Menu className="size-4" />
              </button>
              {onCloseMobile && (
                <button
                  onClick={onCloseMobile}
                  className="rounded-md p-1.5 text-white/70 hover:bg-white/10 md:hidden"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <div className={cn(isCollapsed ? "px-2" : "px-3")}>
        {isCollapsed ? (
          <button
            onClick={startNewChat}
            className="flex w-full items-center justify-center rounded-xl bg-gold p-2.5 text-[#3a006b] transition hover:brightness-110"
            title={t("sidebar.newChat")}
            aria-label={t("sidebar.newChat")}
          >
            <Plus className="size-4" />
          </button>
        ) : (
          <Button
            onClick={startNewChat}
            className="h-10 w-full justify-start gap-2.5 rounded-xl bg-gold px-3.5 text-[13px] font-semibold text-[#3a006b] hover:bg-[#ffbf4d]"
          >
            <Plus className="size-4" />
            {t("sidebar.newChat")}
            <span className="ml-auto flex items-center gap-0.5 rounded-md border border-[#3a006b]/20 bg-[#3a006b]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#3a006b]/80">
              <Command className="size-2.5" />K
            </span>
          </Button>
        )}
      </div>

      <nav className={cn("mt-5 space-y-1", isCollapsed ? "px-2" : "px-3")}>
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "group flex items-center rounded-lg text-[13px] font-medium transition-colors",
                isCollapsed ? "justify-center p-2.5" : "gap-2.5 px-2.5 py-[7px]",
                active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <item.icon className={cn("size-[16px]", active ? "text-gold" : "text-white/70 group-hover:text-white")} />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {!isCollapsed && (
        <>
          <div className="mt-5 flex items-center justify-between px-4 pb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">{t("chat.recents")}</span>
            <button
              onClick={() => setCommandOpen(true)}
              className="rounded p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
              aria-label="Search"
            >
              <Search className="size-3.5" />
            </button>
          </div>

          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {groups.length === 0 && (
              <div className="mx-2 mt-2 rounded-xl border border-dashed border-white/15 px-3 py-6 text-center">
                <Sparkles className="mx-auto mb-2 size-4 text-gold/80" />
                <p className="text-[11px] leading-relaxed text-white/60">{t("sidebar.noConversations")}</p>
              </div>
            )}
            {groups.map((group) => (
              <div key={group.label} className="mb-1.5">
                <div className="px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-wider text-white/40">
                  {group.label}
                </div>
                {group.items.map((conversation) => {
                  const active = activeId === conversation.id;
                  return (
                    <div
                      key={conversation.id}
                      className={cn(
                        "group relative flex items-center rounded-lg transition-colors",
                        active ? "bg-white/15" : "hover:bg-white/10",
                      )}
                    >
                      <Link
                        href={`/chat/${conversation.id}`}
                        className="min-w-0 flex-1 px-2.5 py-[7px] pr-8"
                        title={conversation.title}
                      >
                        <div className={cn("truncate text-[12.5px] leading-5", active ? "text-white" : "text-white/75 group-hover:text-white")}>
                          {conversation.title}
                        </div>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="absolute right-1.5 rounded-md p-1 text-white/60 opacity-0 transition hover:bg-white/15 hover:text-white group-hover:opacity-100 data-[state=open]:opacity-100"
                            aria-label="Actions"
                          >
                            <MoreHorizontal className="size-3.5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuItem onClick={() => doPin(conversation)}>
                            {conversation.pinned ? <PinOff /> : <Pin />}
                            {conversation.pinned ? "Unpin" : "Pin"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setRenaming(conversation);
                              setRenameValue(conversation.title);
                            }}
                          >
                            <Pencil /> {t("common.rename")}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-300 focus:bg-red-500/10" onClick={() => setDeleting(conversation)}>
                            <Trash2 /> {t("common.delete")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 p-3">
            <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className={cn("size-1.5 rounded-full", hasKey ? "bg-loud shadow-[0_0_8px_rgba(1,120,40,0.9)]" : "bg-gold")} />
                <div className="leading-tight">
                  <div className="text-[11px] font-medium text-white/90">{hasKey ? t("sidebar.connected") : t("sidebar.notConfigured")}</div>
                  <div className="text-[10px] text-white/55">{hasKey ? t("sidebar.live") : t("sidebar.setKey")}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </>
      )}

      {isCollapsed && (
        <div className="mt-auto flex flex-col items-center gap-2 border-t border-white/10 p-2">
          <span className={cn("size-2 rounded-full", hasKey ? "bg-loud" : "bg-gold")} title={hasKey ? t("sidebar.connected") : t("sidebar.notConfigured")} />
          <ThemeToggle />
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside
        className={cn(
          "hidden shrink-0 border-r border-white/10 bg-[#3a006b]/70 backdrop-blur-xl transition-all duration-200 md:block",
          collapsed ? "w-[64px]" : "w-[268px]",
        )}
      >
        <SidebarContent isCollapsed={collapsed} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in-0" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r border-white/10 bg-[#3a006b] animate-in slide-in-from-left duration-200">
            <SidebarContent isCollapsed={false} onCloseMobile={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 items-center gap-3 border-b border-white/10 px-3 md:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu className="size-4" />
          </Button>
          <LogoMark size={28} />
          <span className="font-bold text-white">{appName}</span>
        </div>
        {children}
      </main>

      <CommandPalette appName={appName} />

      <Dialog open={Boolean(renaming)} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("common.rename")}</DialogTitle>
            <DialogDescription>Give this chat a clearer name.</DialogDescription>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doRename()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenaming(null)}>{t("common.cancel")}</Button>
            <Button onClick={doRename}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("common.delete")}</DialogTitle>
            <DialogDescription>&ldquo;{deleting?.title}&rdquo; will be permanently removed from this device.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)}>{t("common.cancel")}</Button>
            <Button variant="destructive" onClick={doDelete}>{t("common.delete")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
