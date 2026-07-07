import { fetchPageHtml } from "./renderer";
import type { ScanResult } from "./types";

const FETCH_TIMEOUT_MS = 15_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; SaaleAI-Scanner/1.0; +https://saaleweb.de)";
const MAX_SITEMAP_PAGES = 50;

async function fetchText(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,application/xml,text/plain" },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function extractSitemapUrls(xml: string): string[] {
  const urls: string[] = [];
  const pattern = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null && urls.length < MAX_SITEMAP_PAGES) {
    urls.push(match[1]);
  }
  return urls;
}

/**
 * Fetches the page HTML plus site-level files (robots.txt, sitemap.xml).
 * Throws with a clear message when the main page cannot be loaded.
 */
export async function scanWebsite(url: string): Promise<ScanResult> {
  const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;

  let rendered;
  try {
    rendered = await fetchPageHtml(normalized);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "network error";
    throw new Error(`Website is unreachable: ${normalized} (${reason})`);
  }

  if (rendered.status >= 400) {
    throw new Error(`Website returned HTTP ${rendered.status}: ${normalized}`);
  }

  const finalUrl = rendered.finalUrl;
  const origin = new URL(finalUrl).origin;

  const [robots, sitemap] = await Promise.all([
    fetchText(`${origin}/robots.txt`),
    fetchText(`${origin}/sitemap.xml`),
  ]);

  return {
    html: rendered.html,
    finalUrl,
    status: rendered.status,
    renderedWithJs: rendered.renderedWithJs,
    robotsText: robots,
    robotsTxt: robots !== null && robots.trim().length > 0,
    sitemapXml: sitemap !== null && sitemap.includes("<"),
    sitemapPages: sitemap ? extractSitemapUrls(sitemap) : [],
  };
}
