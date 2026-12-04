import { AppShell } from "@/components/app-shell";
import { LanguageProvider } from "@/components/language-provider";
import { listConversations, summarize } from "@/lib/conversations";
import { getSettings } from "@/lib/settings";
import { TooltipProvider } from "@/components/ui/tooltip";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [conversations, settings] = await Promise.all([listConversations(), getSettings()]);

  return (
    <LanguageProvider initialLang={settings.language}>
      <TooltipProvider delayDuration={250}>
        <AppShell
          initialConversations={conversations.map(summarize)}
          appName={settings.appName || "ZhanaAI"}
          hasKey={Boolean(settings.openrouterApiKey)}
        >
          {children}
        </AppShell>
      </TooltipProvider>
    </LanguageProvider>
  );
}
