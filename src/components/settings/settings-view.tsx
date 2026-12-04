"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  Moon,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ModelPicker } from "@/components/chat/model-picker";
import { cn } from "@/lib/utils";
import { LANGUAGES, useI18n } from "@/components/language-provider";
import type { PublicSettings } from "@/lib/settings";
import type { Lang } from "@/lib/i18n";

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-5">
      <div className="flex items-start gap-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-brand-300">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[13.5px] font-medium">{title}</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground/70">{description}</p>
        </div>
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function SettingsView({
  initialSettings,
  counts,
  dataPath,
}: {
  initialSettings: PublicSettings;
  counts: { conversations: number; docs: number; datasets: number; jobs: number; adapters: number };
  dataPath: string;
}) {
  const router = useRouter();
  const { lang, setLang, t } = useI18n();
  const [settings, setSettings] = React.useState(initialSettings);
  const [embeddingKey, setEmbeddingKey] = React.useState("");
  const [testing, setTesting] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [keyStatus, setKeyStatus] = React.useState<{ ok: boolean; message: string } | null>(null);

  const update = <K extends keyof PublicSettings>(key: K, value: PublicSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {
        defaultModel: settings.defaultModel,
        temperature: settings.temperature,
        ragEnabled: settings.ragEnabled,
        ragTopK: settings.ragTopK,
        embeddingProvider: settings.embeddingProvider,
        embeddingModel: settings.embeddingModel,
        embeddingBaseUrl: settings.embeddingBaseUrl,
        defaultSystemPrompt: settings.defaultSystemPrompt,
        ragInstructions: settings.ragInstructions,
        appName: settings.appName,
        language: settings.language ?? lang,
      };
      if (embeddingKey.trim()) patch.embeddingApiKey = embeddingKey.trim();

      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; settings?: PublicSettings };
      if (!res.ok) throw new Error(data.error ?? "Could not save settings");
      if (data.settings) setSettings(data.settings);
      setEmbeddingKey("");
      setDirty(false);
      toast.success("Settings saved");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const testKey = async () => {
    setTesting(true);
    setKeyStatus(null);
    try {
      const res = await fetch("/api/settings/test", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        info?: { label?: string; usage?: number };
      };
      if (!res.ok || !data.ok) {
        setKeyStatus({ ok: false, message: data.error ?? "Key could not be verified." });
      } else {
        const info = data.info ?? {};
        setKeyStatus({
          ok: true,
          message: `Connected${info.label ? ` · ${info.label}` : ""}${
            typeof info.usage === "number" ? ` · $${info.usage.toFixed(3)} used` : ""
          }`,
        });
      }
    } catch {
      setKeyStatus({ ok: false, message: "Network error while checking the key." });
    } finally {
      setTesting(false);
    }
  };

  const setTheme = (theme: "dark" | "light") => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    try {
      localStorage.setItem("aether-theme", theme);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <PageHeader
        eyebrow="Workspace"
        title={t("settings.title")}
        description={t("settings.description")}
      >
        <Button onClick={save} disabled={!dirty || saving} className="gap-1.5">
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
          {dirty ? t("settings.save") : t("settings.saved")}
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-3xl space-y-4 p-5 sm:p-6">
        <Section
          icon={KeyRound}
          title="Model provider"
          description="ZhanaAI talks to any model on OpenRouter using the key configured in the environment."
        >
          <div>
            <div className="flex items-center justify-between">
              <Label>OpenRouter API key</Label>
              {settings.hasOpenRouterKey ? (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="size-3" /> configured
                </Badge>
              ) : (
                <Badge variant="destructive">not configured</Badge>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
              <div className="min-w-0">
                <div className="font-mono text-[12px] text-foreground/85">
                  {settings.openrouterKeyHint || "OPENROUTER_API_KEY not set"}
                </div>
                <div className="mt-0.5 text-[10.5px] text-muted-foreground/60">
                  Loaded from <code className="text-brand-200">.env.local</code>. The key is never stored in
                  settings or sent to the browser.
                </div>
              </div>
              <Button variant="outline" onClick={testKey} disabled={testing || !settings.hasOpenRouterKey} className="shrink-0 gap-1.5">
                {testing ? <Loader2 className="size-3.5 animate-spin" /> : <Zap className="size-3.5" />}
                Test
              </Button>
            </div>
            {keyStatus && (
              <div
                className={cn(
                  "mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px]",
                  keyStatus.ok
                    ? "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-200/90"
                    : "border-red-500/20 bg-red-500/[0.06] text-red-200/90",
                )}
              >
                {keyStatus.ok ? (
                  <Check className="mt-0.5 size-3 shrink-0" />
                ) : (
                  <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                )}
                {keyStatus.message}
              </div>
            )}
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label>Default model</Label>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground/65">Used for new conversations.</p>
            </div>
            <ModelPicker
              value={settings.defaultModel}
              onChange={(model) => update("defaultModel", model)}
              hasKey={settings.hasOpenRouterKey}
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label>Default temperature</Label>
              <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] text-foreground/70">
                {settings.temperature.toFixed(2)}
              </span>
            </div>
            <Slider
              className="mt-3"
              value={[settings.temperature]}
              min={0}
              max={1.5}
              step={0.05}
              onValueChange={(values) => update("temperature", values[0])}
            />
          </div>
        </Section>

        <Section
          icon={SlidersHorizontal}
          title="Assistant defaults"
          description="The system prompt and retrieval behaviour applied to every new conversation."
        >
          <div>
            <Label htmlFor="default-prompt">Default system prompt</Label>
            <Textarea
              id="default-prompt"
              value={settings.defaultSystemPrompt}
              onChange={(e) => update("defaultSystemPrompt", e.target.value)}
              className="mt-1.5 min-h-[130px] text-[12.5px] leading-relaxed"
            />
          </div>

          <div>
            <Label htmlFor="rag-instructions">Retrieval instructions</Label>
            <Textarea
              id="rag-instructions"
              value={settings.ragInstructions}
              onChange={(e) => update("ragInstructions", e.target.value)}
              className="mt-1.5 min-h-[80px] text-[12.5px] leading-relaxed"
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label>Ground answers in knowledge by default</Label>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground/65">
                New chats will retrieve and cite your documents.
              </p>
            </div>
            <Switch checked={settings.ragEnabled} onCheckedChange={(v) => update("ragEnabled", v)} />
          </div>

          <div className={cn(!settings.ragEnabled && "pointer-events-none opacity-50")}>
            <div className="flex items-center justify-between">
              <Label>Passages per message</Label>
              <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[11px] text-foreground/70">
                top {settings.ragTopK}
              </span>
            </div>
            <Slider
              className="mt-3"
              value={[settings.ragTopK]}
              min={1}
              max={12}
              step={1}
              onValueChange={(values) => update("ragTopK", values[0])}
            />
          </div>
        </Section>

        <Section
          icon={Database}
          title="Embeddings"
          description="Local embeddings are private and instant. Point at an OpenAI-compatible endpoint for higher semantic recall."
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                {
                  id: "local" as const,
                  title: "Local (default)",
                  description: "Hashed TF-IDF vectors, 384 dims. No network, no cost.",
                },
                {
                  id: "remote" as const,
                  title: "OpenAI-compatible",
                  description: "Any /embeddings endpoint. Requires a key and base URL.",
                },
              ]
            ).map((option) => (
              <button
                key={option.id}
                onClick={() => update("embeddingProvider", option.id)}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  settings.embeddingProvider === option.id
                    ? "border-brand-500/40 bg-brand-500/10"
                    : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16]",
                )}
              >
                <div className="flex items-center gap-1.5 text-[12px] font-medium">
                  {settings.embeddingProvider === option.id && <Check className="size-3 text-brand-300" />}
                  {option.title}
                </div>
                <div className="mt-1 text-[10px] leading-snug text-muted-foreground/65">
                  {option.description}
                </div>
              </button>
            ))}
          </div>

          {settings.embeddingProvider === "remote" && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="embed-base">Base URL</Label>
                <Input
                  id="embed-base"
                  value={settings.embeddingBaseUrl}
                  onChange={(e) => update("embeddingBaseUrl", e.target.value)}
                  className="mt-1.5 font-mono text-[12px]"
                  placeholder="https://api.openai.com/v1"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="embed-model">Model</Label>
                  <Input
                    id="embed-model"
                    value={settings.embeddingModel}
                    onChange={(e) => update("embeddingModel", e.target.value)}
                    className="mt-1.5 font-mono text-[12px]"
                    placeholder="text-embedding-3-small"
                  />
                </div>
                <div>
                  <Label htmlFor="embed-key">API key</Label>
                  <Input
                    id="embed-key"
                    type="password"
                    value={embeddingKey}
                    onChange={(e) => {
                      setEmbeddingKey(e.target.value);
                      setDirty(true);
                    }}
                    placeholder={settings.embeddingKeyHint || "sk-…"}
                    className="mt-1.5 font-mono text-[12px]"
                    autoComplete="off"
                  />
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground/60">
                Existing local embeddings stay valid; new documents use the remote provider.
              </p>
            </div>
          )}
        </Section>

        <Section icon={Palette} title="Appearance" description="Theme, language and workspace identity.">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label>Theme</Label>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground/65">Dark is tuned for long sessions.</p>
            </div>
            <div className="flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              <button
                onClick={() => setTheme("dark")}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-foreground/80 transition hover:bg-white/[0.06]"
              >
                <Moon className="size-3.5" /> Dark
              </button>
              <button
                onClick={() => setTheme("light")}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] text-foreground/80 transition hover:bg-white/[0.06]"
              >
                <Sun className="size-3.5" /> Light
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label>{t("settings.language")}</Label>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground/65">{t("settings.languageDesc")}</p>
            </div>
            <div className="flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              {LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setLang(l.id as Lang);
                    update("language" as keyof PublicSettings, l.id as any);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-[11.5px] transition hover:bg-white/[0.06]",
                    (settings.language ?? lang) === l.id ? "bg-gold/20 text-gold" : "text-foreground/80",
                  )}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="app-name">Workspace name</Label>
            <Input
              id="app-name"
              value={settings.appName}
              onChange={(e) => update("appName", e.target.value)}
              className="mt-1.5 max-w-[240px]"
              maxLength={40}
            />
          </div>
        </Section>

        <Section
          icon={Database}
          title="Local data"
          description="Everything lives on this machine as plain JSON. No account, no cloud sync."
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              { label: "Chats", value: counts.conversations },
              { label: "Docs", value: counts.docs },
              { label: "Datasets", value: counts.datasets },
              { label: "Runs", value: counts.jobs },
              { label: "Adapters", value: counts.adapters },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
                <div className="text-[15px] font-semibold leading-none">{item.value}</div>
                <div className="mt-1 text-[9.5px] uppercase tracking-wider text-muted-foreground/55">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5">
            <div className="text-[9.5px] uppercase tracking-wider text-muted-foreground/55">Data directory</div>
            <code className="mt-1 block break-all font-mono text-[10.5px] text-muted-foreground/80">{dataPath}</code>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/15 bg-amber-500/[0.04] px-3 py-2 text-[10.5px] leading-relaxed text-amber-200/75">
            <Sparkles className="mt-0.5 size-3 shrink-0" />
            Back up this folder to move your workspace. The OpenRouter key lives in <code className="text-amber-100">.env.local</code> (gitignored), not in this data folder.
          </div>
        </Section>

        <div className="flex items-center justify-end gap-2 pb-2">
          <Button variant="ghost" onClick={() => router.refresh()}>
            Discard
          </Button>
          <Button onClick={save} disabled={!dirty || saving} className="gap-1.5">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
