import type { Competitor, Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { extractWebsite } from "@/lib/intelligence/website/extractor";
import { crawlSite } from "@/lib/intelligence/website/crawler";
import type { WebsiteExtraction } from "@/lib/intelligence/website/types";
import { deriveCompetitorSummary } from "./analyzer";

/**
 * Scans one competitor website (reusing the website extractor) and
 * upserts its CompetitorSnapshot. Competitors without a website are skipped.
 */
type CompetitorCrawlSummary = {
  pagesCrawled: number;
  pagesFailed: number;
  pagesWithIssues: number;
  avgWordCount: number;
  timeBudgetReached?: boolean;
  maxPagesReached: boolean;
};

/**
 * Upserts the CompetitorSnapshot from a website extraction.
 * Used by the legacy single-shot scan and by the chunked crawl job.
 */
export async function upsertCompetitorSnapshot(
  competitorId: string,
  extraction: WebsiteExtraction,
  crawlSummary?: CompetitorCrawlSummary
) {
  const summary = deriveCompetitorSummary(extraction);

  const data = {
    ...(crawlSummary ? { crawl: crawlSummary } : {}),
    title: summary.title,
    description: summary.description,
    services: summary.services,
    cta: summary.cta,
    reviews: summary.reviews,
    rating: summary.rating,
    faq: summary.faq,
    schema: summary.schemaTypes,
    phones: summary.phones,
    emails: summary.emails,
    socialLinks: summary.socialLinks,
    advantages: summary.advantages,
    disadvantages: summary.disadvantages,
  };

  return prisma.competitorSnapshot.upsert({
    where: { competitorId },
    create: { competitorId, ...data },
    update: data,
  });
}

export async function scanCompetitor(
  competitor: Competitor,
  project: Project
): Promise<{ ok: boolean; error?: string }> {
  if (!competitor.website) {
    return { ok: false, error: "no website" };
  }

  let extraction: WebsiteExtraction;
  try {
    extraction = await extractWebsite(competitor.website, project);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "scan failed",
    };
  }

  const summary = deriveCompetitorSummary(extraction);

  // Mini-crawl of the competitor site: small page cap + shared time budget,
  // reusing the stage-6 crawler (its Vercel time budget applies too).
  const competitorMaxPages = Number(process.env.SCANNER_COMPETITOR_MAX_PAGES);
  const crawl = await crawlSite(extraction.url, {
    maxPages:
      Number.isFinite(competitorMaxPages) && competitorMaxPages > 0
        ? competitorMaxPages
        : 5,
    maxDepth: 1,
    concurrency: 2,
  });

  const okPages = crawl.pages.filter(
    (page) => page.status > 0 && page.status < 400
  );

  const crawlSummary = {
    pagesCrawled: okPages.length,
    pagesFailed: crawl.stats.pagesFailed,
    pagesWithIssues: okPages.filter((page) => page.issues.length > 0).length,
    avgWordCount:
      okPages.length > 0
        ? Math.round(
            okPages.reduce((sum, page) => sum + page.wordCount, 0) /
              okPages.length
          )
        : 0,
    timeBudgetReached: crawl.stats.timeBudgetReached,
    maxPagesReached: crawl.stats.maxPagesReached,
  };

  const data = {
    crawl: crawlSummary,
    title: summary.title,
    description: summary.description,
    services: summary.services,
    cta: summary.cta,
    reviews: summary.reviews,
    rating: summary.rating,
    faq: summary.faq,
    schema: summary.schemaTypes,
    phones: summary.phones,
    emails: summary.emails,
    socialLinks: summary.socialLinks,
    advantages: summary.advantages,
    disadvantages: summary.disadvantages,
  };

  await prisma.competitorSnapshot.upsert({
    where: { competitorId: competitor.id },
    create: { competitorId: competitor.id, ...data },
    update: data,
  });

  return { ok: true };
}

/** Scans all competitors of a project sequentially. */
export async function scanAllCompetitors(project: Project) {
  const competitors = await prisma.competitor.findMany({
    where: { projectId: project.id },
  });

  const results: { competitorId: string; name: string; ok: boolean; error?: string }[] = [];

  for (const competitor of competitors) {
    const result = await scanCompetitor(competitor, project);
    results.push({ competitorId: competitor.id, name: competitor.name, ...result });
  }

  return results;
}
