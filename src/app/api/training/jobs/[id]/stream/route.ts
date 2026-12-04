import { NextRequest } from "next/server";
import { readJson } from "@/lib/db";
import type { TrainingJob } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

/** Server-sent events stream of a job's live progress. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const encoder = new TextEncoder();
  let stopped = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: unknown) => {
        if (stopped) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          stopped = true;
        }
      };

      const close = () => {
        stopped = true;
        try {
          controller.close();
        } catch {
          /* noop */
        }
      };

      const tick = async () => {
        if (stopped) return;
        try {
          const jobs = await readJson<TrainingJob[]>("jobs", []);
          const job = jobs.find((j) => j.id === id);
          if (!job) {
            send({ type: "error", message: "Job not found" });
            close();
            return;
          }
          send({ type: "job", job });
          if (job.status === "completed" || job.status === "failed") {
            close();
            return;
          }
          setTimeout(tick, 600);
        } catch {
          close();
        }
      };

      await tick();
    },
    cancel() {
      stopped = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
