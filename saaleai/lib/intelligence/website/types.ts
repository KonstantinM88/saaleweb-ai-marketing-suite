export type HeadingMap = {
  h1: string[];
  h2: string[];
  h3: string[];
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type FormInfo = {
  action: string;
  method: string;
  fields: string[];
};

export type ImageStats = {
  total: number;
  withAlt: number;
  withoutAlt: number;
};

export type SchemaInfo = {
  types: string[];
  hasFaqPage: boolean;
  hasLocalBusiness: boolean;
  hasAggregateRating: boolean;
  raw: unknown[];
};

export type SocialLinks = {
  facebook: string[];
  instagram: string[];
  youtube: string[];
  tiktok: string[];
  linkedin: string[];
  whatsapp: string[];
  telegram: string[];
};

export type OpenGraphInfo = {
  title: string | null;
  description: string | null;
  image: string | null;
  hasTwitterCard: boolean;
};

export type ReviewSignals = {
  hasReviewSchema: boolean;
  hasAggregateRating: boolean;
  ratingValue: number | null;
  reviewCount: number | null;
  hasReviewSection: boolean;
};

/** Everything the extractor pulls out of one page + site-level checks. */
export type WebsiteExtraction = {
  url: string;
  ssl: boolean;
  title: string | null;
  description: string | null;
  canonical: string | null;
  favicon: string | null;
  language: string | null;
  hreflangs: string[];
  headings: HeadingMap;
  navigationLinks: string[];
  footerPresent: boolean;
  phones: string[];
  emails: string[];
  addresses: string[];
  hasGoogleMaps: boolean;
  faq: FaqItem[];
  schema: SchemaInfo;
  openGraph: OpenGraphInfo;
  ctaButtons: string[];
  forms: FormInfo[];
  buttons: string[];
  hasBeforeAfter: boolean;
  reviews: ReviewSignals;
  services: string[];
  internalLinks: string[];
  externalLinks: string[];
  socialLinks: SocialLinks;
  images: ImageStats;
  hasOnlineBooking: boolean;
  hasPrices: boolean;
  robotsTxt: boolean;
  sitemapXml: boolean;
  sitemapPages: string[];
  analytics: {
    hasGa4: boolean;
    hasGtm: boolean;
    hasConsentMode: boolean;
  };
};

export type ScanResult = {
  html: string;
  finalUrl: string;
  status: number;
  renderedWithJs: boolean;
  /** Raw robots.txt content (for the crawler), null when missing. */
  robotsText: string | null;
  robotsTxt: boolean;
  sitemapXml: boolean;
  sitemapPages: string[];
};

export const FINDING_CATEGORIES = [
  "SEO",
  "GOOGLE_ADS",
  "LOCAL_SEO",
  "CRO",
  "ANALYTICS",
  "WEBSITE",
  "CONTENT",
  "PERFORMANCE",
] as const;

export const FINDING_SEVERITIES = [
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const;

export type FindingCategory = (typeof FINDING_CATEGORIES)[number];
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

export type FindingInput = {
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  recommendation: string;
};

/* ------------------------------ crawler types ----------------------------- */

export type PageIssue =
  | "missingTitle"
  | "missingDescription"
  | "missingH1"
  | "thinContent"
  | "httpError";

export type CrawledPageData = {
  url: string;
  status: number;
  depth: number;
  title: string | null;
  description: string | null;
  h1: string | null;
  wordCount: number;
  renderedWithJs: boolean;
  issues: PageIssue[];
  internalLinks: string[];
};

export type CrawlStats = {
  pagesCrawled: number;
  pagesFailed: number;
  jsRenderedPages: number;
  blockedByRobots: number;
  durationMs: number;
  maxPagesReached: boolean;
  timeBudgetReached: boolean;
};

export type CrawlResult = {
  pages: CrawledPageData[];
  stats: CrawlStats;
};

export type RenderedPage = {
  html: string;
  finalUrl: string;
  status: number;
  renderedWithJs: boolean;
};
