import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getAiCreditSummary } from "@/lib/ai/credits";
import { getOpenAICostSummary } from "@/lib/ai/openai-costs";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectList } from "@/components/projects/project-list";
import { ReportList } from "@/components/reports/report-list";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
};

function formatMoney(value: number | null, currency: string, locale: string) {
  if (value === null) return "--";

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency.toUpperCase()}`;
  }
}

function formatDateTime(value: string | null, locale: string) {
  if (!value) return null;

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");

  const [
    projectCount,
    reportCount,
    campaignCount,
    keywordCount,
    adCount,
    recentProjects,
    recentReports,
    latestProject,
    latestCampaign,
    credits,
    openAiCosts,
  ] = await Promise.all([
    prisma.project.count(),
    prisma.report.count(),
    prisma.adsCampaign.count(),
    prisma.keyword.count(),
    prisma.ad.count(),
    prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { _count: { select: { reports: true, adsCampaigns: true } } },
    }),
    prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    prisma.project.findFirst({ orderBy: { updatedAt: "desc" } }),
    prisma.adsCampaign.findFirst({ orderBy: { createdAt: "desc" } }),
    getAiCreditSummary(),
    getOpenAICostSummary(),
  ]);

  const stats = [
    { label: t("projects"), value: projectCount },
    { label: t("reports"), value: reportCount },
    { label: t("campaigns"), value: campaignCount },
    { label: t("keywords"), value: keywordCount },
    { label: t("ads"), value: adCount },
    { label: t("aiCredits"), value: credits.balance },
  ];

  const quickActions = [
    {
      key: "createProject",
      label: t("createProject"),
      href: "/projects/new" as const,
      enabled: true,
    },
    {
      key: "generateReport",
      label: t("quickGenerateReport"),
      href: latestProject ? (`/projects/${latestProject.id}` as const) : null,
      enabled: latestProject !== null,
    },
    {
      key: "generateAds",
      label: t("quickGenerateAds"),
      href: latestProject ? (`/projects/${latestProject.id}` as const) : null,
      enabled: latestProject !== null,
    },
  ];

  const costItems = [
    {
      label: t("openAiMonthSpend"),
      value: formatMoney(openAiCosts.monthToDate, openAiCosts.currency, locale),
    },
    {
      label: t("openAiEstimatedRemaining"),
      value: formatMoney(
        openAiCosts.estimatedRemaining,
        openAiCosts.currency,
        locale
      ),
    },
    {
      label: t("openAiTodaySpend"),
      value: formatMoney(openAiCosts.today, openAiCosts.currency, locale),
    },
    {
      label: t("openAiLast7DaysSpend"),
      value: formatMoney(openAiCosts.last7Days, openAiCosts.currency, locale),
    },
  ];

  const costStatusLabel =
    openAiCosts.status === "ready"
      ? t("openAiStatusReady")
      : openAiCosts.status === "missing_key"
        ? t("openAiStatusMissingKey")
        : t("openAiStatusError");
  const costStatusClass =
    openAiCosts.status === "ready"
      ? "bg-brand-50 text-brand-700"
      : "bg-red-50 text-red-700";
  const lastUpdated = formatDateTime(openAiCosts.lastUpdatedAt, locale);

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-ink-600">{t("subtitle")}</p>
        </div>
        <Link
          href="/projects/new"
          className="inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          {t("createProject")}
        </Link>
      </div>

      {/* ---------- Stats ---------- */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="py-5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                {stat.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-ink-900">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ---------- Quick Actions ---------- */}
      <section>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("quickActions")}
        </h2>
        <div className="flex flex-wrap gap-3">
          {quickActions.map((action) =>
            action.enabled && action.href ? (
              <Link
                key={action.key}
                href={action.href}
                className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink-900 transition-colors hover:border-brand-500 hover:text-brand-700"
              >
                {action.label}
              </Link>
            ) : (
              <span
                key={action.key}
                className="inline-flex h-10 cursor-not-allowed items-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink-400"
                title={t("quickActionNeedsProject")}
              >
                {action.label}
              </span>
            )
          )}
          {latestCampaign ? (
            <a
              href={`/api/export/google-ads-csv?campaignId=${latestCampaign.id}`}
              className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink-900 transition-colors hover:border-brand-500 hover:text-brand-700"
            >
              {t("quickExportCsv")}
            </a>
          ) : (
            <span
              className="inline-flex h-10 cursor-not-allowed items-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink-400"
              title={t("quickActionNeedsCampaign")}
            >
              {t("quickExportCsv")}
            </span>
          )}
        </div>
      </section>

      {/* ---------- OpenAI spend (unchanged block) ---------- */}
      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{t("openAiSpendTitle")}</CardTitle>
            <p className="mt-1 text-sm text-ink-500">
              {t("openAiSpendSubtitle")}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${costStatusClass}`}
          >
            {costStatusLabel}
          </span>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {costItems.map((item) => (
              <div key={item.label}>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-ink-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-2 border-t border-line pt-4 text-sm text-ink-600 sm:grid-cols-2">
            <p>
              <span className="font-medium text-ink-900">
                {t("openAiMonthlyBudget")}
              </span>{" "}
              {openAiCosts.monthlyBudget === null
                ? t("openAiBudgetMissing")
                : formatMoney(
                    openAiCosts.monthlyBudget,
                    openAiCosts.currency,
                    locale
                  )}
            </p>
            {lastUpdated && (
              <p className="sm:text-right">
                {t("openAiLastUpdated", { value: lastUpdated })}
              </p>
            )}
          </div>

          {openAiCosts.status !== "ready" ? (
            <p className="mt-3 text-sm text-red-600">
              {openAiCosts.status === "missing_key"
                ? t("openAiAdminKeyMissing")
                : t("openAiCostsError", {
                    error: openAiCosts.error ?? t("openAiUnknownError"),
                  })}
            </p>
          ) : (
            <p className="mt-3 text-sm text-ink-500">
              {t("openAiCostsFooter")}
            </p>
          )}
        </CardContent>
      </Card>

      {/* ---------- Recent Projects ---------- */}
      <section>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("recentProjects")}
        </h2>
        {recentProjects.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-ink-400">
            {t("empty")}
          </p>
        ) : (
          <ProjectList projects={recentProjects} />
        )}
      </section>

      {/* ---------- Recent Reports ---------- */}
      <section>
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("recentReports")}
        </h2>
        <ReportList
          reports={recentReports}
          hrefFor={(report) => `/projects/${report.projectId}/reports`}
        />
      </section>
    </div>
  );
}
