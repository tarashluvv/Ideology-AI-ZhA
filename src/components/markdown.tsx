"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node)) return extractText((node.props as any).children);
  return "";
}

function CodeBlock({ children, ...props }: any) {
  const [copied, setCopied] = React.useState(false);
  const child = React.Children.toArray(children)[0];
  const className = React.isValidElement(child) ? ((child.props as any).className as string) : "";
  const language = /language-([\w+-]+)/.exec(className ?? "")?.[1];
  const code = extractText(children).replace(/\n$/, "");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="group/code relative">
      <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5 opacity-0 transition-opacity group-hover/code:opacity-100">
        {language && (
          <span className="rounded-md border border-white/[0.08] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            {language}
          </span>
        )}
        <button
          onClick={copy}
          className="rounded-md border border-white/[0.08] bg-[#0f0f16] p-1.5 text-muted-foreground transition hover:text-foreground"
          aria-label="Copy code"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        </button>
      </div>
      <pre {...props}>{children}</pre>
    </div>
  );
}

export function Markdown({ content }: { content: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          pre: CodeBlock,
          a: ({ node, ...props }: any) => <a target="_blank" rel="noreferrer noopener" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
