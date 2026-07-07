import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { scanWebsite } from "./scanner";
import { crawlSite } from "./crawler";
import {
  parseHtml,
  parseTitle,
  parseMetaDescription,
  parseCanonical,
  parseFavicon,
  parseLanguage,
  parseHreflangs,
  parseOpenGraph,
  parseHeadings,
  parseNavigationLinks,
  parseFooterPresent,
  parsePhones,
  parseEmails,
  parseAddresses,
  parseGoogleMaps,
  parseSchema,
  parseFaq,
  parseCtaButtons,
  parseButtons,
  parseForms,
  parseBeforeAfter,
  parseReviews,
  parseLinks,
  parseImages,
  parseOnlineBooking,
  parsePrices,
  parseAnalytics,
  parseBodyText,
} from "./parser";
import type { CrawlResult, ScanResult, WebsiteExtraction } from "./types";

const SERVICE_HINT_PATTERN =
  /(услуг|leistung|service|angebot|preis|цен)/i;

/**
 * Heuristic service list: project services (source of truth) merged with
 * H2/H3 headings that look like service names.
 */
function extractServices(
  project: Project,
  headings: { h2: string[]; h3: string[] },
  navigationLinks: string[]
): string[] {
  const services = new Set<string>(
    project.services
      .split(/[,;\n]/)
      .map((service) => service.trim())
      .filter(Boolean)
  );

  const candidates = [...headings.h2, ...headings.h3, ...navigationLinks];
  for (const candidate of candidates) {
    if (
      candidate.length >= 4 &&
      candidate.length <= 60 &&
      SERVICE_HINT_PATTERN.test(candidate)
    ) {
      services.add(candidate);
    }
    if (services.size >= 25) break;
  }

  return [...services];
}

/** Extracts a full WebsiteExtraction from a live URL. */
export async function extractWebsite(
  url: string,
  project: Project
): Promise<WebsiteExtraction> {
  const scan = await scanWebsite(url);
  return extractFromScan(scan, project);
}

/** Extracts a WebsiteExtraction from an already-fetched scan result. */
export function extractFromScan(
  scan: ScanResult,
  project: Project
): WebsiteExtraction {
  const $ = parseHtml(scan.html);
  const bodyText = parseBodyText($);

  const schema = parseSchema($);
  const headings = parseHeadings($);
  const navigationLinks = parseNavigationLinks($);
  const links = parseLinks($, scan.finalUrl);

  return {
    url: scan.finalUrl,
    ssl: scan.finalUrl.startsWith("https://"),
    title: parseTitle($),
    description: parseMetaDescription($),
    canonical: parseCanonical($),
    favicon: parseFavicon($),
    language: parseLanguage($),
    hreflangs: parseHreflangs($),
    headings,
    navigationLinks,
    footerPresent: parseFooterPresent($),
    phones: parsePhones($, bodyText),
    emails: parseEmails($, bodyText),
    addresses: parseAddresses($),
    hasGoogleMaps: parseGoogleMaps($),
    faq: parseFaq($, schema),
    schema,
    openGraph: parseOpenGraph($),
    ctaButtons: parseCtaButtons($),
    forms: parseForms($),
    buttons: parseButtons($),
    hasBeforeAfter: parseBeforeAfter($, bodyText),
    reviews: parseReviews($, schema),
    services: extractServices(project, headings, navigationLinks),
    internalLinks: links.internal,
    externalLinks: links.external,
    socialLinks: links.social,
    images: parseImages($),
    hasOnlineBooking: parseOnlineBooking($, bodyText),
    hasPrices: parsePrices(bodyText),
    robotsTxt: scan.robotsTxt,
    sitemapXml: scan.sitemapXml,
    sitemapPages: scan.sitemapPages,
    analytics: parseAnalytics(scan.html),
  };
}

/**
 * Scans the project website and upserts the WebsiteSnapshot row.
 * Complex structures are stored as Json; site-level booleans and
 * analytics signals live inside the `contacts`/`schema` Json blobs.
 */
export async function scanAndStoreWebsite(project: Project) {
  if (!project.website) {
    throw new Error("Project has no website URL");
  }

  const extraction = await extractWebsite(project.website, project);

  const data = {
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

  const snapshot = await prisma.websiteSnapshot.upsert({
    where: { projectId: project.id },
    create: { projectId: project.id, ...data },
    update: data,
  });

  return { snapshot, extraction };
}

/**
 * Full-site scan: renders the main page (SPA-aware), crawls the site
 * (queue + concurrency + per-host rate limit + robots.txt), stores every
 * crawled page as a CrawledPage row and upserts the WebsiteSnapshot with
 * crawl statistics inside `contacts.crawl`.
 */
export async function crawlAndStoreWebsite(project: Project) {
  if (!project.website) {
    throw new Error("Project has no website URL");
  }

  const scan = await scanWebsite(project.website);
  const extraction = extractFromScan(scan, project);

  const crawl: CrawlResult = await crawlSite(scan.finalUrl, {
    seeds: scan.sitemapPages,
    robotsTxt: scan.robotsText,
  });

  // Persist crawled pages (idempotent: full replace per project)
  await prisma.$transaction([
    prisma.crawledPage.deleteMany({ where: { projectId: project.id } }),
    prisma.crawledPage.createMany({
      data: crawl.pages.map((page) => ({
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
      })),
      skipDuplicates: true,
    }),
  ]);

  // Snapshot: main-page extraction + crawl-wide internal link coverage + stats
  const crawledUrls = crawl.pages
    .filter((page) => page.status > 0 && page.status < 400)
    .map((page) => page.url);

  const mergedInternalLinks = [
    ...new Set([...extraction.internalLinks, ...crawledUrls]),
  ].slice(0, 200);

  const data = {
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
      crawl: crawl.stats,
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
    internalLinks: mergedInternalLinks,
    externalLinks: extraction.externalLinks,
    socialLinks: extraction.socialLinks,
    forms: extraction.forms,
    images: extraction.images,
  };

  const snapshot = await prisma.websiteSnapshot.upsert({
    where: { projectId: project.id },
    create: { projectId: project.id, ...data },
    update: data,
  });

  return { snapshot, extraction, crawl };
}
