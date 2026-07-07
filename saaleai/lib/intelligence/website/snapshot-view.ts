import type { WebsiteSnapshot } from "@prisma/client";
import type {
  FaqItem,
  FormInfo,
  HeadingMap,
  ImageStats,
  ReviewSignals,
} from "./types";

/** Typed, safe view over the Json columns of a WebsiteSnapshot row. */
export type SnapshotView = {
  url: string;
  title: string | null;
  description: string | null;
  canonical: string | null;
  language: string | null;
  headings: HeadingMap;
  services: string[];
  phones: string[];
  emails: string[];
  addresses: string[];
  ctaButtons: string[];
  faq: FaqItem[];
  reviews: ReviewSignals;
  schemaTypes: string[];
  hasFaqSchema: boolean;
  hasLocalBusinessSchema: boolean;
  internalLinks: string[];
  externalLinks: string[];
  socialLinks: Record<string, string[]>;
  forms: FormInfo[];
  images: ImageStats;
  ssl: boolean;
  robotsTxt: boolean;
  sitemapXml: boolean;
  hreflangs: string[];
  hasGoogleMaps: boolean;
  hasOnlineBooking: boolean;
  hasPrices: boolean;
  hasBeforeAfter: boolean;
  analytics: { hasGa4: boolean; hasGtm: boolean; hasConsentMode: boolean };
  openGraph: { title: string | null; description: string | null };
};

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function asBool(value: unknown): boolean {
  return value === true;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function readSnapshot(snapshot: WebsiteSnapshot): SnapshotView {
  const contacts = asRecord(snapshot.contacts);
  const analytics = asRecord(contacts.analytics);
  const openGraph = asRecord(contacts.openGraph);
  const headings = asRecord(snapshot.headings);
  const reviews = asRecord(snapshot.reviews);
  const schema = asRecord(snapshot.schema);
  const images = asRecord(snapshot.images);

  const faqRaw = Array.isArray(snapshot.faq) ? snapshot.faq : [];
  const formsRaw = Array.isArray(snapshot.forms) ? snapshot.forms : [];

  return {
    url: snapshot.url,
    title: snapshot.title,
    description: snapshot.description,
    canonical: snapshot.canonical,
    language: snapshot.language,
    headings: {
      h1: asStringArray(headings.h1),
      h2: asStringArray(headings.h2),
      h3: asStringArray(headings.h3),
    },
    services: asStringArray(snapshot.services),
    phones: asStringArray(snapshot.phones),
    emails: asStringArray(snapshot.emails),
    addresses: asStringArray(snapshot.addresses),
    ctaButtons: asStringArray(snapshot.ctaButtons),
    faq: faqRaw
      .map((item) => asRecord(item))
      .filter((item) => typeof item.question === "string")
      .map((item) => ({
        question: String(item.question),
        answer: typeof item.answer === "string" ? item.answer : "",
      })),
    reviews: {
      hasReviewSchema: asBool(reviews.hasReviewSchema),
      hasAggregateRating: asBool(reviews.hasAggregateRating),
      ratingValue:
        typeof reviews.ratingValue === "number" ? reviews.ratingValue : null,
      reviewCount:
        typeof reviews.reviewCount === "number" ? reviews.reviewCount : null,
      hasReviewSection: asBool(reviews.hasReviewSection),
    },
    schemaTypes: asStringArray(schema.types),
    hasFaqSchema: asBool(schema.hasFaqPage),
    hasLocalBusinessSchema: asBool(schema.hasLocalBusiness),
    internalLinks: asStringArray(snapshot.internalLinks),
    externalLinks: asStringArray(snapshot.externalLinks),
    socialLinks: Object.fromEntries(
      Object.entries(asRecord(snapshot.socialLinks)).map(([key, value]) => [
        key,
        asStringArray(value),
      ])
    ),
    forms: formsRaw
      .map((item) => asRecord(item))
      .map((item) => ({
        action: typeof item.action === "string" ? item.action : "",
        method: typeof item.method === "string" ? item.method : "get",
        fields: asStringArray(item.fields),
      })),
    images: {
      total: typeof images.total === "number" ? images.total : 0,
      withAlt: typeof images.withAlt === "number" ? images.withAlt : 0,
      withoutAlt: typeof images.withoutAlt === "number" ? images.withoutAlt : 0,
    },
    ssl: asBool(contacts.ssl),
    robotsTxt: asBool(contacts.robotsTxt),
    sitemapXml: asBool(contacts.sitemapXml),
    hreflangs: asStringArray(contacts.hreflangs),
    hasGoogleMaps: asBool(contacts.hasGoogleMaps),
    hasOnlineBooking: asBool(contacts.hasOnlineBooking),
    hasPrices: asBool(contacts.hasPrices),
    hasBeforeAfter: asBool(contacts.hasBeforeAfter),
    analytics: {
      hasGa4: asBool(analytics.hasGa4),
      hasGtm: asBool(analytics.hasGtm),
      hasConsentMode: asBool(analytics.hasConsentMode),
    },
    openGraph: {
      title: typeof openGraph.title === "string" ? openGraph.title : null,
      description:
        typeof openGraph.description === "string" ? openGraph.description : null,
    },
  };
}
