import type { CrawlJob, Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { scanWebsite } from "./scanner";
import { extractFromScan } from "./extractor";
import {
  extractPageData,
  isCrawlableHtmlUrl,
  normalizeUrl,
  parseRobotsDisallow,
  isDisallowed,
} from "./crawler";
import { fetchPageHtml } from "./renderer";

/**
 * Resumable, chunked site crawl for large sites on serverless hosting.
 *
 * The classic in-request crawl (stage 6) hits the serverless time limit
 * on sites bigger than ~10–15 pages. This module splits the crawl into
 * chunks: crawl state (queue + dedup set + counters) lives in the
 * CrawlJob row, each API call processes pages only until its time budget
 * runs out, and the client keeps calling until `done: true`. Works on
 * Vercel Hobby without Redis or workers; page rows are written
 * incrementally, so partial progress is never lost.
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

type QueueItem = { url: string; depth: number };

export type CrawlProgress = {
  done: boolean;
  pagesDone: number;
  pagesFailed: number;
  queued: number;
  blockedByRobots: number;
  maxPagesReached: boolean;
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

function progressOf(job: CrawlJob, done: boolean): CrawlProgress {
  return {
    done,
    pagesDone: job.pagesDone,
    pagesFailed: job.pagesFailed,
    queued: asQueue(job.queue).length,
    blockedByRobots: job.blockedByRobots,
    maxPagesReached: job.maxPagesReached,
  };
}

/**
 * Starts a fresh crawl job: renders the main page (SPA-aware), upserts the
 * WebsiteSnapshot from it, clears previous pages, seeds the queue with the
 * main page + sitemap URLs and stores the job.
 */
async function startJob(project: Project): Promise<CrawlJob> {
  if (!project.website) {
    throw new Error("Project has no website URL");
  }

  const scan = await scanWebsite(project.website);
  const extraction = extractFromScan(scan, project);
  const origin = new URL(scan.finalUrl).origin;

  // Snapshot from the main page (crawl stats are attached when the job finishes)
  const snapshotData = {
    url: extraction.url,
    title: extraction.title,
    description: extraction.description,
    canonical: extraction.canonical,
    favicon: extraction.favicon,
    language: extraction.language,
    headings: extraction.headings,
    services: extraction.services,
    contacts: {
      hasGoogleMaps: extraction.hasGoogleMaps,
      hasOnlineBooking: extraction.hasOnlineBooking,
      hasPrices: extraction.hasPrices,
      hasBeforeAfter: extraction.hasBeforeAfter,
      footerPresent: extraction.footerPresent,
      ssl: extraction.ssl,
      robotsTxt: extraction.robotsTxt,
      sitemapXml: extraction.sitemapXml,
      hreflangs: extraction.hreflangs,
      navigationLinks: extraction.navigationLinks,
      analytics: extraction.analytics,
      openGraph: extraction.openGraph,
      sitemapPages: extraction.sitemapPages,
      renderedWithJs: scan.renderedWithJs,
    },
    emails: extraction.emails,
    phones: extraction.phones,
    addresses: extraction.addresses,
    ctaButtons: extraction.ctaButtons,
    faq: extraction.faq,
    reviews: extraction.reviews,
    schema: {
      types: extraction.schema.types,
      hasFaqPage: extraction.schema.hasFaqPage,
      hasLocalBusiness: extraction.schema.hasLocalBusiness,
      hasAggregateRating: extraction.schema.hasAggregateRating,
    },
    internalLinks: extraction.internalLinks,
    externalLinks: extraction.externalLinks,
    socialLinks: extraction.socialLinks,
    forms: extraction.forms,
    images: extraction.images,
  };

  const maxPages = envInt("SCANNER_MAX_PAGES", 30);
  const maxDepth = envInt("SCANNER_MAX_DEPTH", 3);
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

  const [, , job] = await prisma.$transaction([
    prisma.websiteSnapshot.upsert({
      where: { projectId: project.id },
      create: { projectId: project.id, ...snapshotData },
      update: snapshotData,
    }),
    prisma.crawledPage.deleteMany({ where: { projectId: project.id } }),
    prisma.crawlJob.upsert({
      where: { projectId: project.id },
      create: {
        projectId: project.id,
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
        blockedByRobots,
        maxPagesReached,
      },
    }),
  ]);

  return job;
}

/** Marks the job done and attaches final crawl stats to the snapshot. */
async function finishJob(job: CrawlJob): Promise<void> {
  const snapshot = await prisma.websiteSnapshot.findUnique({
    where: { projectId: job.projectId },
  });

  const okPages = await prisma.crawledPage.findMany({
    where: { projectId: job.projectId, status: { gte: 200, lt: 400 } },
    select: { url: true, renderedWithJs: true },
  });
  const htmlPages = okPages.filter((page) => isCrawlableHtmlUrl(page.url));

  const contacts =
    snapshot &&
    snapshot.contacts &&
    typeof snapshot.contacts === "object" &&
    !Array.isArray(snapshot.contacts)
      ? (snapshot.contacts as Record<string, unknown>)
      : {};

  const previousInternal = Array.isArray(snapshot?.internalLinks)
    ? (snapshot?.internalLinks as unknown[]).filter(
        (item): item is string => typeof item === "string"
      )
    : [];

  await prisma.$transaction([
    prisma.crawlJob.update({
      where: { id: job.id },
      data: { status: "done", queue: [] },
    }),
    ...(snapshot
      ? [
          prisma.websiteSnapshot.update({
            where: { projectId: job.projectId },
            data: {
              internalLinks: [
                ...new Set([
                  ...previousInternal,
                  ...htmlPages.map((page) => page.url),
                ]),
              ].slice(0, 200),
              contacts: {
                ...contacts,
                crawl: {
                  pagesCrawled: htmlPages.length,
                  pagesFailed: job.pagesFailed,
                  jsRenderedPages: htmlPages.filter((page) => page.renderedWithJs)
                    .length,
                  blockedByRobots: job.blockedByRobots,
                  maxPagesReached: job.maxPagesReached,
                },
              },
            },
          }),
        ]
      : []),
  ]);
}

/**
 * Runs one crawl chunk within the time budget.
 * Call repeatedly until `done: true`.
 */
export async function runCrawlChunk(project: Project): Promise<CrawlProgress> {
  let job = await prisma.crawlJob.findUnique({
    where: { projectId: project.id },
  });

  if (!job || job.status === "done") {
    job = await startJob(project);
  }

  const deadlineAt = Date.now() + chunkBudgetMs();
  const requestDelayMs = envInt("SCANNER_REQUEST_DELAY_MS", 100);
  const maxPages = envInt("SCANNER_MAX_PAGES", 30);
  const maxDepth = envInt("SCANNER_MAX_DEPTH", 3);

  const queue = asQueue(job.queue);
  const enqueued = new Set(asStringArray(job.enqueued));
  const disallowRules = job.robotsText
    ? parseRobotsDisallow(job.robotsText)
    : [];

  let { pagesDone, pagesFailed, blockedByRobots, maxPagesReached } = job;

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

  // Sequential within a chunk: state stays consistent and the per-host
  // rate limit is respected by construction.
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

      await prisma.crawledPage.upsert({
        where: { projectId_url: { projectId: project.id, url: page.url } },
        create: {
          projectId: project.id,
          url: page.url,
          status: page.status,
          depth: page.depth,
          title: page.title,
          description: page.description,
          h1: page.h1,
          wordCount: page.wordCount,
          renderedWithJs: page.renderedWithJs,
          issues: page.issues,
        },
        update: {
          status: page.status,
          depth: page.depth,
          title: page.title,
          description: page.description,
          h1: page.h1,
          wordCount: page.wordCount,
          renderedWithJs: page.renderedWithJs,
          issues: page.issues,
        },
      });

      pagesDone += 1;
      if (page.status >= 400) pagesFailed += 1;

      if (page.status < 400) {
        for (const link of page.internalLinks) {
          tryEnqueue(link, item.depth + 1);
        }
      }
    } catch (error) {
      pagesDone += 1;
      pagesFailed += 1;
      console.warn(
        `Crawl chunk failed for ${item.url}:`,
        error instanceof Error ? error.message : error
      );
    }

    if (queue.length > 0 && requestDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, requestDelayMs));
    }
  }

  const updated = await prisma.crawlJob.update({
    where: { id: job.id },
    data: {
      queue,
      enqueued: [...enqueued],
      pagesDone,
      pagesFailed,
      blockedByRobots,
      maxPagesReached,
    },
  });

  if (queue.length === 0) {
    await finishJob(updated);
    return progressOf(updated, true);
  }

  return progressOf(updated, false);
}
