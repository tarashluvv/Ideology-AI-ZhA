const STOPWORDS = new Set(
  `a an the and or but if then else for while of to in on at by with from as is are was were be been being this that these those it its it's i you he she they we me my your our their them us do does did doing have has had having not no nor so than too very can could should would will just about into over under again further once here there when where why how all any both each few more most other some such only own same s t don now`.split(
    /\s+/,
  ),
);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

export function estimateTokens(text: string) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export function truncate(text: string, max = 240) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

/** Split long text into overlapping chunks on paragraph / sentence boundaries. */
export function chunkText(text: string, size = 900, overlap = 140): string[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!normalized) return [];
  if (normalized.length <= size) return [normalized];

  const paragraphs = normalized.split(/\n{2,}/);
  const units: string[] = [];

  for (const paragraph of paragraphs) {
    if (paragraph.length <= size) {
      units.push(paragraph);
      continue;
    }
    // Split oversized paragraphs into sentences, then hard-split any leftovers.
    const sentences = paragraph.match(/[^.!?\n]+[.!?]*\s*/g) ?? [paragraph];
    for (const sentence of sentences) {
      if (sentence.length <= size) {
        units.push(sentence);
      } else {
        for (let i = 0; i < sentence.length; i += size) {
          units.push(sentence.slice(i, i + size));
        }
      }
    }
  }

  const chunks: string[] = [];
  let current = "";
  for (const unit of units) {
    const next = current ? `${current}\n\n${unit}` : unit;
    if (next.length > size && current) {
      chunks.push(current.trim());
      const tail = current.slice(Math.max(0, current.length - overlap));
      current = `${tail}\n\n${unit}`;
    } else {
      current = next;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<\/(p|div|section|article|li|h[1-6]|tr|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function titleFromText(text: string, max = 60) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "New conversation";
  const cut = clean.length <= max ? clean : clean.slice(0, max);
  return cut.replace(/[.,;:!?\-–—\s]+$/, "");
}
