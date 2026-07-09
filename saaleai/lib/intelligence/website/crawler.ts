import * as cheerio from "cheerio";
import { fetchPageHtml } from "./renderer";
import type { CrawledPageData, CrawlResult, PageIssue } from "./types";

/**
 * Same-origin BFS crawler with:
 * - page limit           (SCANNER_MAX_PAGES, default 6)
 * - depth limit          (SCANNER_MAX_DEPTH, default 2)
 * - concurrency          (SCANNER_CONCURRENCY, default 2 workers)
 * - per-host rate limit  (SCANNER_REQUEST_DELAY_MS, default 100ms between requests)
 * - robots.txt Disallow rules for User-agent: *
 */

const THIN_CONTENT_WORDS = 150;

function envInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function envNonNegativeInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function defaultTimeBudgetMs(): number {
  return process.env.VERCEL === "1" ? 8_000 : 0;
}

export type CrawlOptions = {
  maxPages?: number;
  maxDepth?: number;
  concurrency?: number;
  requestDelayMs?: number;
  timeBudgetMs?: number;
  /** Extra seed URLs (e.g. from sitemap.xml). */
  seeds?: string[];
  robotsTxt?: string | null;
};

/* --------------------------------- robots --------------------------------- */

/** Minimal robots.txt parser: Disallow rules in the `User-agent: *` group. */
export function parseRobotsDisallow(robotsTxt: string): string[] {
  const rules: string[] = [];
  let inStarGroup = false;

  for (const rawLine of robotsTxt.split("\n")) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;

    const [rawKey, ...rest] = line.split(":");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(":").trim();

    if (key === "user-agent") {
      inStarGroup = value === "*";
    } else if (inStarGroup && key === "disallow" && value) {
      rules.push(value);
    }
  }

  return rules;
}

export function isDisallowed(pathname: string, disallowRules: string[]): boolean {
  return disallowRules.some((rule) => pathname.startsWith(rule));
}

/* ------------------------------ url utilities ----------------------------- */

const SKIP_EXTENSIONS =
  /\.(jpg|jpeg|png|gif|webp|svg|ico|css|js|mjs|json|xml|gz|rss|atom|txt|csv|pdf|zip|rar|7z|mp3|mp4|avi|mov|webm|woff2?|ttf|eot|docx?|xlsx?|pptx?)(\?|$)/i;

export function isCrawlableHtmlUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    return !SKIP_EXTENSIONS.test(parsed.pathname);
  } catch {
    return false;
  }
}

/** Normalizes a URL for dedup: strips hash and trailing slash. */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = "";
    let result = parsed.toString();
    if (result.endsWith("/") && parsed.pathname !== "/") {
      result = result.slice(0, -1);
    }
    return result;
  } catch {
    return url;
  }
}

export function extractPageData(
  html: string,
  url: string,
  status: number,
  depth: number,
  renderedWithJs: boolean,
  origin: string
): CrawledPageData {
  const $ = cheerio.load(html);

  const title = $("head title").first().text().trim() || null;
  const description =
    $('meta[name="description"]').attr("content")?.trim() || null;
  const h1 = $("h1").first().text().replace(/\s+/g, " ").trim() || null;

  const body = $("body").clone();
  body.find("script, style, noscript").remove();
  const text = body.text().replace(/\s+/g, " ").trim();
  const wordCount = text.length > 0 ? text.split(" ").length : 0;

  const internalLinks: string[] = [];
  const seen = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")?.trim();
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
    if (href.startsWith("mailto:") || href.startsWith("tel:")) return;

    try {
      const absolute = normalizeUrl(new URL(href, url).toString());
      if (
        absolute.startsWith(origin) &&
        isCrawlableHtmlUrl(absolute) &&
        !seen.has(absolute)
      ) {
        seen.add(absolute);
        internalLinks.push(absolute);
      }
    } catch {
      // invalid href — skip
    }
  });

  const issues: PageIssue[] = [];
  if (status >= 400) issues.push("httpError");
  if (status < 400) {
    if (!title) issues.push("missingTitle");
    if (!description) issues.push("missingDescription");
    if (!h1) issues.push("missingH1");
    if (wordCount < THIN_CONTENT_WORDS) issues.push("thinContent");
  }

  return {
    url,
    status,
    depth,
    title,
    description,
    h1,
    wordCount,
    renderedWithJs,
    issues,
    internalLinks,
  };
}

/* ------------------------------- rate limiter ------------------------------ */

/** Serializes request start times so requests are at least `delayMs` apart. */
class RateLimiter {
  private nextAvailableAt = 0;

  constructor(private readonly delayMs: number) {}

  async acquire(): Promise<void> {
    const now = Date.now();
    const startAt = Math.max(now, this.nextAvailableAt);
    this.nextAvailableAt = startAt + this.delayMs;
    const wait = startAt - now;
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

/* --------------------------------- crawler -------------------------------- */

export async function crawlSite(
  startUrl: string,
  options: CrawlOptions = {}
): Promise<CrawlResult> {
  const maxPages = options.maxPages ?? envInt("SCANNER_MAX_PAGES", 6);
  const maxDepth = options.maxDepth ?? envInt("SCANNER_MAX_DEPTH", 2);
  const concurrency = options.concurrency ?? envInt("SCANNER_CONCURRENCY", 2);
  const requestDelayMs =
    options.requestDelayMs ?? envInt("SCANNER_REQUEST_DELAY_MS", 100);
  const timeBudgetMs =
    options.timeBudgetMs ??
    envNonNegativeInt("SCANNER_TIME_BUDGET_MS", defaultTimeBudgetMs());

  const startedAt = Date.now();
  const deadlineAt =
    timeBudgetMs > 0 ? startedAt + timeBudgetMs : Number.POSITIVE_INFINITY;
  const origin = new URL(startUrl).origin;
  const disallowRules = options.robotsTxt
    ? parseRobotsDisallow(options.robotsTxt)
    : [];

  const queue: { url: string; depth: number }[] = [];
  const enqueued = new Set<string>();
  const pages: CrawledPageData[] = [];
  const limiter = new RateLimiter(requestDelayMs);

  let blockedByRobots = 0;
  let pagesFailed = 0;
  let maxPagesReached = false;
  let timeBudgetReached = false;
  // Reserve a crawl slot at enqueue time so concurrent workers
  // cannot overshoot maxPages.
  let reserved = 0;

  const reachedTimeBudget = (): boolean => {
    if (Date.now() < deadlineAt) return false;
    timeBudgetReached = true;
    return true;
  };

  const tryEnqueue = (url: string, depth: number): void => {
    if (reachedTimeBudget()) return;

    const normalized = normalizeUrl(url);
    if (enqueued.has(normalized)) return;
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

    if (reserved >= maxPages) {
      maxPagesReached = true;
      return;
    }

    reserved += 1;
    enqueued.add(normalized);
    queue.push({ url: normalized, depth });
  };

  tryEnqueue(startUrl, 0);
  for (const seed of options.seeds ?? []) {
    tryEnqueue(seed, 1);
  }

  const worker = async (): Promise<void> => {
    for (;;) {
      if (reachedTimeBudget()) return;

      const item = queue.shift();
      if (!item) return;

      await limiter.acquire();
      if (reachedTimeBudget()) return;

      try {
        const rendered = await fetchPageHtml(item.url);
        const page = extractPageData(
          rendered.html,
          rendered.finalUrl,
          rendered.status,
          item.depth,
          rendered.renderedWithJs,
          origin
        );
        pages.push(page);

        if (page.status < 400) {
          for (const link of page.internalLinks) {
            tryEnqueue(link, item.depth + 1);
          }
        }
      } catch (error) {
        pagesFailed += 1;
        pages.push({
          url: item.url,
          status: 0,
          depth: item.depth,
          title: null,
          description: null,
          h1: null,
          wordCount: 0,
          renderedWithJs: false,
          issues: ["httpError"],
          internalLinks: [],
        });
        console.warn(
          `Crawl failed for ${item.url}:`,
          error instanceof Error ? error.message : error
        );
      }
    }
  };

  // Worker pool: each worker drains the shared queue. Newly discovered
  // links are appended to the queue, and idle workers pick them up on
  // the next pass, so a single wave-loop keeps all workers busy.
  while (queue.length > 0) {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, queue.length) }, () => worker())
    );
  }

  return {
    pages,
    stats: {
      pagesCrawled: pages.filter((page) => page.status > 0 && page.status < 400)
        .length,
      pagesFailed:
        pagesFailed + pages.filter((page) => page.status >= 400).length,
      jsRenderedPages: pages.filter((page) => page.renderedWithJs).length,
      blockedByRobots,
      durationMs: Date.now() - startedAt,
      maxPagesReached,
      timeBudgetReached,
    },
  };
}
