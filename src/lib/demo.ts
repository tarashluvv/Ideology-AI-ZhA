import { truncate } from "./text";

/**
 * Demo mode: lets the whole interface be explored before an OpenRouter key is
 * added. Replies are deterministic and clearly marked as simulated.
 */
export function demoReply(prompt: string, opts: { hasSources?: boolean; adapter?: string } = {}) {
  const topic = truncate(prompt, 90) || "your request";
  const ragNote = opts.hasSources
    ? `I found **${opts.hasSources ? "matching passages" : "nothing"}** in your knowledge base and used them as grounding for this answer. Open the sources panel under the reply to inspect the exact chunks that were retrieved.`
    : `Your knowledge base is empty for this chat, so I answered from general context. Upload a document under **Knowledge** and I'll ground future answers in it with citations.`;

  return `You're seeing **ZhanaAI in demo mode** - the interface, streaming, retrieval and training pipeline all work, but no model API key is configured yet.

### About "${topic}"

Here's the shape of a real answer. Add an OpenRouter key in **Settings в†’ Model provider** and this same conversation will be answered by a live model.

**What's already wired up**
- Streaming responses with token-by-token rendering and cancellation
- Markdown, tables and syntax-highlighted code blocks
- Knowledge retrieval with inline citations \`[1]\`
- Local adapter training with style transfer into new chats

\`\`\`ts
// ZhanaAI streams through a thin server proxy, so your key never
// reaches the browser.
const res = await fetch("/api/chat", {
  method: "POST",
  body: JSON.stringify({ conversationId, content }),
});
\`\`\`

${ragNote}

> Tip: press **вЊK / Ctrl K** to jump anywhere in the app.`;
}

export function demoTitle(prompt: string) {
  return truncate(prompt, 48) || "New conversation";
}

