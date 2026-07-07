import { useTranslations } from "next-intl";
import { ReportCard } from "@/components/reports/report-card";
import type { ReportSummary } from "@/types/report";

type ReportListProps = {
  reports: ReportSummary[];
  /** Builds the Open link for a report (e.g. the project reports page). */
  hrefFor: (report: ReportSummary) => string;
};

export function ReportList({ reports, hrefFor }: ReportListProps) {
  const t = useTranslations("reports");

  if (reports.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-white px-5 py-8 text-center text-sm text-ink-400">
        {t("empty")}
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((report) => (
        <ReportCard key={report.id} report={report} href={hrefFor(report)} />
      ))}
    </div>
  );
}
