import type { Competitor, CompetitorCrawlJob, Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { scanWebsite } from "@/lib/intelligence/website/scanner";
import { extractFromScan } from "@/lib/intelligence/website/extractor";
import {
  extractPageData,
  isCrawlableHtmlUrl,
  normalizeUrl,
  parseRobotsDisallow,
  isDisallowed,
} from "@/lib/intelligence/website/crawler";
import { fetchPageHtml } from "@/lib/intelligence/website/renderer";
import { upsertCompetitorSnapshot } from "./scanner";

/**
 * Resumable, chunked crawl of COMPETITOR sites — same idea as the project
 * crawl job (stage 8), applied per competitor:
 *
 * - crawl state lives in CompetitorCrawlJob (one row per competitor);
 * - each API call processes pages across competitors until the time budget
 *   runs out, then returns 202 + progress; the client repeats until done;
 * - unlike the project crawl, competitor pages are NOT stored as rows —
 *   only aggregate stats (pages, issues, avg words) accumulate in the job
 *   and land in CompetitorSnapshot.crawl when the competitor finishes.
 *
 * This removes the 5-page ceiling: SCANNER_COMPETITOR_MAX_PAGES can now be
 * raised safely on Vercel (default 12, depth 2).
 */

const CHUNK_TIME_BUDGET_FALLBACK_MS = 8_000;

function envInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function chunkBudgetMs(): number {
  const value = Number(process.env.SCANNER_TIME_BUDGET_MS);
  if (Number.isFinite(value) && value > 0) return value;
  return process.env.VERCEL === "1" ? CHUNK_TIME_BUDGET_FALLBACK_MS : 15_000;
}

function competitorMaxPages(): number {
  return envInt("SCANNER_COMPETITOR_MAX_PAGES", 12);
}

function competitorMaxDepth(): number {
  return envInt("SCANNER_COMPETITOR_MAX_DEPTH", 2);
}

type QueueItem = { url: string; depth: number };

export type CompetitorCrawlProgress = {
  done: boolean;
  competitorsTotal: number;
  competitorsDone: number;
  skipped: { name: string; reason: string }[];
  current: { name: string; pagesDone: number; queued: number } | null;
};

function asQueue(value: unknown): QueueItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => item as { url?: unknown; depth?: unknown })
    .filter((item) => typeof item.url === "string")
    .map((item) => ({
      url: String(item.url),
      depth: typeof item.depth === "number" ? item.depth : 0,
    }));
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * Starts a competitor crawl job: scans the main page (SPA-aware), writes
 * the base snapshot immediately (advantages/disadvantages available even
 * before the crawl finishes) and seeds the queue.
 */
async function startCompetitorJob(
  competitor: Competitor,
  project: Project
): Promise<CompetitorCrawlJob | null> {
  if (!competitor.website) return null;

  const scan = await scanWebsite(competitor.website);
  const extraction = extractFromScan(scan, project);
  await upsertCompetitorSnapshot(competitor.id, extraction);

  const origin = new URL(scan.finalUrl).origin;
  const maxPages = competitorMaxPages();
  const maxDepth = competitorMaxDepth();
  const disallowRules = scan.robotsText
    ? parseRobotsDisallow(scan.robotsText)
    : [];

  const queue: QueueItem[] = [];
  const enqueued: string[] = [];
  let blockedByRobots = 0;
  let maxPagesReached = false;

  const tryEnqueue = (url: string, depth: number) => {
    const normalized = normalizeUrl(url);
    if (enqueued.includes(normalized)) return;
    if (!normalized.startsWith(origin)) return;
    if (!isCrawlableHtmlUrl(normalized)) return;
    if (depth > maxDepth) return;
    try {
      if (isDisallowed(new URL(normalized).pathname, disallowRules)) {
        blockedByRobots += 1;
        return;
      }
    } catch {
      return;
    }
    if (enqueued.length >= maxPages) {
      maxPagesReached = true;
      return;
    }
    enqueued.push(normalized);
    queue.push({ url: normalized, depth });
  };

  tryEnqueue(scan.finalUrl, 0);
  for (const seed of scan.sitemapPages) {
    tryEnqueue(seed, 1);
  }

  return prisma.competitorCrawlJob.upsert({
    where: { competitorId: competitor.id },
    create: {
      competitorId: competitor.id,
      status: "running",
      startUrl: scan.finalUrl,
      origin,
      robotsText: scan.robotsText,
      queue,
      enqueued,
      blockedByRobots,
      maxPagesReached,
    },
    update: {
      status: "running",
      startUrl: scan.finalUrl,
      origin,
      robotsText: scan.robotsText,
      queue,
      enqueued,
      pagesDone: 0,
      pagesFailed: 0,
      pagesWithIssues: 0,
      totalWords: 0,
      blockedByRobots,
      maxPagesReached,
    },
  });
}

/** Writes the final crawl summary into CompetitorSnapshot.crawl. */
async function finishCompetitorJob(job: CompetitorCrawlJob): Promise<void> {
  const okPages = job.pagesDone - job.pagesFailed;
  const crawlSummary = {
    pagesCrawled: okPages,
    pagesFailed: job.pagesFailed,
    pagesWithIssues: job.pagesWithIssues,
    avgWordCount: okPages > 0 ? Math.round(job.totalWords / okPages) : 0,
    maxPagesReached: job.maxPagesReached,
    blockedByRobots: job.blockedByRobots,
  };

  const snapshot = await prisma.competitorSnapshot.findUnique({
    where: { competitorId: job.competitorId },
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.competitorCrawlJob.update({
      where: { id: job.id },
      data: { status: "done", queue: [] },
    }),
    ...(snapshot
      ? [
          prisma.competitorSnapshot.update({
            where: { competitorId: job.competitorId },
            data: { crawl: crawlSummary },
          }),
        ]
      : []),
  ]);
}

/** Processes one competitor's queue until the shared deadline. */
async function processCompetitorChunk(
  job: CompetitorCrawlJob,
  deadlineAt: number,
  requestDelayMs: number
): Promise<{ job: CompetitorCrawlJob; finished: boolean }> {
  const queue = asQueue(job.queue);
  const enqueued = new Set(asStringArray(job.enqueued));
  const disallowRules = job.robotsText
    ? parseRobotsDisallow(job.robotsText)
    : [];
  const maxPages = competitorMaxPages();
  const maxDepth = competitorMaxDepth();

  let { pagesDone, pagesFailed, pagesWithIssues, totalWords } = job;
  let { blockedByRobots, maxPagesReached } = job;

  const tryEnqueue = (url: string, depth: number) => {
    const normalized = normalizeUrl(url);
    if (enqueued.has(normalized)) return;
    if (!normalized.startsWith(job.origin)) return;
    if (!isCrawlableHtmlUrl(normalized)) return;
    if (depth > maxDepth) return;
    try {
      if (isDisallowed(new URL(normalized).pathname, disallowRules)) {
        blockedByRobots += 1;
        return;
      }
    } catch {
      return;
    }
    if (enqueued.size >= maxPages) {
      maxPagesReached = true;
      return;
    }
    enqueued.add(normalized);
    queue.push({ url: normalized, depth });
  };

  while (queue.length > 0 && Date.now() < deadlineAt) {
    const item = queue.shift();
    if (!item) break;

    try {
      const rendered = await fetchPageHtml(item.url);
      const page = extractPageData(
        rendered.html,
        rendered.finalUrl,
        rendered.status,
        item.depth,
        rendered.renderedWithJs,
        job.origin
      );

      pagesDone += 1;
      if (page.status >= 400 || page.status === 0) {
        pagesFailed += 1;
      } else {
        if (page.issues.length > 0) pagesWithIssues += 1;
        totalWords += page.wordCount;
        for (const link of page.internalLinks) {
          tryEnqueue(link, item.depth + 1);
        }
      }
    } catch (error) {
      pagesDone += 1;
      pagesFailed += 1;
      console.warn(
        `Competitor crawl failed for ${item.url}:`,
        error instanceof Error ? error.message : error
      );
    }

    if (queue.length > 0 && requestDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, requestDelayMs));
    }
  }

  const updated = await prisma.competitorCrawlJob.update({
    where: { id: job.id },
    data: {
      queue,
      enqueued: [...enqueued],
      pagesDone,
      pagesFailed,
      pagesWithIssues,
      totalWords,
      blockedByRobots,
      maxPagesReached,
    },
  });

  if (queue.length === 0) {
    await finishCompetitorJob(updated);
    return { job: updated, finished: true };
  }

  return { job: updated, finished: false };
}

/**
 * Runs one chunk of competitor crawling across ALL project competitors.
 * Competitors are processed in order; within a chunk the crawl moves to
 * the next competitor as soon as the previous one finishes, until the
 * time budget is spent. Call repeatedly until `done: true`.
 *
 * `restart: true` (the first call of a new Analyze Competitors run)
 * drops all existing jobs so every competitor is re-crawled fresh;
 * subsequent calls pass `restart: false` and resume where they stopped.
 */
export async function runCompetitorCrawlChunk(
  project: Project,
  restart: boolean
): Promise<CompetitorCrawlProgress> {
  if (restart) {
    await prisma.competitorCrawlJob.deleteMany({
      where: { competitor: { projectId: project.id } },
    });
  }

  const competitors = await prisma.competitor.findMany({
    where: { projectId: project.id },
    include: { crawlJob: true },
    orderBy: { createdAt: "asc" },
  });

  const deadlineAt = Date.now() + chunkBudgetMs();
  const requestDelayMs = envInt("SCANNER_REQUEST_DELAY_MS", 100);

  const skipped: { name: string; reason: string }[] = [];
  const withWebsite = competitors.filter((competitor) => {
    if (!competitor.website) {
      skipped.push({ name: competitor.name, reason: "no website" });
      return false;
    }
    return true;
  });

  let competitorsDone = 0;
  let current: CompetitorCrawlProgress["current"] = null;

  for (const competitor of withWebsite) {
    let job = restart ? null : (competitor.crawlJob ?? null);

    if (job && job.status === "done") {
      competitorsDone += 1;
      continue;
    }

    if (Date.now() >= deadlineAt) {
      // Out of budget — report the first unprocessed competitor as current
      current = current ?? { name: competitor.name, pagesDone: 0, queued: 0 };
      break;
    }

    if (!job) {
      try {
        job = await startCompetitorJob(competitor, project);
      } catch (error) {
        skipped.push({
          name: competitor.name,
          reason: error instanceof Error ? error.message : "scan failed",
        });
        competitorsDone += 1;
        continue;
      }
      if (!job) {
        competitorsDone += 1;
        continue;
      }
    }

    const result = await processCompetitorChunk(job, deadlineAt, requestDelayMs);

    if (result.finished) {
      competitorsDone += 1;
    } else {
      current = {
        name: competitor.name,
        pagesDone: result.job.pagesDone,
        queued: asQueue(result.job.queue).length,
      };
      break;
    }
  }

  return {
    done: competitorsDone >= withWebsite.length,
    competitorsTotal: withWebsite.length,
    competitorsDone,
    skipped,
    current,
  };
}
