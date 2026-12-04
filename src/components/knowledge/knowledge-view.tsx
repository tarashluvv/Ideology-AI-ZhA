"use client";

import * as React from "react";
import {
  BookOpen,
  Database,
  FileJson,
  FileText,
  Globe,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/page-header";
import { cn, formatBytes, formatNumber, timeAgo } from "@/lib/utils";
import type { Chunk, KnowledgeDoc, SourceRef } from "@/lib/types";

const TEXT_EXT = /\.(txt|md|mdx|csv|tsv|json|jsonl|html|htm|xml|yml|yaml|ts|tsx|js|jsx|py|css|sql|log)$/i;

function DocIcon({ doc }: { doc: KnowledgeDoc }) {
  const Icon = doc.type.startsWith("url") ? Globe : doc.type.includes("json") ? FileJson : FileText;
  return (
    <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-brand-300">
      <Icon className="size-4" />
    </div>
  );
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

export function KnowledgeView({
  initialDocs,
  initialStats,
}: {
  initialDocs: KnowledgeDoc[];
  initialStats: { docs: number; chunks: number; tokens: number; bytes: number };
}) {
  const [docs, setDocs] = React.useState(initialDocs);
  const [stats, setStats] = React.useState(initialStats);
  const [dragging, setDragging] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null);
  const [urlOpen, setUrlOpen] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [urlBusy, setUrlBusy] = React.useState(false);
  const [deleting, setDeleting] = React.useState<KnowledgeDoc | null>(null);
  const [viewing, setViewing] = React.useState<KnowledgeDoc | null>(null);
  const [chunks, setChunks] = React.useState<Chunk[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);
  const [results, setResults] = React.useState<SourceRef[] | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const reload = async () => {
    const res = await fetch("/api/knowledge", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setDocs(data.docs ?? []);
    setStats(data.stats ?? { docs: 0, chunks: 0, tokens: 0, bytes: 0 });
  };

  const uploadFiles = async (files: File[]) => {
    const usable = files.filter((f) => TEXT_EXT.test(f.name) || f.type.startsWith("text/"));
    const rejected = files.length - usable.length;
    if (rejected > 0) {
      toast.error(`${rejected} file${rejected === 1 ? "" : "s"} skipped — upload text, markdown, CSV, JSON or HTML.`);
    }
    if (!usable.length) return;

    setBusy(true);
    setProgress({ done: 0, total: usable.length });
    let added = 0;
    for (const [index, file] of usable.entries()) {
      try {
        const text = await file.text();
        const res = await fetch("/api/knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, text, type: file.type || "text/plain", source: "upload" }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          toast.error(`${file.name}: ${data.error ?? "could not ingest"}`);
        } else {
          added += 1;
        }
      } catch {
        toast.error(`${file.name} could not be read.`);
      }
      setProgress({ done: index + 1, total: usable.length });
    }
    await reload();
    setBusy(false);
    setProgress(null);
    if (added) toast.success(`${added} document${added === 1 ? "" : "s"} indexed and ready for retrieval.`);
  };

  const addUrl = async () => {
    if (!url.trim()) return;
    setUrlBusy(true);
    try {
      const res = await fetch("/api/knowledge/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not add that URL");
      setUrl("");
      setUrlOpen(false);
      await reload();
      toast.success("Page imported and indexed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add that URL");
    } finally {
      setUrlBusy(false);
    }
  };

  const removeDoc = async () => {
    if (!deleting) return;
    const id = deleting.id;
    setDeleting(null);
    setDocs((prev) => prev.filter((d) => d.id !== id));
    const res = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      toast.success("Document removed");
    }
    await reload();
  };

  const openChunks = async (doc: KnowledgeDoc) => {
    setViewing(doc);
    setChunks(null);
    const res = await fetch(`/api/knowledge/${doc.id}`);
    if (res.ok) {
      const data = await res.json();
      setChunks(data.chunks ?? []);
    } else {
      setChunks([]);
    }
  };

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch("/api/knowledge/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, topK: 6 }),
      });
      const data = await res.json();
      setResults(data.results ?? []);
    } catch {
      toast.error("Search failed");
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <PageHeader
        eyebrow="Retrieval"
        title="Knowledge base"
        description="Upload documents or import pages. Every answer can be grounded in this material with inline citations."
      >
        <Button variant="outline" size="sm" onClick={() => setUrlOpen(true)} className="gap-1.5">
          <Globe className="size-3.5" /> Add URL
        </Button>
        <Button size="sm" onClick={() => fileRef.current?.click()} className="gap-1.5" disabled={busy}>
          <Upload className="size-3.5" /> Upload
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-6xl space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={BookOpen} label="Documents" value={formatNumber(stats.docs)} hint="indexed" />
          <StatCard icon={Layers} label="Chunks" value={formatNumber(stats.chunks)} hint="embedded" />
          <StatCard icon={Database} label="Tokens" value={formatNumber(stats.tokens)} hint="searchable" />
          <StatCard icon={Upload} label="Storage" value={formatBytes(stats.bytes)} hint="on device" />
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <input
              ref={fileRef}
              type="file"
              multiple
              className="hidden"
              accept=".txt,.md,.mdx,.csv,.tsv,.json,.jsonl,.html,.htm,.xml,.yml,.yaml,.ts,.tsx,.js,.jsx,.py,.css,.sql,.log,text/*"
              onChange={async (e) => {
                if (e.target.files) await uploadFiles(Array.from(e.target.files));
                e.target.value = "";
              }}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setDragging(false);
                await uploadFiles(Array.from(e.dataTransfer.files));
              }}
              onClick={() => !busy && fileRef.current?.click()}
              className={cn(
                "group relative cursor-pointer overflow-hidden rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.015] px-6 py-8 text-center transition-all",
                "hover:border-brand-500/30 hover:bg-brand-500/[0.03]",
                dragging && "border-brand-400/60 bg-brand-500/[0.06]",
              )}
            >
              <div className="mx-auto grid size-11 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-brand-300 transition group-hover:border-brand-500/30 group-hover:bg-brand-500/10">
                {busy ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
              </div>
              <div className="mt-3 text-[13px] font-medium">
                {busy ? "Indexing documents…" : "Drop files here, or click to browse"}
              </div>
              <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground/70">
                Text, Markdown, CSV, JSON, HTML and source files. Chunked and embedded locally — nothing
                leaves this machine.
              </p>
              {progress && (
                <div className="mx-auto mt-4 max-w-xs">
                  <Progress value={(progress.done / Math.max(1, progress.total)) * 100} />
                  <div className="mt-1.5 text-[10px] text-muted-foreground/60">
                    {progress.done} / {progress.total} files
                  </div>
                </div>
              )}
            </div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <div className="text-[12px] font-medium text-foreground/85">Documents</div>
                <Badge variant="secondary">{docs.length}</Badge>
              </div>
              {docs.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <BookOpen className="mx-auto mb-2 size-5 text-muted-foreground/40" />
                  <p className="text-[12px] text-muted-foreground">No documents indexed yet.</p>
                  <p className="mt-1 text-[11px] text-muted-foreground/60">
                    Upload a file to unlock grounded answers with citations.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.04]">
                  {docs.map((doc) => (
                    <div key={doc.id} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.02]">
                      <DocIcon doc={doc} />
                      <button onClick={() => openChunks(doc)} className="min-w-0 flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[12.5px] font-medium text-foreground/90">{doc.name}</span>
                          {doc.status === "error" && <Badge variant="destructive">error</Badge>}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted-foreground/65">
                          <span>{doc.chunkCount} chunks</span>
                          <span>·</span>
                          <span>{formatBytes(doc.size)}</span>
                          <span>·</span>
                          <span>{timeAgo(doc.createdAt)}</span>
                          {doc.source.startsWith("http") && (
                            <>
                              <span>·</span>
                              <span className="truncate text-brand-300/70">web</span>
                            </>
                          )}
                        </div>
                      </button>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="opacity-0 group-hover:opacity-100"
                          onClick={() => openChunks(doc)}
                          aria-label="View chunks"
                        >
                          <Layers className="size-3.5" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label="Document actions">
                              <span className="text-[16px] leading-none">···</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem onClick={() => openChunks(doc)}>
                              <Layers /> View chunks
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-300 focus:bg-red-500/10"
                              onClick={() => setDeleting(doc)}
                            >
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="panel p-4">
              <div className="flex items-center gap-2">
                <Search className="size-3.5 text-brand-300" />
                <div className="text-[12px] font-medium">Test retrieval</div>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted-foreground/70">
                Run the same hybrid search the chat uses. Scores combine embedding similarity and BM25.
              </p>
              <div className="mt-3 flex gap-1.5">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && search()}
                  placeholder="Ask something…"
                  className="h-8 text-[12px]"
                />
                <Button size="icon-sm" onClick={search} disabled={searching || !query.trim()} aria-label="Search">
                  {searching ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
                </Button>
              </div>

              <div className="mt-3 space-y-2">
                {results === null && (
                  <div className="rounded-lg border border-dashed border-white/[0.07] px-3 py-5 text-center text-[10.5px] text-muted-foreground/60">
                    Results will appear here.
                  </div>
                )}
                {results !== null && results.length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/[0.07] px-3 py-5 text-center text-[10.5px] text-muted-foreground/60">
                    No passages matched. Try different wording or add more documents.
                  </div>
                )}
                {results?.map((result, i) => (
                  <div key={result.chunkId} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="grid size-4 place-items-center rounded bg-brand-500/15 text-[9px] font-semibold text-brand-200">
                        {i + 1}
                      </span>
                      <span className="truncate font-medium text-foreground/70">{result.docName}</span>
                      <span className="ml-auto shrink-0">{Math.round(result.score * 100)}%</span>
                    </div>
                    <p className="mt-1.5 line-clamp-4 text-[10.5px] leading-relaxed text-muted-foreground/75">
                      {result.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel p-4">
              <div className="flex items-center gap-2 text-[12px] font-medium">
                <Sparkles className="size-3.5 text-brand-300" /> How grounding works
              </div>
              <ol className="mt-2.5 space-y-2 text-[10.5px] leading-relaxed text-muted-foreground/75">
                <li className="flex gap-2">
                  <span className="text-brand-300/80">1.</span> Documents are split into ~900 character
                  overlapping chunks.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-300/80">2.</span> Each chunk gets a local embedding plus lexical
                  tokens for BM25.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-300/80">3.</span> On each message the top passages are injected
                  into the system prompt with [n] markers.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-300/80">4.</span> Citations are stored on the reply so you can
                  inspect exactly what was used.
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={urlOpen} onOpenChange={setUrlOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Globe className="size-4 text-brand-300" /> Import a web page
            </DialogTitle>
            <DialogDescription>
              The page is fetched server-side, stripped of markup and indexed like an uploaded file.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addUrl()}
            placeholder="https://example.com/article"
            autoFocus
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUrlOpen(false)}>
              Cancel
            </Button>
            <Button onClick={addUrl} disabled={urlBusy || !url.trim()}>
              {urlBusy ? <Loader2 className="size-4 animate-spin" /> : null}
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="truncate">{viewing?.name}</DialogTitle>
            <DialogDescription>
              {viewing?.chunkCount} chunks · {formatBytes(viewing?.size ?? 0)} · embedded locally
            </DialogDescription>
          </DialogHeader>
          <div className="scroll-thin max-h-[52vh] space-y-2 overflow-y-auto">
            {chunks === null && (
              <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Loading chunks…
              </div>
            )}
            {chunks?.map((chunk) => (
              <div key={chunk.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground/60">
                  <span>Chunk {chunk.index + 1}</span>
                  <span>{chunk.tokens} tokens</span>
                </div>
                <p className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted-foreground/85">
                  {chunk.text}
                </p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete document?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleting?.name}&rdquo; and its {deleting?.chunkCount} chunks will be removed from the
              knowledge base.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={removeDoc}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
