# Aether — trainable AI workspace

A local-first AI webapp built with **Next.js 15, TypeScript, Tailwind and shadcn-style UI**.
It streams chat through OpenRouter, grounds answers in your own documents, and trains a
local adapter that changes how the assistant writes.

![stack](https://img.shields.io/badge/Next.js-15-black) ![stack](https://img.shields.io/badge/TypeScript-5-blue) ![stack](https://img.shields.io/badge/Tailwind-3-38bdf8)

## Quick start

```bash
cd E:\ai-webapp
npm install
npm run dev
```

Open <http://localhost:3000>. The app starts in **demo mode** — every screen works and chat
streams simulated replies — until you add an OpenRouter key.

### Go live

1. Create a key at <https://openrouter.ai/keys>.
2. Open **Settings → Model provider**, paste the key, press **Test**, then **Save**.
3. Or set `OPENROUTER_API_KEY` in `.env.local` and restart.

## Features

**Chat**
- Token-by-token streaming with stop / regenerate / copy
- OpenRouter model catalog with search, context size and pricing
- Markdown, tables, syntax-highlighted code with copy buttons
- Reasoning traces (collapsible), token usage, feedback (👍/👎)
- Image + text attachments, drag & drop, paste images
- Per-conversation system prompt, temperature, model and adapter
- Export as Markdown or JSON, pin / rename / delete conversations
- ⌘K / Ctrl K command palette

**Knowledge (RAG)**
- Upload text, Markdown, CSV, JSON, HTML or source files; import web pages by URL
- ~900-character overlapping chunks, embedded **locally** (no API cost)
- Hybrid retrieval: dense cosine similarity + BM25 lexical scoring
- Inline citations `[1]`, `[2]` with inspectable source passages and match scores
- Retrieval playground to test queries before chatting

**Training**
- Build datasets from your own conversations or import JSONL
  (`{messages:[…]}`, `{prompt, completion}`, `{instruction, output}`)
- Validation, deterministic 90/10 split, `train.jsonl` / `val.jsonl` / `manifest.json` artifacts
- Live training logs over SSE with loss curve, metrics and progress
- Produces an **adapter**: style profile, keywords and nearest-neighbour exemplars
- Use an adapter in any chat to inject learned style + few-shot examples

> Training runs locally on CPU. It is a real, deterministic pipeline that produces usable
> artifacts and behavioural change in chat — not a GPU fine-tune. The trainer interface is
> isolated in `src/lib/training.ts`, so a provider-side fine-tune can be swapped in.

**Workspace**
- Dark, responsive workspace UI with light theme support
- All data stored as JSON in `./.data` — no database, no accounts
- API key stays server-side; it is never exposed to the browser

## Project layout

```
src/
├─ app/
│  ├─ (app)/                 # shell + chat, knowledge, training, settings
│  └─ api/                   # chat streaming, conversations, rag, training, settings
├─ components/
│  ├─ chat/                  # chat view, composer, messages, model picker, context
│  ├─ knowledge/             # uploads, document list, retrieval tester
│  ├─ training/              # datasets, live jobs, adapters
│  ├─ settings/              # provider + defaults + data
│  └─ ui/                    # shadcn-style primitives
├─ lib/
│  ├─ openrouter.ts          # streaming client + model catalog
│  ├─ rag.ts                 # chunking, ingestion, hybrid retrieval
│  ├─ embeddings.ts          # local hashed embeddings (+ remote option)
│  ├─ training.ts            # dataset pipeline, job runner, adapter profiles
│  ├─ db.ts                  # atomic JSON persistence
│  └─ settings.ts            # server-side settings + key masking
└─ store/                    # zustand UI state
```

## Data & privacy

Everything is written to `.data/` (gitignored):

```
.data/
├─ conversations.json
├─ docs.json / chunks.json
├─ datasets.json
├─ jobs.json
├─ adapters/
└─ artifacts/<jobId>/train.jsonl | val.jsonl | manifest.json
```

Set `AI_DATA_DIR` to store data elsewhere. Back up that folder to move the workspace.

## Scripts

```bash
npm run dev        # dev server on :3000
npm run build      # production build
npm run start      # serve the build
npm run typecheck  # tsc --noEmit
```

## Roadmap

- PDF and DOCX ingestion
- Streaming web search tool calls
- Real provider-side fine-tuning via the trainer interface
- Team workspaces and shared knowledge bases
