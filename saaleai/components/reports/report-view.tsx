import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ReportViewProps = {
  report: {
    id: string;
    type: string;
    title: string;
    content: string;
    createdAt: Date;
  };
};

export function ReportView({ report }: ReportViewProps) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <CardTitle>{report.title}</CardTitle>
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-brand-700">
          {report.type}
        </span>
      </CardHeader>
      <CardContent>
        <p className="mb-3 text-xs text-ink-400">
          {report.createdAt.toLocaleString()}
        </p>
        <div className="prose-report">{report.content}</div>
      </CardContent>
    </Card>
  );
}
