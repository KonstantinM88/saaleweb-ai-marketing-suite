import type { WebsiteExtraction } from "@/lib/intelligence/website/types";
import type { CompetitorExtractionSummary } from "./types";

/**
 * Turns a raw website extraction into a compact competitor summary with
 * rule-based advantages / disadvantages.
 */
export function deriveCompetitorSummary(
  site: WebsiteExtraction
): CompetitorExtractionSummary {
  const advantages: string[] = [];
  const disadvantages: string[] = [];

  const push = (condition: boolean, good: string, bad: string) => {
    if (condition) advantages.push(good);
    else disadvantages.push(bad);
  };

  push(site.ssl, "SSL подключён", "Нет SSL");
  push(site.ctaButtons.length > 0, "Есть CTA", "Нет CTA");
  push(
    site.reviews.hasReviewSection || site.reviews.hasAggregateRating,
    "Есть отзывы",
    "Нет отзывов"
  );
  push(site.hasGoogleMaps, "Есть Google Maps", "Нет Google Maps");
  push(site.faq.length > 0 || site.schema.hasFaqPage, "Есть FAQ", "Нет FAQ");
  push(site.schema.types.length > 0, "Есть Schema.org", "Нет Schema.org");
  push(site.forms.length > 0, "Есть форма заявки", "Нет формы заявки");
  push(site.hasOnlineBooking, "Есть онлайн-запись", "Нет онлайн-записи");
  push(site.hasBeforeAfter, "Есть Before/After", "Нет Before/After");
  push(site.hasPrices, "Указаны цены", "Нет цен");
  push(site.analytics.hasGa4, "Установлен GA4", "Нет GA4");

  return {
    title: site.title,
    description: site.description,
    services: site.services,
    cta: site.ctaButtons,
    reviews: {
      hasReviewSection: site.reviews.hasReviewSection,
      hasAggregateRating: site.reviews.hasAggregateRating,
      ratingValue: site.reviews.ratingValue,
      reviewCount: site.reviews.reviewCount,
    },
    rating: site.reviews.ratingValue,
    faq: site.faq,
    schemaTypes: site.schema.types,
    phones: site.phones,
    emails: site.emails,
    socialLinks: site.socialLinks as unknown as Record<string, string[]>,
    hasGoogleMaps: site.hasGoogleMaps,
    hasForms: site.forms.length > 0,
    hasOnlineBooking: site.hasOnlineBooking,
    hasBeforeAfter: site.hasBeforeAfter,
    hasPrices: site.hasPrices,
    ssl: site.ssl,
    advantages,
    disadvantages,
  };
}
