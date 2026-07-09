import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getAiCreditSummary } from "@/lib/ai/credits";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { GenerateButtons } from "@/components/projects/generate-buttons";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { ProjectActions } from "@/components/projects/project-actions";
import { isIntelligenceReady } from "@/lib/intelligence/generate";
import { ReportList } from "@/components/reports/report-list";
import { AdsCampaignPreview } from "@/components/ads/ads-campaign-preview";
import { calculateCampaignQualityScore } from "@/lib/ads/campaign-quality";
import { getExportWarningCodes } from "@/lib/ads/export-warnings";
import { getProjectCountryLabel } from "@/lib/projects/countries";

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
  const tWarnings = await getTranslations("exportWarnings");

  const [project, credits, intelligenceReady] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        reports: { orderBy: { createdAt: "desc" }, take: 6 },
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
    isIntelligenceReady(id),
  ]);

  if (!project) {
    notFound();
  }

  const details: { label: string; value: string | null }[] = [
    { label: t("website"), value: project.website },
    { label: t("city"), value: project.city },
    { label: t("industry"), value: project.industry },
    {
      label: t("country"),
      value: project.country ? getProjectCountryLabel(project.country, locale) : null,
    },
    { label: t("phone"), value: project.phone },
    { label: t("email"), value: project.email },
    { label: t("language"), value: project.language.toUpperCase() },
    { label: t("marketLanguage"), value: project.marketLanguage.toUpperCase() },
    { label: t("budget"), value: project.budget },
    { label: t("services"), value: project.services },
    { label: t("advantages"), value: project.advantages },
  ];

  const campaignsWithQuality = project.adsCampaigns.map((campaign) => {
    const quality = calculateCampaignQualityScore(campaign, {
      city: project.city,
      marketLanguage: project.marketLanguage,
    });
    const exportWarnings = getExportWarningCodes(quality).map((code) =>
      code === "lowScore"
        ? tWarnings("lowScore", { score: quality.score })
        : tWarnings(code)
    );
    return { campaign, quality, exportWarnings };
  });

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            {project.name}
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            {[project.industry, project.city].filter(Boolean).join(" · ")}
          </p>
        </div>
        <ProjectActions projectId={project.id} projectName={project.name} />
      </div>

      <ProjectTabs projectId={project.id} />

      {/* ---------- Project Overview ---------- */}
      <section className="grid gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("sectionOverview")}
        </h2>
        <Card>
          <CardContent className="py-5">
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
      </section>

      {/* ---------- AI Actions ---------- */}
      <section className="grid gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("sectionAiActions")}
        </h2>
        <GenerateButtons
          projectId={project.id}
          intelligenceReady={intelligenceReady}
          credits={credits}
        />
      </section>

      {/* ---------- Marketing Reports ---------- */}
      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
            {t("sectionReports")}
          </h2>
          <Link
            href={`/projects/${project.id}/reports`}
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            {t("allReports")} →
          </Link>
        </div>
        <ReportList
          reports={project.reports}
          hrefFor={() => `/projects/${project.id}/reports`}
        />
      </section>

      {/* ---------- Google Ads Campaigns + CSV Export ---------- */}
      <section className="grid gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("sectionCampaigns")}
        </h2>
        {campaignsWithQuality.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-8 text-center text-sm text-ink-400">
            {t("campaignsEmpty")}
          </p>
        ) : (
          campaignsWithQuality.map(({ campaign, quality, exportWarnings }) => (
            <AdsCampaignPreview
              key={campaign.id}
              campaign={campaign}
              quality={quality}
              exportWarnings={exportWarnings}
              href={`/projects/${project.id}/campaigns/${campaign.id}`}
            />
          ))
        )}
      </section>
    </div>
  );
}
