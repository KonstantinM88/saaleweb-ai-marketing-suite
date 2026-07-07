import type { AuditFinding } from "@prisma/client";
import { useTranslations } from "next-intl";

type FindingsTableProps = {
  findings: AuditFinding[];
};

const severityOrder: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
  INFO: 4,
};

const severityStyles: Record<string, string> = {
  CRITICAL: "bg-red-600 text-white",
  HIGH: "bg-red-50 text-red-700",
  MEDIUM: "bg-amber-50 text-amber-700",
  LOW: "bg-surface text-ink-600",
  INFO: "bg-brand-50 text-brand-700",
};

export function FindingsTable({ findings }: FindingsTableProps) {
  const t = useTranslations("intelligence");

  if (findings.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-white px-5 py-8 text-center text-sm text-ink-400">
        {t("noFindings")}
      </p>
    );
  }

  const sorted = [...findings].sort(
    (a, b) => (severityOrder[a.severity] ?? 5) - (severityOrder[b.severity] ?? 5)
  );

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-surface">
          <tr>
            {[t("severity"), t("category"), t("finding"), t("recommendation")].map(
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
          {sorted.map((finding) => (
            <tr key={finding.id} className="border-t border-line align-top">
              <td className="px-3 py-2">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${severityStyles[finding.severity] ?? "bg-surface text-ink-600"}`}
                >
                  {finding.severity}
                </span>
              </td>
              <td className="px-3 py-2 text-ink-600">{finding.category}</td>
              <td className="px-3 py-2">
                <p className="font-medium text-ink-900">{finding.title}</p>
                <p className="mt-0.5 text-ink-600">{finding.description}</p>
              </td>
              <td className="px-3 py-2 text-ink-600">{finding.recommendation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
