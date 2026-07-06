import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectList } from "@/components/projects/project-list";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
};

export default async function DashboardPage({ params }: DashboardPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("dashboard");

  const [projectCount, reportCount, campaignCount, recentProjects] =
    await Promise.all([
      prisma.project.count(),
      prisma.report.count(),
      prisma.adsCampaign.count(),
      prisma.project.findMany({
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: { _count: { select: { reports: true, adsCampaigns: true } } },
      }),
    ]);

  const stats = [
    { label: t("projects"), value: projectCount },
    { label: t("reports"), value: reportCount },
    { label: t("campaigns"), value: campaignCount },
  ];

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

      <div className="grid gap-4 sm:grid-cols-3">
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
    </div>
  );
}
