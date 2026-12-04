import { promises as fs } from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.AI_DATA_DIR ?? path.join(process.cwd(), ".data");

/** Per-collection write queue so concurrent requests can't clobber each other. */
const locks = new Map<string, Promise<unknown>>();

export function dataDir() {
  return DATA_DIR;
}

function fileFor(name: string) {
  return path.join(DATA_DIR, name.endsWith(".json") ? name : `${name}.json`);
}

export async function readJson<T>(name: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(fileFor(name), "utf8");
    // Tolerate a UTF-8 BOM from hand-edited files (Notepad adds one).
    return JSON.parse(raw.replace(/^\uFEFF/, "")) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(name: string, value: T): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const target = fileFor(name);
  const tmp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
  await fs.rename(tmp, target);
}

/**
 * Serialized read-modify-write. The callback receives the current value and may
 * mutate it in place; the (possibly) mutated value is persisted afterwards.
 */
export function mutate<T, R = void>(
  name: string,
  fallback: T,
  fn: (data: T) => Promise<R> | R,
): Promise<R> {
  const previous = locks.get(name) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const data = await readJson<T>(name, fallback);
      const result = await fn(data);
      await writeJson(name, data);
      return result;
    });
  locks.set(
    name,
    next.catch(() => undefined),
  );
  return next;
}

export async function removeFile(name: string) {
  try {
    await fs.unlink(fileFor(name));
  } catch {
    /* noop */
  }
}

export const COLLECTIONS = {
  conversations: "conversations",
  docs: "docs",
  chunks: "chunks",
  datasets: "datasets",
  jobs: "jobs",
  adapters: "adapters",
  prompts: "prompts",
  settings: "settings",
} as const;
