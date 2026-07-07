import type { AuditFinding, Competitor, CompetitorSnapshot } from "@prisma/client";
import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";
import {
  readCompetitorSnapshot,
  compareWithCompetitor,
} from "@/lib/intelligence/competitors/comparator";
import type { BusinessIntelligence } from "@/lib/intelligence/business";
import type { SeoIntelligence } from "@/lib/intelligence/seo";
import type { CroIntelligence } from "@/lib/intelligence/cro";
import type { AnalyticsIntelligence } from "@/lib/intelligence/analytics";

const yn = (value: boolean) => (value ? "найден" : "ОТСУТСТВУЕТ");

export function buildWebsiteContext(site: SnapshotView | null): string {
  if (!site) {
    return "WEBSITE SNAPSHOT:\nСайт не просканирован или отсутствует. Не делай выводов о содержимом сайта.";
  }

  return [
    "WEBSITE SNAPSHOT (факты, установленные сканером — используй их как данность):",
    `URL: ${site.url}`,
    `SSL: ${yn(site.ssl)}`,
    `Title: ${site.title ?? "ОТСУТСТВУЕТ"}`,
    `Meta Description: ${site.description ?? "ОТСУТСТВУЕТ"}`,
    `Canonical: ${yn(Boolean(site.canonical))}`,
    `H1: ${site.headings.h1.length > 0 ? site.headings.h1.join(" | ") : "ОТСУТСТВУЕТ"}`,
    `H2 (${site.headings.h2.length}): ${site.headings.h2.slice(0, 10).join(" | ")}`,
    `Услуги на сайте: ${site.services.join(", ") || "не определены"}`,
    `Телефоны: ${site.phones.join(", ") || "ОТСУТСТВУЮТ"}`,
    `Email: ${site.emails.join(", ") || "ОТСУТСТВУЮТ"}`,
    `CTA-кнопки: ${site.ctaButtons.join(" · ") || "ОТСУТСТВУЮТ"}`,
    `FAQ: ${site.faq.length > 0 ? `найден (${site.faq.length} вопросов)` : "ОТСУТСТВУЕТ"}`,
    `Отзывы: ${yn(site.reviews.hasReviewSection || site.reviews.hasAggregateRating)}${site.reviews.ratingValue ? `, рейтинг ${site.reviews.ratingValue}` : ""}`,
    `Schema.org: ${site.schemaTypes.length > 0 ? site.schemaTypes.join(", ") : "ОТСУТСТВУЕТ"}`,
    `Google Maps: ${yn(site.hasGoogleMaps)}`,
    `Формы: ${site.forms.length}`,
    `Онлайн-запись: ${yn(site.hasOnlineBooking)}`,
    `Цены на сайте: ${yn(site.hasPrices)}`,
    `Before/After: ${yn(site.hasBeforeAfter)}`,
    `robots.txt: ${yn(site.robotsTxt)} | sitemap.xml: ${yn(site.sitemapXml)}`,
    `GA4: ${yn(site.analytics.hasGa4)} | GTM: ${yn(site.analytics.hasGtm)} | Consent Mode: ${yn(site.analytics.hasConsentMode)}`,
    `Изображения: ${site.images.total} (без ALT: ${site.images.withoutAlt})`,
  ].join("\n");
}

export function buildFindingsContext(findings: AuditFinding[]): string {
  if (findings.length === 0) {
    return "AUDIT FINDINGS:\nПроверка не выполнялась или проблем не найдено.";
  }

  const lines = findings.map(
    (finding) =>
      `- [${finding.severity}] [${finding.category}] ${finding.title}: ${finding.description} → ${finding.recommendation}`
  );

  return ["AUDIT FINDINGS (используй как список установленных фактов):", ...lines].join("\n");
}

export function buildCompetitorsContext(
  site: SnapshotView | null,
  competitors: (Competitor & { snapshot: CompetitorSnapshot | null })[]
): string {
  if (competitors.length === 0) {
    return "COMPETITORS:\nКонкуренты не добавлены. Отметь это в отчёте и рекомендуй добавить 2–3 конкурентов для сравнения.";
  }

  const blocks = competitors.map((competitor) => {
    if (!competitor.snapshot) {
      return `Конкурент «${competitor.name}» (${competitor.website ?? "без сайта"}): сайт не просканирован.`;
    }

    const view = readCompetitorSnapshot(competitor, competitor.snapshot);
    const lines = [
      `Конкурент «${competitor.name}» (${competitor.website ?? "-"}):`,
      `  Преимущества: ${view.advantages.join("; ") || "-"}`,
      `  Недостатки: ${view.disadvantages.join("; ") || "-"}`,
    ];

    if (site) {
      const rows = compareWithCompetitor(site, view);
      lines.push("  Сравнение (наш сайт vs конкурент):");
      for (const row of rows) {
        lines.push(`    ${row.criterion}: мы ${row.ours} / он ${row.competitor}`);
      }
    }

    return lines.join("\n");
  });

  return ["COMPETITOR INTELLIGENCE:", ...blocks].join("\n");
}

export function buildIntelligenceContext(intelligence: {
  business: BusinessIntelligence;
  seo: SeoIntelligence;
  cro: CroIntelligence;
  analytics: AnalyticsIntelligence;
}): string {
  const { business, seo, cro, analytics } = intelligence;

  return [
    "BUSINESS INTELLIGENCE:",
    `Главная услуга: ${business.mainService}`,
    `Второстепенные: ${business.secondaryServices.join(", ") || "-"}`,
    `Локомотив продаж: ${business.salesDriver}`,
    `Рентабельность: ${business.profitabilityNote}`,
    `Главный риск: ${business.mainRisk}`,
    `Главное преимущество: ${business.mainAdvantage}`,
    `Главное отличие: ${business.mainDifferentiator}`,
    "",
    "SEO INTELLIGENCE:",
    `Title: ${seo.title.status} | Description: ${seo.description.status} | H1: ${seo.h1.status}`,
    `FAQ: ${seo.faqStatus} | Schema: ${seo.schemaStatus} | Canonical: ${seo.canonicalStatus}`,
    `robots: ${seo.robotsStatus} | sitemap: ${seo.sitemapStatus} | OpenGraph: ${seo.openGraphStatus}`,
    `ALT-покрытие изображений: ${seo.imageAltCoverage === null ? "-" : `${seo.imageAltCoverage}%`}`,
    `Ключевые сигналы: ${seo.keywordSignals.join(", ") || "-"}`,
    `Рекомендации ядра: ${seo.coreRecommendations.join(" | ") || "-"}`,
    "",
    "CRO INTELLIGENCE:",
    ...cro.checks.map((check) => `${check.element}: ${check.status === "present" ? "есть" : "НЕТ"} (${check.note})`),
    "",
    "ANALYTICS INTELLIGENCE:",
    `GA4: ${analytics.ga4} | GTM: ${analytics.gtm} | Consent Mode: ${analytics.consentMode}`,
    ...analytics.trackableEvents.map(
      (event) => `${event.event}: ${event.possible ? "возможно" : "НЕВОЗМОЖНО"} (${event.note})`
    ),
  ].join("\n");
}
