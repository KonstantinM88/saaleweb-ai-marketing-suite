import type { CrawledPage } from "@prisma/client";
import { useTranslations } from "next-intl";

type CrawledPagesTableProps = {
  pages: CrawledPage[];
};

const ISSUE_LABEL_KEYS: Record<string, string> = {
  missingTitle: "issueMissingTitle",
  missingDescription: "issueMissingDescription",
  missingH1: "issueMissingH1",
  thinContent: "issueThinContent",
  httpError: "issueHttpError",
};

function pageIssues(page: CrawledPage): string[] {
  return Array.isArray(page.issues)
    ? page.issues.filter((issue): issue is string => typeof issue === "string")
    : [];
}

export function CrawledPagesTable({ pages }: CrawledPagesTableProps) {
  const t = useTranslations("intelligence");

  if (pages.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-white px-5 py-6 text-center text-sm text-ink-400">
        {t("noCrawledPages")}
      </p>
    );
  }

  const sorted = [...pages].sort((a, b) => {
    const issueDiff = pageIssues(b).length - pageIssues(a).length;
    return issueDiff !== 0 ? issueDiff : a.url.localeCompare(b.url);
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-surface">
          <tr>
            {[t("pageUrl"), "HTTP", t("pageTitle"), t("pageWords"), t("pageIssues")].map(
              (header) => (
                <th
                  key={header}
                  className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400"
                >
                  {header}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {sorted.map((page) => {
            const issues = pageIssues(page);
            const failed = page.status === 0 || page.status >= 400;
            return (
              <tr key={page.id} className="border-t border-line align-top">
                <td className="max-w-xs break-all px-3 py-2 text-ink-900">
                  {page.url}
                  {page.renderedWithJs && (
                    <span className="ml-1 rounded bg-brand-50 px-1 py-0.5 text-[9px] font-semibold uppercase text-brand-700">
                      JS
                    </span>
                  )}
                </td>
                <td className={`px-3 py-2 ${failed ? "font-semibold text-red-600" : "text-ink-600"}`}>
                  {page.status || "—"}
                </td>
                <td className="max-w-xs px-3 py-2 text-ink-600">
                  {page.title ?? <span className="text-red-600">{t("missing")}</span>}
                </td>
                <td className="px-3 py-2 text-ink-600">{page.wordCount}</td>
                <td className="px-3 py-2">
                  {issues.length === 0 ? (
                    <span className="text-emerald-600">✓</span>
                  ) : (
                    <span className="text-[11px] text-amber-700">
                      {issues
                        .map((issue) =>
                          ISSUE_LABEL_KEYS[issue]
                            ? t(ISSUE_LABEL_KEYS[issue])
                            : issue
                        )
                        .join(", ")}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
