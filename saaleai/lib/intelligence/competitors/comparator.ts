import type { Competitor, CompetitorSnapshot } from "@prisma/client";
import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";
import type { ComparisonRow } from "./types";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export type CompetitorView = {
  name: string;
  website: string | null;
  title: string | null;
  services: string[];
  cta: string[];
  hasReviews: boolean;
  rating: number | null;
  faqCount: number;
  hasSchema: boolean;
  hasForms: boolean;
  hasOnlineBooking: boolean;
  hasBeforeAfter: boolean;
  hasGoogleMaps: boolean;
  hasPrices: boolean;
  ssl: boolean;
  advantages: string[];
  disadvantages: string[];
};

export function readCompetitorSnapshot(
  competitor: Competitor,
  snapshot: CompetitorSnapshot
): CompetitorView {
  const reviews = asRecord(snapshot.reviews);
  const advantages = asStringArray(snapshot.advantages);
  const disadvantages = asStringArray(snapshot.disadvantages);
  const faq = Array.isArray(snapshot.faq) ? snapshot.faq : [];

  const has = (needle: string) =>
    advantages.some((item) => item.toLowerCase().includes(needle));

  return {
    name: competitor.name,
    website: competitor.website,
    title: snapshot.title,
    services: asStringArray(snapshot.services),
    cta: asStringArray(snapshot.cta),
    hasReviews:
      reviews.hasReviewSection === true || reviews.hasAggregateRating === true,
    rating: snapshot.rating,
    faqCount: faq.length,
    hasSchema: asStringArray(snapshot.schema).length > 0,
    hasForms: has("форма"),
    hasOnlineBooking: has("онлайн-запись"),
    hasBeforeAfter: has("before/after"),
    hasGoogleMaps: has("google maps"),
    hasPrices: has("цены"),
    ssl: has("ssl"),
    advantages,
    disadvantages,
  };
}

const YES = "✓";
const NO = "—";

function row(
  criterion: string,
  ours: boolean,
  competitor: boolean
): ComparisonRow {
  return {
    criterion,
    ours: ours ? YES : NO,
    competitor: competitor ? YES : NO,
    winner: ours === competitor ? "tie" : ours ? "ours" : "competitor",
  };
}

/**
 * Builds the "our site vs competitor" comparison table used on the
 * Intelligence page and injected into the report context.
 */
export function compareWithCompetitor(
  ours: SnapshotView,
  competitor: CompetitorView
): ComparisonRow[] {
  const oursHasSeoBasics = Boolean(ours.title && ours.description);

  return [
    row("SEO (title + description)", oursHasSeoBasics, Boolean(competitor.title)),
    row("CTA", ours.ctaButtons.length > 0, competitor.cta.length > 0),
    row(
      "Отзывы",
      ours.reviews.hasReviewSection || ours.reviews.hasAggregateRating,
      competitor.hasReviews
    ),
    row("Google Maps", ours.hasGoogleMaps, competitor.hasGoogleMaps),
    row("Формы", ours.forms.length > 0, competitor.hasForms),
    row("Онлайн-запись", ours.hasOnlineBooking, competitor.hasOnlineBooking),
    row("Schema.org", ours.schemaTypes.length > 0, competitor.hasSchema),
    row("FAQ", ours.faq.length > 0 || ours.hasFaqSchema, competitor.faqCount > 0),
    row("Before/After", ours.hasBeforeAfter, competitor.hasBeforeAfter),
    row("Цены", ours.hasPrices, competitor.hasPrices),
    row("SSL", ours.ssl, competitor.ssl),
  ];
}
