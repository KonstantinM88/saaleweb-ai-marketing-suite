import type { Project } from "@prisma/client";
import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";

export type SeoIntelligence = {
  title: { value: string | null; status: "ok" | "missing" | "weak" };
  description: { value: string | null; status: "ok" | "missing" | "weak" };
  h1: { values: string[]; status: "ok" | "missing" | "multiple" };
  h2Count: number;
  keywordSignals: string[];
  faqStatus: "present" | "missing";
  schemaStatus: "present" | "missing";
  internalLinkCount: number;
  imageAltCoverage: number | null;
  openGraphStatus: "present" | "missing";
  canonicalStatus: "present" | "missing";
  robotsStatus: "present" | "missing";
  sitemapStatus: "present" | "missing";
  coreRecommendations: string[];
};

export function buildSeoIntelligence(
  project: Project,
  site: SnapshotView | null
): SeoIntelligence {
  if (!site) {
    return {
      title: { value: null, status: "missing" },
      description: { value: null, status: "missing" },
      h1: { values: [], status: "missing" },
      h2Count: 0,
      keywordSignals: [],
      faqStatus: "missing",
      schemaStatus: "missing",
      internalLinkCount: 0,
      imageAltCoverage: null,
      openGraphStatus: "missing",
      canonicalStatus: "missing",
      robotsStatus: "missing",
      sitemapStatus: "missing",
      coreRecommendations: [
        "Сайт не просканирован — выполнить Scan Website перед SEO-анализом.",
      ],
    };
  }

  const city = project.city ?? "";
  const keywordSignals = site.services
    .slice(0, 8)
    .map((service) => `${service.toLowerCase()}${city ? ` ${city.toLowerCase()}` : ""}`);

  const recommendations: string[] = [];
  if (!site.title) recommendations.push("Добавить title с услугой и городом (до 60 символов).");
  if (site.title && city && !site.title.toLowerCase().includes(city.toLowerCase()))
    recommendations.push(`Добавить город «${city}» в title.`);
  if (!site.description) recommendations.push("Добавить meta description 140–160 символов с CTA.");
  if (site.headings.h1.length === 0) recommendations.push("Добавить H1 с главной услугой.");
  if (site.faq.length === 0 && !site.hasFaqSchema)
    recommendations.push("Создать FAQ-блок + разметку FAQPage.");
  if (site.schemaTypes.length === 0)
    recommendations.push("Добавить JSON-LD LocalBusiness.");
  if (!site.sitemapXml) recommendations.push("Сгенерировать sitemap.xml.");
  if (!site.robotsTxt) recommendations.push("Создать robots.txt.");
  if (site.images.total > 0 && site.images.withAlt / site.images.total < 0.5)
    recommendations.push("Заполнить ALT ключевых изображений.");

  return {
    title: {
      value: site.title,
      status: !site.title ? "missing" : site.title.length < 20 ? "weak" : "ok",
    },
    description: {
      value: site.description,
      status: !site.description
        ? "missing"
        : site.description.length < 70
          ? "weak"
          : "ok",
    },
    h1: {
      values: site.headings.h1,
      status:
        site.headings.h1.length === 0
          ? "missing"
          : site.headings.h1.length > 1
            ? "multiple"
            : "ok",
    },
    h2Count: site.headings.h2.length,
    keywordSignals,
    faqStatus: site.faq.length > 0 || site.hasFaqSchema ? "present" : "missing",
    schemaStatus: site.schemaTypes.length > 0 ? "present" : "missing",
    internalLinkCount: site.internalLinks.length,
    imageAltCoverage:
      site.images.total > 0
        ? Math.round((site.images.withAlt / site.images.total) * 100)
        : null,
    openGraphStatus:
      site.openGraph.title || site.openGraph.description ? "present" : "missing",
    canonicalStatus: site.canonical ? "present" : "missing",
    robotsStatus: site.robotsTxt ? "present" : "missing",
    sitemapStatus: site.sitemapXml ? "present" : "missing",
    coreRecommendations: recommendations,
  };
}
