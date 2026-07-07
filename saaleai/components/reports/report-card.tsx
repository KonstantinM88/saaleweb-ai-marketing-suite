import { useTranslations, useFormatter } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { ReportQualityBadge } from "@/components/reports/report-quality-badge";
import type { ReportSummary } from "@/types/report";

type ReportCardProps = {
  report: ReportSummary;
  /** Where the Open button should lead. */
  href: string;
};

const EXCERPT_LENGTH = 200;

export function ReportCard({ report, href }: ReportCardProps) {
  const t = useTranslations("reports");
  const format = useFormatter();

  const excerpt =
    report.content.length > EXCERPT_LENGTH
      ? `${report.content.slice(0, EXCERPT_LENGTH).trimEnd()}…`
      : report.content;

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex h-full flex-col gap-3 py-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink-900">{report.title}</h3>
          <span className="shrink-0 rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-700">
            {report.type}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-ink-400">
            {format.dateTime(new Date(report.createdAt), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          {report.qualityScore !== null && (
            <ReportQualityBadge score={report.qualityScore} />
          )}
        </div>

        <p className="line-clamp-3 text-xs leading-relaxed text-ink-600">{excerpt}</p>

        <div className="mt-auto pt-1">
          <Link
            href={href}
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            {t("open")} →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
