import { useTranslations } from "next-intl";
import type { Keyword } from "@/types/ads";

type KeywordTableProps = {
  keywords: Keyword[];
};

const matchTypeStyles: Record<string, string> = {
  Broad: "bg-surface text-ink-600",
  Phrase: "bg-brand-50 text-brand-700",
  Exact: "bg-brand-600 text-white",
};

export function MatchTypeBadge({ matchType }: { matchType: string }) {
  const style = matchTypeStyles[matchType] ?? "bg-surface text-ink-600";
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${style}`}
    >
      {matchType}
    </span>
  );
}

export function KeywordTable({ keywords }: KeywordTableProps) {
  const t = useTranslations("adsViewer");

  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-surface">
          <tr>
            <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("keyword")}
            </th>
            <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("matchType")}
            </th>
            <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("negativeKeywords")}
            </th>
          </tr>
        </thead>
        <tbody>
          {keywords.map((keyword) => (
            <tr key={keyword.id} className="border-t border-line">
              <td className="px-3 py-2 font-medium text-ink-900">
                {keyword.keyword}
              </td>
              <td className="px-3 py-2">
                <MatchTypeBadge matchType={keyword.matchType} />
              </td>
              <td className="px-3 py-2 text-ink-600">
                {keyword.negatives || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
