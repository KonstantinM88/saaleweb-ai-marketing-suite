import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getAiCreditSummary } from "@/lib/ai/credits";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GenerateButtons } from "@/components/projects/generate-buttons";
import { ReportView } from "@/components/reports/report-view";
import { AdsCampaignPreview } from "@/components/ads/ads-campaign-preview";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type ProjectPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("project");
  const tCommon = await getTranslations("common");

  const [project, credits] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        reports: { orderBy: { createdAt: "desc" }, take: 3 },
        adsCampaigns: {
          orderBy: { createdAt: "desc" },
          include: {
            adGroups: {
              orderBy: { createdAt: "asc" },
              include: { keywords: true, ads: true },
            },
          },
        },
      },
    }),
    getAiCreditSummary(),
  ]);

  if (!project) {
    notFound();
  }

  const details: { label: string; value: string | null }[] = [
    { label: t("website"), value: project.website },
    { label: t("industry"), value: project.industry },
    { label: t("city"), value: project.city },
    { label: t("country"), value: project.country },
    { label: t("phone"), value: project.phone },
    { label: t("email"), value: project.email },
    { label: t("services"), value: project.services },
    { label: t("advantages"), value: project.advantages },
    { label: t("budget"), value: project.budget },
    { label: t("language"), value: project.language.toUpperCase() },
  ];

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">
          {project.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          {[project.industry, project.city].filter(Boolean).join(" · ")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("companyData")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                  {detail.label}
                </dt>
                <dd className="mt-0.5 text-sm text-ink-900">
                  {detail.value || tCommon("notSpecified")}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <GenerateButtons projectId={project.id} credits={credits} />

      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
            {t("reports")}
          </h2>
          <Link
            href={`/projects/${project.id}/reports`}
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            {t("allReports")} →
          </Link>
        </div>
        {project.reports.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-8 text-center text-sm text-ink-400">
            {t("reportsEmpty")}
          </p>
        ) : (
          project.reports.map((report) => (
            <ReportView key={report.id} report={report} />
          ))
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("campaigns")}
        </h2>
        {project.adsCampaigns.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-8 text-center text-sm text-ink-400">
            {t("campaignsEmpty")}
          </p>
        ) : (
          project.adsCampaigns.map((campaign) => (
            <AdsCampaignPreview key={campaign.id} campaign={campaign} />
          ))
        )}
      </section>
    </div>
  );
}
