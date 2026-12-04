"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileJson,
  FlaskConical,
  Layers,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
  TriangleAlert,
  Wand2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ModelPicker } from "@/components/chat/model-picker";
import { cn, formatNumber, shortModelName, timeAgo } from "@/lib/utils";
import type { JobLog, TrainMethod, TrainingConfig, TrainingJob } from "@/lib/types";

export interface DatasetSummary {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  stats: { examples: number; pairs: number; tokens: number; avgTokens: number };
  preview: { user: string; assistant: string }[];
}

export interface AdapterSummary {
  id: string;
  name: string;
  jobId: string;
  baseModel: string;
  datasetName: string;
  createdAt: number;
  exampleCount: number;
  keywords: string[];
  styleNotes: string[];
}

export interface ConversationOption {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: number;
}

const METHODS: { id: TrainMethod; label: string; description: string }[] = [
  { id: "lora", label: "LoRA", description: "Low-rank adapter — fast, efficient, recommended." },
  { id: "sft", label: "Full SFT", description: "Supervised fine-tune of the whole model." },
  { id: "dpo", label: "DPO", description: "Preference optimization from ranked responses." },
];

function StatusPill({ status }: { status: TrainingJob["status"] }) {
  if (status === "running")
    return (
      <Badge variant="default" className="gap-1.5">
        <span className="size-1.5 animate-pulse rounded-full bg-brand-300" /> running
      </Badge>
    );
  if (status === "completed") return <Badge variant="success">completed</Badge>;
  if (status === "failed") return <Badge variant="destructive">failed</Badge>;
  return <Badge variant="secondary">queued</Badge>;
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="panel flex items-center gap-3 p-4">
      <div className="grid size-9 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-brand-300">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <div className="text-[17px] font-semibold leading-none tracking-tight">{value}</div>
        <div className="mt-1 truncate text-[10.5px] text-muted-foreground/70">
          {label} · {hint}
        </div>
      </div>
    </div>
  );
}

function LogLine({ log }: { log: JobLog }) {
  const time = new Date(log.at).toLocaleTimeString([], { hour12: false });
  const color =
    log.level === "error"
      ? "text-red-300"
      : log.level === "success"
        ? "text-emerald-300"
        : log.level === "warn"
          ? "text-amber-300"
          : "text-muted-foreground/80";
  return (
    <div className="flex gap-2">
      <span className="shrink-0 text-muted-foreground/40">{time}</span>
      <span className={cn("min-w-0 break-words", color)}>{log.message}</span>
    </div>
  );
}

export function TrainingView({
  initialDatasets,
  initialJobs,
  initialAdapters,
  conversations,
  defaultModel,
  hasKey,
}: {
  initialDatasets: DatasetSummary[];
  initialJobs: TrainingJob[];
  initialAdapters: AdapterSummary[];
  conversations: ConversationOption[];
  defaultModel: string;
  hasKey: boolean;
}) {
  const router = useRouter();
  const [datasets, setDatasets] = React.useState(initialDatasets);
  const [jobs, setJobs] = React.useState(initialJobs);
  const [adapters, setAdapters] = React.useState(initialAdapters);
  const [tab, setTab] = React.useState("datasets");

  const [datasetOpen, setDatasetOpen] = React.useState(false);
  const [source, setSource] = React.useState<"conversations" | "jsonl">("conversations");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [jsonl, setJsonl] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const [trainOpen, setTrainOpen] = React.useState(false);
  const [trainDataset, setTrainDataset] = React.useState<DatasetSummary | null>(null);
  const [runName, setRunName] = React.useState("");
  const [config, setConfig] = React.useState<TrainingConfig>({
    baseModel: defaultModel,
    method: "lora",
    epochs: 3,
    learningRate: 0.0002,
    batchSize: 8,
    loraRank: 16,
  });
  const [starting, setStarting] = React.useState(false);

  const [jobId, setJobId] = React.useState<string | null>(null);
  const [liveJob, setLiveJob] = React.useState<TrainingJob | null>(null);
  const [deleteDataset, setDeleteDataset] = React.useState<DatasetSummary | null>(null);
  const [usingAdapter, setUsingAdapter] = React.useState<string | null>(null);
  const logRef = React.useRef<HTMLDivElement>(null);

  const running = jobs.filter((j) => j.status === "running" || j.status === "queued").length;
  const totalExamples = datasets.reduce((sum, d) => sum + d.stats.examples, 0);

  const refreshDatasets = async () => {
    const res = await fetch("/api/training/datasets", { cache: "no-store" });
    if (res.ok) setDatasets((await res.json()).datasets ?? []);
  };
  const refreshJobs = async () => {
    const res = await fetch("/api/training/jobs", { cache: "no-store" });
    if (res.ok) setJobs((await res.json()).jobs ?? []);
  };
  const refreshAdapters = async () => {
    const res = await fetch("/api/adapters", { cache: "no-store" });
    if (res.ok) setAdapters((await res.json()).adapters ?? []);
  };

  React.useEffect(() => {
    if (!jobId) return;
    let closed = false;
    const source = new EventSource(`/api/training/jobs/${jobId}/stream`);
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "job" && data.job) {
          setLiveJob(data.job);
          setJobs((prev) => prev.map((j) => (j.id === data.job.id ? data.job : j)));
          if (data.job.status === "completed" || data.job.status === "failed") {
            source.close();
            if (!closed) {
              closed = true;
              refreshAdapters();
              if (data.job.status === "completed") toast.success("Training finished — adapter ready.");
              else toast.error("Training failed. Check the logs.");
            }
          }
        }
      } catch {
        /* ignore */
      }
    };
    source.onerror = () => source.close();
    return () => {
      closed = true;
      source.close();
    };
  }, [jobId]);

  React.useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [liveJob?.logs.length]);

  const createDataset = async () => {
    if (!name.trim()) {
      toast.error("Give the dataset a name.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/training/datasets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          conversationIds: source === "conversations" ? selected : undefined,
          jsonl: source === "jsonl" ? jsonl : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not create dataset");
      setDatasetOpen(false);
      setName("");
      setDescription("");
      setSelected([]);
      setJsonl("");
      await refreshDatasets();
      toast.success(`Dataset created with ${data.stats?.examples ?? 0} examples.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create dataset");
    } finally {
      setCreating(false);
    }
  };

  const openTrain = (dataset: DatasetSummary) => {
    setTrainDataset(dataset);
    setRunName(`${dataset.name} run`);
    setTrainOpen(true);
  };

  const startTraining = async () => {
    if (!trainDataset) return;
    setStarting(true);
    try {
      const res = await fetch("/api/training/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ datasetId: trainDataset.id, name: runName, config }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not start training");
      setTrainOpen(false);
      setTab("runs");
      await refreshJobs();
      setLiveJob(data.job);
      setJobId(data.job.id);
      toast.success("Training job queued.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start training");
    } finally {
      setStarting(false);
    }
  };

  const removeDataset = async () => {
    if (!deleteDataset) return;
    const id = deleteDataset.id;
    setDeleteDataset(null);
    setDatasets((prev) => prev.filter((d) => d.id !== id));
    await fetch(`/api/training/datasets/${id}`, { method: "DELETE" }).catch(() => undefined);
    toast.success("Dataset deleted");
  };

  const openJob = async (job: TrainingJob) => {
    setJobId(job.id);
    setLiveJob(job);
    const res = await fetch(`/api/training/jobs/${job.id}`, { cache: "no-store" });
    if (res.ok) setLiveJob((await res.json()).job);
  };

  const useAdapter = async (adapter: AdapterSummary) => {
    setUsingAdapter(adapter.id);
    try {
      const created = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: adapter.baseModel }),
      });
      const data = await created.json();
      const id = data.conversation?.id;
      if (!id) throw new Error("Could not create conversation");
      await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adapterId: adapter.id }),
      });
      router.push(`/chat/${id}`);
    } catch {
      toast.error("Could not start a chat with this adapter.");
    } finally {
      setUsingAdapter(null);
    }
  };

  const jsonlPlaceholder = `{"messages":[{"role":"user","content":"..."},{"role":"assistant","content":"..."}]}
{"messages":[{"role":"system","content":"You are..."},{"role":"user","content":"..."},{"role":"assistant","content":"..."}]}`;

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <PageHeader
        eyebrow="Adaptation"
        title="Training"
        description="Turn your best conversations into datasets, run a local adapter job, then use the learned style in any chat."
      >
        <Button variant="outline" size="sm" onClick={() => setDatasetOpen(true)} className="gap-1.5">
          <Plus className="size-3.5" /> Dataset
        </Button>
        <Button
          size="sm"
          className="gap-1.5"
          onClick={() => (datasets.length ? openTrain(datasets[0]) : setDatasetOpen(true))}
        >
          <Play className="size-3.5" /> New run
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={BookOpen} label="Datasets" value={String(datasets.length)} hint="curated" />
          <StatCard icon={Layers} label="Examples" value={formatNumber(totalExamples)} hint="trainable" />
          <StatCard icon={Activity} label="Active runs" value={String(running)} hint="in flight" />
          <StatCard icon={Sparkles} label="Adapters" value={String(adapters.length)} hint="ready to use" />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="datasets">
                Datasets
                <span className="ml-1 rounded bg-white/[0.06] px-1 text-[10px]">{datasets.length}</span>
              </TabsTrigger>
              <TabsTrigger value="runs">
                Runs
                <span className="ml-1 rounded bg-white/[0.06] px-1 text-[10px]">{jobs.length}</span>
              </TabsTrigger>
              <TabsTrigger value="adapters">
                Adapters
                <span className="ml-1 rounded bg-white/[0.06] px-1 text-[10px]">{adapters.length}</span>
              </TabsTrigger>
            </TabsList>
            <div className="hidden items-center gap-1.5 text-[10.5px] text-muted-foreground/60 sm:flex">
              <Cpu className="size-3" /> runs locally · no GPU required
            </div>
          </div>

          <TabsContent value="datasets" className="space-y-3">
            {datasets.length === 0 ? (
              <div className="panel flex flex-col items-center px-6 py-16 text-center">
                <div className="grid size-12 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-brand-300">
                  <BookOpen className="size-5" />
                </div>
                <h3 className="mt-4 text-[14px] font-medium">No datasets yet</h3>
                <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground/75">
                  Build a dataset from your conversations or paste JSONL. Datasets are validated, split and
                  exported as training artifacts.
                </p>
                <Button size="sm" className="mt-4 gap-1.5" onClick={() => setDatasetOpen(true)}>
                  <Plus className="size-3.5" /> Create dataset
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {datasets.map((dataset) => (
                  <div key={dataset.id} className="panel group flex flex-col p-4 transition hover:border-white/[0.12]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <FileJson className="size-3.5 shrink-0 text-brand-300" />
                          <h3 className="truncate text-[13px] font-medium">{dataset.name}</h3>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground/70">
                          {dataset.description || "No description."}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label="Dataset actions">
                            <span className="text-[16px] leading-none">···</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => openTrain(dataset)}>
                            <Play /> Start training
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <a href={`/api/training/datasets/${dataset.id}/export`} download>
                              <Download /> Export JSONL
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-300 focus:bg-red-500/10"
                            onClick={() => setDeleteDataset(dataset)}
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{dataset.stats.examples} examples</Badge>
                      <Badge variant="secondary">{formatNumber(dataset.stats.tokens)} tokens</Badge>
                      <Badge variant="secondary">{timeAgo(dataset.updatedAt)}</Badge>
                    </div>

                    {dataset.preview[0] && (
                      <div className="mt-3 space-y-1 rounded-lg border border-white/[0.05] bg-black/20 p-2.5">
                        <div className="truncate text-[10px] text-brand-200/80">
                          U: {dataset.preview[0].user}
                        </div>
                        <div className="line-clamp-2 text-[10px] text-muted-foreground/60">
                          A: {dataset.preview[0].assistant}
                        </div>
                      </div>
                    )}

                    <div className="mt-auto flex items-center gap-2 pt-3">
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openTrain(dataset)}>
                        <Play className="size-3" /> Train
                      </Button>
                      <a
                        href={`/api/training/datasets/${dataset.id}/export`}
                        download
                        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] text-muted-foreground transition hover:bg-white/[0.06] hover:text-foreground"
                      >
                        <Download className="size-3" /> Export
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="runs" className="space-y-2">
            {jobs.length === 0 ? (
              <div className="panel flex flex-col items-center px-6 py-16 text-center">
                <div className="grid size-12 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-brand-300">
                  <FlaskConical className="size-5" />
                </div>
                <h3 className="mt-4 text-[14px] font-medium">No training runs</h3>
                <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground/75">
                  Start a run from a dataset. Jobs stream live logs, metrics and produce a reusable adapter.
                </p>
              </div>
            ) : (
              jobs.map((job) => (
                <button
                  key={job.id}
                  onClick={() => openJob(job)}
                  className="panel flex w-full items-center gap-4 p-4 text-left transition hover:border-white/[0.13] hover:bg-white/[0.03]"
                >
                  <div
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg border",
                      job.status === "running"
                        ? "border-brand-500/30 bg-brand-500/10 text-brand-300"
                        : job.status === "completed"
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                          : job.status === "failed"
                            ? "border-red-500/25 bg-red-500/10 text-red-300"
                            : "border-white/[0.08] bg-white/[0.03] text-muted-foreground",
                    )}
                  >
                    {job.status === "running" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : job.status === "completed" ? (
                      <CheckCircle2 className="size-4" />
                    ) : job.status === "failed" ? (
                      <XCircle className="size-4" />
                    ) : (
                      <Clock className="size-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[12.5px] font-medium">{job.name}</span>
                      <StatusPill status={job.status} />
                      <span className="text-[10px] text-muted-foreground/60">
                        {job.config.method.toUpperCase()} · {shortModelName(job.config.baseModel)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <Progress value={job.progress} className="max-w-[280px]" />
                      <span className="text-[10px] text-muted-foreground/60">{job.stage}</span>
                    </div>
                    <div className="mt-1 text-[10px] text-muted-foreground/50">
                      {job.datasetName} · {timeAgo(job.createdAt)}
                      {job.metrics ? ` · val loss ${job.metrics.valLoss}` : ""}
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground/40" />
                </button>
              ))
            )}
          </TabsContent>

          <TabsContent value="adapters" className="space-y-3">
            {adapters.length === 0 ? (
              <div className="panel flex flex-col items-center px-6 py-16 text-center">
                <div className="grid size-12 place-items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-brand-300">
                  <Wand2 className="size-5" />
                </div>
                <h3 className="mt-4 text-[14px] font-medium">No adapters yet</h3>
                <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground/75">
                  Complete a training run to produce an adapter. Adapters inject learned style and
                  few-shot examples into new chats.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {adapters.map((adapter) => (
                  <div key={adapter.id} className="panel overflow-hidden">
                    <div className="h-0.5 w-full brand-gradient" />
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-[13px] font-medium">{adapter.name}</h3>
                          <p className="mt-0.5 text-[10.5px] text-muted-foreground/65">
                            {shortModelName(adapter.baseModel)} · {adapter.exampleCount} examples ·{" "}
                            {timeAgo(adapter.createdAt)}
                          </p>
                        </div>
                        <Badge variant="success">ready</Badge>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {adapter.keywords.slice(0, 6).map((keyword) => (
                          <span
                            key={keyword}
                            className="rounded-full border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[9.5px] text-muted-foreground/75"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>

                      <ul className="mt-3 space-y-1">
                        {adapter.styleNotes.slice(0, 3).map((note) => (
                          <li key={note} className="flex gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground/75">
                            <Sparkles className="mt-0.5 size-2.5 shrink-0 text-brand-300/70" />
                            {note}
                          </li>
                        ))}
                      </ul>

                      <Button
                        size="sm"
                        className="mt-3 w-full gap-1.5"
                        onClick={() => useAdapter(adapter)}
                        disabled={usingAdapter === adapter.id}
                      >
                        {usingAdapter === adapter.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="size-3.5" />
                        )}
                        Start chat with adapter
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="panel p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium">
            <FlaskConical className="size-3.5 text-brand-300" /> What a run actually does
          </div>
          <div className="mt-3 grid gap-3 text-[10.5px] leading-relaxed text-muted-foreground/75 sm:grid-cols-4">
            <div>
              <div className="mb-1 font-medium text-foreground/80">1 · Validate</div>
              Every example is checked for a complete user → assistant pair and tokenized.
            </div>
            <div>
              <div className="mb-1 font-medium text-foreground/80">2 · Split &amp; export</div>
              A deterministic 90/10 split is written to train.jsonl / val.jsonl with a manifest.
            </div>
            <div>
              <div className="mb-1 font-medium text-foreground/80">3 · Learn style</div>
              The trainer extracts a style profile, keywords and nearest-neighbour exemplars.
            </div>
            <div>
              <div className="mb-1 font-medium text-foreground/80">4 · Use it</div>
              Select the adapter in any chat to inject its style notes and few-shot examples.
            </div>
          </div>
        </div>
      </div>

      {/* New dataset */}
      <Dialog open={datasetOpen} onOpenChange={setDatasetOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>New dataset</DialogTitle>
            <DialogDescription>
              Curate training examples from your own conversations, or import JSONL.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ds-name">Name</Label>
                <Input
                  id="ds-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Support tone v1"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="ds-desc">Description</Label>
                <Input
                  id="ds-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional"
                  className="mt-1.5"
                />
              </div>
            </div>

            <div className="flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              {(
                [
                  { id: "conversations", label: "From conversations", icon: BookOpen },
                  { id: "jsonl", label: "Paste JSONL", icon: FileJson },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  onClick={() => setSource(option.id)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] transition",
                    source === option.id
                      ? "bg-white/[0.08] text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <option.icon className="size-3.5" />
                  {option.label}
                </button>
              ))}
            </div>

            {source === "conversations" ? (
              <div className="scroll-thin max-h-[240px] space-y-1 overflow-y-auto rounded-xl border border-white/[0.07] bg-white/[0.02] p-1.5">
                {conversations.length === 0 && (
                  <div className="px-3 py-8 text-center text-[11.5px] text-muted-foreground">
                    No conversations yet. Chat first, then come back.
                  </div>
                )}
                {conversations.map((conversation) => {
                  const checked = selected.includes(conversation.id);
                  return (
                    <button
                      key={conversation.id}
                      onClick={() =>
                        setSelected((prev) =>
                          checked ? prev.filter((id) => id !== conversation.id) : [...prev, conversation.id],
                        )
                      }
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition",
                        checked ? "bg-brand-500/10" : "hover:bg-white/[0.04]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-4 shrink-0 place-items-center rounded border",
                          checked ? "border-brand-400 bg-brand-500/25" : "border-white/15",
                        )}
                      >
                        {checked && <CheckCircle2 className="size-3 text-brand-200" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-foreground/85">
                        {conversation.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted-foreground/60">
                        {conversation.messageCount} msgs
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Textarea
                value={jsonl}
                onChange={(e) => setJsonl(e.target.value)}
                placeholder={jsonlPlaceholder}
                className="scroll-thin h-[220px] font-mono text-[11px] leading-relaxed"
              />
            )}

            <p className="text-[10.5px] leading-relaxed text-muted-foreground/60">
              Accepted JSONL shapes: <code className="text-brand-200">{"{messages:[…]}"}</code>,{" "}
              <code className="text-brand-200">{"{prompt, completion}"}</code> or{" "}
              <code className="text-brand-200">{"{instruction, output}"}</code>. Examples without an
              assistant turn are skipped.
            </p>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDatasetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createDataset} disabled={creating} className="gap-1.5">
              {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Create dataset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start training */}
      <Dialog open={trainOpen} onOpenChange={setTrainOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Start a training run</DialogTitle>
            <DialogDescription>
              {trainDataset
                ? `${trainDataset.stats.examples} examples · ${formatNumber(trainDataset.stats.tokens)} tokens`
                : "Pick a dataset first."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="run-name">Run name</Label>
              <Input
                id="run-name"
                value={runName}
                onChange={(e) => setRunName(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label>Method</Label>
              <div className="mt-1.5 grid gap-1.5 sm:grid-cols-3">
                {METHODS.map((method) => (
                  <button
                    key={method.id}
                    onClick={() => setConfig((c) => ({ ...c, method: method.id }))}
                    className={cn(
                      "rounded-lg border p-2.5 text-left transition",
                      config.method === method.id
                        ? "border-brand-500/40 bg-brand-500/10"
                        : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16]",
                    )}
                  >
                    <div className="text-[11.5px] font-medium">{method.label}</div>
                    <div className="mt-0.5 text-[9.5px] leading-snug text-muted-foreground/65">
                      {method.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Base model</Label>
              <div className="mt-1.5">
                <ModelPicker
                  value={config.baseModel}
                  onChange={(model) => setConfig((c) => ({ ...c, baseModel: model }))}
                  hasKey={hasKey}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="epochs">Epochs</Label>
                <Input
                  id="epochs"
                  type="number"
                  min={1}
                  max={12}
                  value={config.epochs}
                  onChange={(e) => setConfig((c) => ({ ...c, epochs: Number(e.target.value) || 1 }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="batch">Batch size</Label>
                <Input
                  id="batch"
                  type="number"
                  min={1}
                  max={64}
                  value={config.batchSize}
                  onChange={(e) => setConfig((c) => ({ ...c, batchSize: Number(e.target.value) || 1 }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lr">Learning rate</Label>
                <Input
                  id="lr"
                  type="number"
                  step={0.00005}
                  min={0.000001}
                  max={0.01}
                  value={config.learningRate}
                  onChange={(e) => setConfig((c) => ({ ...c, learningRate: Number(e.target.value) || 0.0002 }))}
                  className="mt-1.5 font-mono text-[12px]"
                />
              </div>
              <div>
                <Label htmlFor="rank">LoRA rank</Label>
                <Input
                  id="rank"
                  type="number"
                  min={1}
                  max={128}
                  value={config.loraRank}
                  onChange={(e) => setConfig((c) => ({ ...c, loraRank: Number(e.target.value) || 16 }))}
                  className="mt-1.5"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setTrainOpen(false)}>
              Cancel
            </Button>
            <Button onClick={startTraining} disabled={starting || !trainDataset} className="gap-1.5">
              {starting ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              Start training
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Job detail */}
      <Dialog open={Boolean(jobId)} onOpenChange={(open) => !open && setJobId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              {liveJob?.name ?? "Training run"}
              {liveJob && <StatusPill status={liveJob.status} />}
            </DialogTitle>
            <DialogDescription>
              {liveJob
                ? `${liveJob.datasetName} · ${liveJob.config.method.toUpperCase()} · ${shortModelName(
                    liveJob.config.baseModel,
                  )}`
                : "Loading run…"}
            </DialogDescription>
          </DialogHeader>

          {liveJob && (
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[10.5px] text-muted-foreground/70">
                  <span>{liveJob.stage}</span>
                  <span>{liveJob.progress}%</span>
                </div>
                <Progress value={liveJob.progress} />
              </div>

              {liveJob.metrics && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Train", value: String(liveJob.metrics.trainExamples) },
                    { label: "Val", value: String(liveJob.metrics.valExamples) },
                    { label: "Loss", value: liveJob.metrics.loss.toFixed(4) },
                    { label: "Val loss", value: liveJob.metrics.valLoss.toFixed(4) },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
                      <div className="text-[9.5px] uppercase tracking-wider text-muted-foreground/55">
                        {metric.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[13px] text-foreground/90">{metric.value}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-black/40">
                <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2 text-[10px] text-muted-foreground/60">
                  <Terminal className="size-3" /> training log
                  {liveJob.status === "running" && (
                    <span className="ml-auto flex items-center gap-1.5 text-brand-300/80">
                      <Loader2 className="size-3 animate-spin" /> live
                    </span>
                  )}
                </div>
                <div ref={logRef} className="scroll-thin h-[190px] overflow-y-auto p-3 font-mono text-[10.5px] leading-relaxed">
                  {liveJob.logs.length === 0 && (
                    <div className="text-muted-foreground/40">Waiting for the trainer…</div>
                  )}
                  {liveJob.logs.map((log, i) => (
                    <LogLine key={`${log.at}-${i}`} log={log} />
                  ))}
                </div>
              </div>

              {liveJob.error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-3 py-2 text-[11.5px] text-red-200/90">
                  <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                  {liveJob.error}
                </div>
              )}

              {liveJob.artifact && (
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/55">
                    Artifacts
                  </div>
                  <div className="mt-1.5 space-y-1 font-mono text-[10px] text-muted-foreground/70">
                    <div className="truncate">train.jsonl · {liveJob.metrics?.trainExamples} rows</div>
                    <div className="truncate">val.jsonl · {liveJob.metrics?.valExamples} rows</div>
                    <div className="truncate">manifest.json · {liveJob.config.method.toUpperCase()} r{liveJob.config.loraRank}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete dataset */}
      <Dialog open={Boolean(deleteDataset)} onOpenChange={(open) => !open && setDeleteDataset(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete dataset?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleteDataset?.name}&rdquo; and its {deleteDataset?.stats.examples} examples will be
              removed. Existing adapters are kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteDataset(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={removeDataset}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
