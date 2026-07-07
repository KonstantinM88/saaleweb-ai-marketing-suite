"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type ReportViewerProps = {
  content: string;
};

export function ReportViewer({ content }: ReportViewerProps) {
  const t = useTranslations("reports");
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable (e.g. non-secure context) — ignore
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={handleCopy}>
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>

      <div className="min-w-0 text-sm leading-relaxed text-ink-600">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: (props) => (
              <h1 className="mt-6 mb-3 text-xl font-bold text-ink-900 first:mt-0" {...props} />
            ),
            h2: (props) => (
              <h2 className="mt-6 mb-2 text-lg font-semibold text-ink-900 first:mt-0" {...props} />
            ),
            h3: (props) => (
              <h3 className="mt-4 mb-2 text-sm font-semibold text-ink-900" {...props} />
            ),
            p: (props) => <p className="mb-3" {...props} />,
            ul: (props) => <ul className="mb-3 list-disc space-y-1 pl-5" {...props} />,
            ol: (props) => <ol className="mb-3 list-decimal space-y-1 pl-5" {...props} />,
            li: (props) => <li className="marker:text-brand-500" {...props} />,
            strong: (props) => <strong className="font-semibold text-ink-900" {...props} />,
            a: (props) => (
              <a className="text-brand-600 underline hover:text-brand-700" {...props} />
            ),
            blockquote: (props) => (
              <blockquote
                className="mb-3 border-l-2 border-brand-500 bg-brand-50 px-3 py-2 text-ink-600"
                {...props}
              />
            ),
            code: ({ className, children, ...props }) => {
              const isBlock = typeof className === "string";
              return isBlock ? (
                <code className={`${className} block`} {...props}>
                  {children}
                </code>
              ) : (
                <code
                  className="rounded bg-surface px-1 py-0.5 font-mono text-[12px] text-brand-700"
                  {...props}
                >
                  {children}
                </code>
              );
            },
            pre: (props) => (
              <pre
                className="mb-3 overflow-x-auto rounded-lg bg-ink-900 p-3 font-mono text-[12px] leading-relaxed text-white"
                {...props}
              />
            ),
            table: (props) => (
              <div className="mb-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs" {...props} />
              </div>
            ),
            thead: (props) => <thead className="border-b border-line" {...props} />,
            th: (props) => (
              <th
                className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-400"
                {...props}
              />
            ),
            td: (props) => (
              <td className="border-b border-line px-2 py-1.5 align-top text-ink-600" {...props} />
            ),
            hr: () => <hr className="my-4 border-line" />,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}
