import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type {
  AuditFinding,
  Competitor,
  CompetitorCrawlJob,
  CompetitorSnapshot,
  CrawledPage,
  IntelligenceResult,
  Project,
  WebsiteSnapshot,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { IntelligenceActions } from "@/components/intelligence/intelligence-actions";
import { AddCompetitorForm } from "@/components/intelligence/add-competitor-form";
import { FindingsTable } from "@/components/intelligence/findings-table";
import { CrawledPagesTable } from "@/components/intelligence/crawled-pages-table";
import { readSnapshot, type SnapshotView } from "@/lib/intelligence/website/snapshot-view";
import {
  readCompetitorSnapshot,
  compareWithCompetitor,
} from "@/lib/intelligence/competitors/comparator";
import {
  INTELLIGENCE_KINDS,
  calculateStrategyScore,
} from "@/lib/intelligence/generate";
import { buildBusinessIntelligence } from "@/lib/intelligence/business";
import { buildSeoIntelligence } from "@/lib/intelligence/seo";
import { buildCroIntelligence } from "@/lib/intelligence/cro";
import { buildAnalyticsIntelligence } from "@/lib/intelligence/analytics";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type IntelligencePageProps = {
  params: Promise<{ locale: string; id: string }>;
};

const projectInclude = {
  websiteSnapshot: true,
  auditFindings: { orderBy: { createdAt: "asc" } },
  competitors: {
    include: { snapshot: true, crawlJob: true },
    orderBy: { createdAt: "asc" },
  },
  intelligence: true,
  crawledPages: { orderBy: { url: "asc" } },
} as const;

type IntelligenceProject = Project & {
  websiteSnapshot: WebsiteSnapshot | null;
  auditFindings: AuditFinding[];
  competitors: Array<
    Competitor & {
      snapshot: CompetitorSnapshot | null;
      crawlJob: CompetitorCrawlJob | null;
    }
  >;
  intelligence: IntelligenceResult[];
  crawledPages: CrawledPage[];
};

function scoreColor(score: number): string {
  if (score >= 90) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (score >= 70) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-red-50 text-red-700 border-red-200";
}

function StrategyScoreBadge({
  score,
  label,
  tooltipTitle,
  tooltipDescription,
  tooltipCalculation,
}: {
  score: number;
  label: string;
  tooltipTitle: string;
  tooltipDescription: string;
  tooltipCalculation: string;
}) {
  return (
    <span className="group relative inline-flex shrink-0">
      <span
        aria-describedby="strategy-score-tooltip"
        className={`inline-flex cursor-help items-center rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${scoreColor(score)}`}
        tabIndex={0}
      >
        {label}: {score}/100
      </span>
      <span
        id="strategy-score-tooltip"
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-ink-200 bg-white p-3 text-left text-xs font-normal text-ink-700 opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
      >
        <span className="block font-semibold text-ink-900">
          {tooltipTitle}
        </span>
        <span className="mt-1 block">{tooltipDescription}</span>
        <span className="mt-2 block text-ink-500">{tooltipCalculation}</span>
      </span>
    </span>
  );
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span className={ok ? "font-semibold text-emerald-600" : "font-semibold text-red-600"}>
      {ok ? "✓" : "—"}
    </span>
  );
}

export default async function IntelligencePage({ params }: IntelligencePageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("intelligence");

  const project: IntelligenceProject | null = await prisma.project.findUnique({
    where: { id },
    include: projectInclude,
  });

  if (!project) {
    notFound();
  }

  const site: SnapshotView | null = project.websiteSnapshot
    ? readSnapshot(project.websiteSnapshot)
    : null;

  const hasFindings = project.auditFindings.length > 0;
  const intelligenceKinds = new Set(
    project.intelligence.map((result) => result.kind)
  );
  const intelligenceGenerated = INTELLIGENCE_KINDS.every((kind) =>
    intelligenceKinds.has(kind)
  );
  const competitorAnalysisComplete = project.competitors.some(
    (competitor) =>
      Boolean(competitor.snapshot) || competitor.crawlJob?.status === "done"
  );
  const strategyScore = hasFindings
    ? calculateStrategyScore(project.auditFindings)
    : null;

  const business = intelligenceGenerated
    ? buildBusinessIntelligence(project, site)
    : null;
  const seo = intelligenceGenerated ? buildSeoIntelligence(project, site) : null;
  const cro = intelligenceGenerated ? buildCroIntelligence(site) : null;
  const analytics = intelligenceGenerated
    ? buildAnalyticsIntelligence(site)
    : null;

  const performanceRow = project.intelligence.find(
    (result) => result.kind === "performance"
  );
  const performanceData =
    performanceRow &&
    performanceRow.data &&
    typeof performanceRow.data === "object" &&
    !Array.isArray(performanceRow.data)
      ? (performanceRow.data as Record<string, unknown>)
      : null;
  const performance = performanceData
    ? {
        performanceScore:
          typeof performanceData.performanceScore === "number"
            ? performanceData.performanceScore
            : null,
        lcpMs:
          typeof performanceData.lcpMs === "number"
            ? performanceData.lcpMs
            : null,
        cls:
          typeof performanceData.cls === "number" ? performanceData.cls : null,
        inpMs:
          typeof performanceData.inpMs === "number"
            ? performanceData.inpMs
            : null,
        source: String(performanceData.source ?? "lab"),
        strategy: String(performanceData.strategy ?? "mobile"),
      }
    : null;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">
          {project.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">{t("subtitle")}</p>
      </div>

      <ProjectTabs projectId={project.id} />

      {/* ---------- Workflow ---------- */}
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
            {t("workflow")}
          </h2>
          {strategyScore !== null && (
            <StrategyScoreBadge
              score={strategyScore}
              label={t("strategyScore")}
              tooltipTitle={t("strategyScoreTooltip.title")}
              tooltipDescription={t("strategyScoreTooltip.description")}
              tooltipCalculation={t("strategyScoreTooltip.calculation")}
            />
          )}
        </div>
        <IntelligenceActions
          projectId={project.id}
          hasWebsite={Boolean(project.website)}
          hasSnapshot={Boolean(project.websiteSnapshot)}
          hasFindings={hasFindings}
          hasCompetitors={project.competitors.length > 0}
          hasCompetitorAnalysis={competitorAnalysisComplete}
          hasGeneratedIntelligence={intelligenceGenerated}
          hasPerformance={Boolean(performance)}
        />
      </section>

      {/* ---------- Website ---------- */}
      <Card>
        <CardHeader>
          <CardTitle>{t("websiteSection")}</CardTitle>
        </CardHeader>
        <CardContent>
          {!site ? (
            <p className="text-sm text-ink-400">{t("noSnapshot")}</p>
          ) : (
            <div className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <p className="break-all text-ink-600">
                <span className="font-medium text-ink-900">URL:</span> {site.url}
              </p>
              <p className="text-ink-600">
                <span className="font-medium text-ink-900">Title:</span>{" "}
                {site.title ?? t("missing")}
              </p>
              <p className="text-ink-600">
                <span className="font-medium text-ink-900">Description:</span>{" "}
                {site.description ? `${site.description.slice(0, 100)}` : t("missing")}
              </p>
              <p className="text-ink-600">
                <span className="font-medium text-ink-900">H1:</span>{" "}
                {site.headings.h1[0] ?? t("missing")}
              </p>
              <p className="text-ink-600">
                SSL <StatusDot ok={site.ssl} /> · robots.txt{" "}
                <StatusDot ok={site.robotsTxt} /> · sitemap.xml{" "}
                <StatusDot ok={site.sitemapXml} />
              </p>
              <p className="text-ink-600">
                FAQ <StatusDot ok={site.faq.length > 0 || site.hasFaqSchema} /> ·{" "}
                Schema <StatusDot ok={site.schemaTypes.length > 0} /> · Maps{" "}
                <StatusDot ok={site.hasGoogleMaps} />
              </p>
              <p className="text-ink-600">
                CTA: {site.ctaButtons.length} · {t("formsLabel")}: {site.forms.length} ·{" "}
                {t("phonesLabel")}: {site.phones.length}
              </p>
              <p className="text-ink-600">
                GA4 <StatusDot ok={site.analytics.hasGa4} /> · GTM{" "}
                <StatusDot ok={site.analytics.hasGtm} /> · Consent{" "}
                <StatusDot ok={site.analytics.hasConsentMode} />
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---------- Crawled pages ---------- */}
      {project.websiteSnapshot && (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
              {t("crawlSection")}
            </h2>
            <p className="text-xs text-ink-400">
              {t("crawlStats", {
                pages: project.crawledPages.length,
                issues: project.crawledPages.filter(
                  (page) => Array.isArray(page.issues) && page.issues.length > 0
                ).length,
              })}
            </p>
          </div>
          <CrawledPagesTable pages={project.crawledPages} />
        </section>
      )}

      {/* ---------- Business ---------- */}
      {business && (
        <Card>
          <CardHeader>
            <CardTitle>Business</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-x-8 gap-y-2 text-sm text-ink-600 sm:grid-cols-2">
            <p>
              <span className="font-medium text-ink-900">{t("mainService")}:</span>{" "}
              {business.mainService}
            </p>
            <p>
              <span className="font-medium text-ink-900">{t("salesDriver")}:</span>{" "}
              {business.salesDriver}
            </p>
            <p>
              <span className="font-medium text-ink-900">{t("mainRisk")}:</span>{" "}
              {business.mainRisk}
            </p>
            <p>
              <span className="font-medium text-ink-900">{t("mainAdvantage")}:</span>{" "}
              {business.mainAdvantage}
            </p>
          </CardContent>
        </Card>
      )}

      {/* ---------- SEO ---------- */}
      {seo && (
        <Card>
          <CardHeader>
            <CardTitle>{t("seoSection")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-ink-600">
            <p>
              Title: <span className="font-medium text-ink-900">{seo.title.status}</span> ·{" "}
              Description: <span className="font-medium text-ink-900">{seo.description.status}</span> ·{" "}
              H1: <span className="font-medium text-ink-900">{seo.h1.status}</span> ·{" "}
              ALT: <span className="font-medium text-ink-900">{seo.imageAltCoverage === null ? "—" : `${seo.imageAltCoverage}%`}</span>
            </p>
            {seo.coreRecommendations.length > 0 && (
              <ul className="grid gap-1">
                {seo.coreRecommendations.map((recommendation) => (
                  <li key={recommendation} className="text-xs">
                    • {recommendation}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* ---------- Competitors ---------- */}
      <section className="grid gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("competitorsSection")}
        </h2>
        <AddCompetitorForm projectId={project.id} />
        {project.competitors.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line bg-white px-5 py-6 text-center text-sm text-ink-400">
            {t("noCompetitors")}
          </p>
        ) : (
          project.competitors.map((competitor) => {
            const view = competitor.snapshot
              ? readCompetitorSnapshot(competitor, competitor.snapshot)
              : null;
            const rows = view && site ? compareWithCompetitor(site, view) : null;

            return (
              <Card key={competitor.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{competitor.name}</CardTitle>
                  <p className="text-xs text-ink-400">
                    {competitor.website ?? t("noWebsite")}
                  </p>
                </CardHeader>
                <CardContent>
                  {!view ? (
                    <p className="text-sm text-ink-400">{t("notScanned")}</p>
                  ) : (
                    <div className="grid gap-3">
                      {rows && (
                        <div className="overflow-x-auto rounded-lg border border-line">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead className="bg-surface">
                              <tr>
                                <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                                  {t("criterion")}
                                </th>
                                <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                                  {t("ourSite")}
                                </th>
                                <th className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                                  {competitor.name}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row) => (
                                <tr key={row.criterion} className="border-t border-line">
                                  <td className="px-3 py-1.5 text-ink-900">{row.criterion}</td>
                                  <td className={`px-3 py-1.5 ${row.winner === "competitor" ? "text-red-600" : "text-ink-600"}`}>
                                    {row.ours}
                                  </td>
                                  <td className={`px-3 py-1.5 ${row.winner === "competitor" ? "font-semibold text-emerald-600" : "text-ink-600"}`}>
                                    {row.competitor}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <p className="text-xs text-ink-600">
                        <span className="font-medium text-emerald-700">
                          {t("advantages")}:
                        </span>{" "}
                        {view.advantages.join("; ") || "—"}
                      </p>
                      <p className="text-xs text-ink-600">
                        <span className="font-medium text-red-700">
                          {t("disadvantages")}:
                        </span>{" "}
                        {view.disadvantages.join("; ") || "—"}
                      </p>
                      {(() => {
                        const crawl =
                          competitor.snapshot?.crawl &&
                          typeof competitor.snapshot.crawl === "object" &&
                          !Array.isArray(competitor.snapshot.crawl)
                            ? (competitor.snapshot.crawl as Record<string, unknown>)
                            : null;
                        if (!crawl) return null;
                        return (
                          <p className="text-[11px] text-ink-400">
                            {t("competitorCrawlStats", {
                              pages: Number(crawl.pagesCrawled ?? 0),
                              issues: Number(crawl.pagesWithIssues ?? 0),
                              words: Number(crawl.avgWordCount ?? 0),
                            })}
                          </p>
                        );
                      })()}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </section>

      {/* ---------- CRO ---------- */}
      {cro && cro.checks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("croSection")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {cro.checks.map((check) => (
                <p key={check.element} className="text-xs text-ink-600">
                  <StatusDot ok={check.status === "present"} />{" "}
                  <span className="font-medium text-ink-900">{check.element}</span>{" "}
                  — {check.note}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ---------- Analytics ---------- */}
      {analytics && (
        <Card>
          <CardHeader>
            <CardTitle>{t("analyticsSection")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            <p className="text-sm text-ink-600">
              GA4: <span className="font-medium text-ink-900">{analytics.ga4}</span> ·{" "}
              GTM: <span className="font-medium text-ink-900">{analytics.gtm}</span> ·{" "}
              Consent Mode:{" "}
              <span className="font-medium text-ink-900">{analytics.consentMode}</span>
            </p>
            <div className="grid gap-1 sm:grid-cols-2">
              {analytics.trackableEvents.map((event) => (
                <p key={event.event} className="text-xs text-ink-600">
                  <StatusDot ok={event.possible} />{" "}
                  <span className="font-mono">{event.event}</span> — {event.note}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ---------- Performance (PageSpeed / Core Web Vitals) ---------- */}
      {performance && (
        <Card>
          <CardHeader>
            <CardTitle>{t("performanceSection")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            <div className="flex flex-wrap items-center gap-4 text-sm text-ink-600">
              {performance.performanceScore !== null && (
                <span
                  className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${scoreColor(performance.performanceScore)}`}
                >
                  Performance: {performance.performanceScore}/100
                </span>
              )}
              <span>
                LCP:{" "}
                <span className="font-medium text-ink-900">
                  {performance.lcpMs !== null
                    ? `${(performance.lcpMs / 1000).toFixed(1)} c`
                    : "—"}
                </span>
              </span>
              <span>
                CLS:{" "}
                <span className="font-medium text-ink-900">
                  {performance.cls !== null ? performance.cls.toFixed(2) : "—"}
                </span>
              </span>
              <span>
                INP:{" "}
                <span className="font-medium text-ink-900">
                  {performance.inpMs !== null
                    ? `${Math.round(performance.inpMs)} мс`
                    : "—"}
                </span>
              </span>
            </div>
            <p className="text-[11px] text-ink-400">
              {t("performanceMeta", {
                source: performance.source,
                strategy: performance.strategy,
              })}
            </p>
          </CardContent>
        </Card>
      )}

      {/* ---------- Findings ---------- */}
      <section className="grid gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-600">
          {t("findingsSection")}
        </h2>
        <FindingsTable findings={project.auditFindings} />
      </section>
    </div>
  );
}
