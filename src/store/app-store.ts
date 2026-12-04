"use client";

import { create } from "zustand";
import type { ConversationSummary } from "@/lib/types";

interface AppStore {
  conversations: ConversationSummary[];
  setConversations: (conversations: ConversationSummary[]) => void;
  refresh: () => Promise<void>;
  remove: (id: string) => void;
  rename: (id: string, title: string) => void;
  togglePin: (id: string, pinned: boolean) => void;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  conversations: [],
  setConversations: (conversations) => set({ conversations }),
  refresh: async () => {
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { conversations: ConversationSummary[] };
      set({ conversations: data.conversations });
    } catch {
      /* offline */
    }
  },
  remove: (id) =>
    set((state) => ({ conversations: state.conversations.filter((c) => c.id !== id) })),
  rename: (id, title) =>
    set((state) => ({
      conversations: state.conversations.map((c) => (c.id === id ? { ...c, title } : c)),
    })),
  togglePin: (id, pinned) =>
    set((state) => ({
      conversations: state.conversations
        .map((c) => (c.id === id ? { ...c, pinned } : c))
        .sort(
          (a, b) =>
            Number(b.pinned ?? false) - Number(a.pinned ?? false) || b.updatedAt - a.updatedAt,
        ),
    })),
  activeId: null,
  setActiveId: (activeId) => set({ activeId }),
  commandOpen: false,
  setCommandOpen: (commandOpen) => set({ commandOpen }),
}));
