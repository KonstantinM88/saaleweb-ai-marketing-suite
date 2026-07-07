import { useFormatter } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReportViewer } from "@/components/reports/report-viewer";
import { ReportQualityBadge } from "@/components/reports/report-quality-badge";
import type { ReportSummary } from "@/types/report";

type ReportViewProps = {
  report: ReportSummary;
};

export function ReportView({ report }: ReportViewProps) {
  const format = useFormatter();

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <CardTitle>{report.title}</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          {report.qualityScore !== null && (
            <ReportQualityBadge score={report.qualityScore} />
          )}
          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-700">
            {report.type}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-xs text-ink-400">
          {format.dateTime(new Date(report.createdAt), {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </p>
        <ReportViewer content={report.content} />
      </CardContent>
    </Card>
  );
}
