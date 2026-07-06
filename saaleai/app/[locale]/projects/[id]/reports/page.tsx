import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { ReportView } from "@/components/reports/report-view";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type ReportsPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function ReportsPage({ params }: ReportsPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("reports");
  const tCommon = await getTranslations("common");

  const project = await prisma.project.findUnique({
    where: { id },
    include: { reports: { orderBy: { createdAt: "desc" } } },
  });

  if (!project) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          ← {tCommon("back")}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">
          {t("title")}: {project.name}
        </h1>
      </div>

      {project.reports.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-ink-400">
          {t("empty")}
        </p>
      ) : (
        <div className="grid gap-4">
          {project.reports.map((report) => (
            <ReportView key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
