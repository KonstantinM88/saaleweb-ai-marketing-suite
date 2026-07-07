import * as cheerio from "cheerio";
import type {
  FaqItem,
  FormInfo,
  HeadingMap,
  ImageStats,
  OpenGraphInfo,
  ReviewSignals,
  SchemaInfo,
  SocialLinks,
} from "./types";

export type ParsedDocument = ReturnType<typeof cheerio.load>;

export function parseHtml(html: string): ParsedDocument {
  return cheerio.load(html);
}

/* ------------------------------ head / meta ------------------------------ */

export function parseTitle($: ParsedDocument): string | null {
  const title = $("head title").first().text().trim();
  return title || null;
}

export function parseMetaDescription($: ParsedDocument): string | null {
  const description = $('meta[name="description"]').attr("content")?.trim();
  return description || null;
}

export function parseCanonical($: ParsedDocument): string | null {
  const canonical = $('link[rel="canonical"]').attr("href")?.trim();
  return canonical || null;
}

export function parseFavicon($: ParsedDocument): string | null {
  const favicon = $('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
    .first()
    .attr("href")
    ?.trim();
  return favicon || null;
}

export function parseLanguage($: ParsedDocument): string | null {
  const lang = $("html").attr("lang")?.trim();
  return lang || null;
}

export function parseHreflangs($: ParsedDocument): string[] {
  const langs = new Set<string>();
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    const value = $(el).attr("hreflang")?.trim();
    if (value) langs.add(value);
  });
  return [...langs];
}

export function parseOpenGraph($: ParsedDocument): OpenGraphInfo {
  return {
    title: $('meta[property="og:title"]').attr("content")?.trim() || null,
    description:
      $('meta[property="og:description"]').attr("content")?.trim() || null,
    image: $('meta[property="og:image"]').attr("content")?.trim() || null,
    hasTwitterCard: $('meta[name^="twitter:"]').length > 0,
  };
}

/* -------------------------------- structure ------------------------------- */

export function parseHeadings($: ParsedDocument): HeadingMap {
  const collect = (selector: string): string[] =>
    $(selector)
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean)
      .slice(0, 30);

  return { h1: collect("h1"), h2: collect("h2"), h3: collect("h3") };
}

export function parseNavigationLinks($: ParsedDocument): string[] {
  const links = new Set<string>();
  $("nav a, header a").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text && text.length <= 60) links.add(text);
  });
  return [...links].slice(0, 40);
}

export function parseFooterPresent($: ParsedDocument): boolean {
  return $("footer").length > 0;
}

/* -------------------------------- contacts -------------------------------- */

const PHONE_PATTERN =
  /(?:\+?\d[\d\s()\-./]{7,}\d)/g;

export function parsePhones($: ParsedDocument, bodyText: string): string[] {
  const phones = new Set<string>();

  $('a[href^="tel:"]').each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const phone = decodeURIComponent(href.replace(/^tel:/i, "")).trim();
    if (phone) phones.add(phone);
  });

  const matches = bodyText.match(PHONE_PATTERN) ?? [];
  for (const raw of matches) {
    const digits = raw.replace(/\D/g, "");
    if (digits.length >= 9 && digits.length <= 15) {
      phones.add(raw.replace(/\s+/g, " ").trim());
    }
    if (phones.size >= 10) break;
  }

  return [...phones].slice(0, 10);
}

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function parseEmails($: ParsedDocument, bodyText: string): string[] {
  const emails = new Set<string>();

  $('a[href^="mailto:"]').each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const email = decodeURIComponent(href.replace(/^mailto:/i, "")).split("?")[0].trim();
    if (email) emails.add(email.toLowerCase());
  });

  for (const match of bodyText.match(EMAIL_PATTERN) ?? []) {
    emails.add(match.toLowerCase());
    if (emails.size >= 10) break;
  }

  return [...emails].slice(0, 10);
}

export function parseAddresses($: ParsedDocument): string[] {
  const addresses = new Set<string>();
  $("address").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text) addresses.add(text.slice(0, 200));
  });
  $('[itemprop="address"], [itemtype*="PostalAddress"]').each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text) addresses.add(text.slice(0, 200));
  });
  return [...addresses].slice(0, 5);
}

export function parseGoogleMaps($: ParsedDocument): boolean {
  if ($('iframe[src*="google.com/maps"], iframe[src*="maps.google"]').length > 0) {
    return true;
  }
  return (
    $('a[href*="google.com/maps"], a[href*="maps.google"], a[href*="goo.gl/maps"], a[href*="maps.app.goo.gl"]')
      .length > 0
  );
}

/* --------------------------------- content -------------------------------- */

export function parseFaq($: ParsedDocument, schema: SchemaInfo): FaqItem[] {
  const items: FaqItem[] = [];

  // 1. Schema.org FAQPage
  for (const entry of schema.raw) {
    const node = entry as { "@type"?: unknown; mainEntity?: unknown };
    const type = node?.["@type"];
    const isFaq =
      type === "FAQPage" || (Array.isArray(type) && type.includes("FAQPage"));
    if (isFaq && Array.isArray(node.mainEntity)) {
      for (const q of node.mainEntity) {
        const question = q as {
          name?: unknown;
          acceptedAnswer?: { text?: unknown };
        };
        if (typeof question.name === "string") {
          items.push({
            question: question.name,
            answer:
              typeof question.acceptedAnswer?.text === "string"
                ? question.acceptedAnswer.text
                : "",
          });
        }
      }
    }
  }

  // 2. <details><summary>
  $("details").each((_, el) => {
    const question = $(el).find("summary").first().text().replace(/\s+/g, " ").trim();
    if (question) {
      const answer = $(el)
        .clone()
        .children("summary")
        .remove()
        .end()
        .text()
        .replace(/\s+/g, " ")
        .trim();
      items.push({ question, answer: answer.slice(0, 300) });
    }
  });

  return items.slice(0, 30);
}

export function parseSchema($: ParsedDocument): SchemaInfo {
  const raw: unknown[] = [];
  const types = new Set<string>();

  $('script[type="application/ld+json"]').each((_, el) => {
    const text = $(el).contents().text();
    try {
      const json: unknown = JSON.parse(text);
      const nodes = Array.isArray(json) ? json : [json];
      for (const node of nodes) {
        raw.push(node);
        const graph = (node as { "@graph"?: unknown })["@graph"];
        const all = Array.isArray(graph) ? [node, ...graph] : [node];
        for (const item of all) {
          const type = (item as { "@type"?: unknown })["@type"];
          if (typeof type === "string") types.add(type);
          if (Array.isArray(type)) {
            for (const t of type) if (typeof t === "string") types.add(t);
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  });

  const typeList = [...types];
  return {
    types: typeList,
    hasFaqPage: typeList.includes("FAQPage"),
    hasLocalBusiness: typeList.some((t) =>
      /LocalBusiness|HairSalon|BeautySalon|AutoRepair|Dentist|Restaurant|Store/i.test(t)
    ),
    hasAggregateRating:
      typeList.includes("AggregateRating") ||
      raw.some((node) => {
        const value = node as { aggregateRating?: unknown };
        return value?.aggregateRating !== undefined;
      }),
    raw: raw.slice(0, 20),
  };
}

const CTA_PATTERN =
  /(звони|позвони|заказать|записаться|запишись|оставить заявку|получить|рассчитать|jetzt|anrufen|termin|buchen|anfragen|angebot|kontakt aufnehmen|call now|book|get a quote|contact us|order|request)/i;

export function parseCtaButtons($: ParsedDocument): string[] {
  const ctas = new Set<string>();
  $("a, button, input[type='submit']").each((_, el) => {
    const text = ($(el).text() || $(el).attr("value") || "")
      .replace(/\s+/g, " ")
      .trim();
    if (text && text.length <= 60 && CTA_PATTERN.test(text)) {
      ctas.add(text);
    }
  });
  return [...ctas].slice(0, 20);
}

export function parseButtons($: ParsedDocument): string[] {
  const buttons = new Set<string>();
  $("button, a[class*='btn'], a[class*='button'], input[type='submit']").each(
    (_, el) => {
      const text = ($(el).text() || $(el).attr("value") || "")
        .replace(/\s+/g, " ")
        .trim();
      if (text && text.length <= 60) buttons.add(text);
    }
  );
  return [...buttons].slice(0, 30);
}

export function parseForms($: ParsedDocument): FormInfo[] {
  return $("form")
    .map((_, el) => {
      const fields = $(el)
        .find("input[name], textarea[name], select[name]")
        .map((_, field) => $(field).attr("name") ?? "")
        .get()
        .filter(Boolean)
        .slice(0, 15);

      return {
        action: $(el).attr("action")?.trim() ?? "",
        method: ($(el).attr("method") ?? "get").toLowerCase(),
        fields,
      };
    })
    .get()
    .slice(0, 10);
}

const BEFORE_AFTER_PATTERN =
  /(до\s*(и|\/)\s*после|before\s*(&|\/|and)?\s*after|vorher\s*(\/|-)?\s*nachher)/i;

export function parseBeforeAfter($: ParsedDocument, bodyText: string): boolean {
  if (BEFORE_AFTER_PATTERN.test(bodyText)) return true;
  return $('[class*="before-after"], [class*="beforeafter"], [class*="vorher-nachher"]').length > 0;
}

const REVIEW_SECTION_PATTERN =
  /(отзыв|reviews?|bewertung|rezension|testimonial|kundenstimmen)/i;

export function parseReviews(
  $: ParsedDocument,
  schema: SchemaInfo
): ReviewSignals {
  let ratingValue: number | null = null;
  let reviewCount: number | null = null;

  for (const node of schema.raw) {
    const rating = (node as { aggregateRating?: { ratingValue?: unknown; reviewCount?: unknown; ratingCount?: unknown } })
      .aggregateRating;
    if (rating) {
      const value = Number(rating.ratingValue);
      const count = Number(rating.reviewCount ?? rating.ratingCount);
      if (Number.isFinite(value)) ratingValue = value;
      if (Number.isFinite(count)) reviewCount = count;
    }
  }

  const headings = $("h1, h2, h3, h4")
    .map((_, el) => $(el).text())
    .get()
    .join(" ");

  return {
    hasReviewSchema: schema.types.includes("Review"),
    hasAggregateRating: schema.hasAggregateRating,
    ratingValue,
    reviewCount,
    hasReviewSection:
      REVIEW_SECTION_PATTERN.test(headings) ||
      $('[class*="review"], [class*="testimonial"], [class*="bewertung"]').length > 0,
  };
}

/* ---------------------------------- links --------------------------------- */

const SOCIAL_HOSTS: [keyof SocialLinks, RegExp][] = [
  ["facebook", /facebook\.com/i],
  ["instagram", /instagram\.com/i],
  ["youtube", /youtube\.com|youtu\.be/i],
  ["tiktok", /tiktok\.com/i],
  ["linkedin", /linkedin\.com/i],
  ["whatsapp", /wa\.me|whatsapp\.com/i],
  ["telegram", /t\.me|telegram\.me/i],
];

export function parseLinks(
  $: ParsedDocument,
  pageUrl: string
): { internal: string[]; external: string[]; social: SocialLinks } {
  const internal = new Set<string>();
  const external = new Set<string>();
  const social: SocialLinks = {
    facebook: [],
    instagram: [],
    youtube: [],
    tiktok: [],
    linkedin: [],
    whatsapp: [],
    telegram: [],
  };

  let origin = "";
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    origin = "";
  }

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")?.trim();
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
    if (href.startsWith("mailto:") || href.startsWith("tel:")) return;

    let absolute: string;
    try {
      absolute = new URL(href, pageUrl).toString();
    } catch {
      return;
    }

    for (const [network, pattern] of SOCIAL_HOSTS) {
      if (pattern.test(absolute) && social[network].length < 3) {
        social[network].push(absolute);
        return;
      }
    }

    if (origin && absolute.startsWith(origin)) {
      if (internal.size < 100) internal.add(absolute);
    } else if (external.size < 50) {
      external.add(absolute);
    }
  });

  return { internal: [...internal], external: [...external], social };
}

export function parseImages($: ParsedDocument): ImageStats {
  let total = 0;
  let withAlt = 0;
  $("img").each((_, el) => {
    total += 1;
    const alt = $(el).attr("alt");
    if (alt !== undefined && alt.trim().length > 0) withAlt += 1;
  });
  return { total, withAlt, withoutAlt: total - withAlt };
}

/* --------------------------------- signals -------------------------------- */

const BOOKING_PATTERN =
  /(онлайн[\s-]*запис|записаться онлайн|book online|online booking|termin online|online[\s-]*termin|calendly|booksy|treatwell|planity)/i;

export function parseOnlineBooking($: ParsedDocument, bodyText: string): boolean {
  if (BOOKING_PATTERN.test(bodyText)) return true;
  return $('a[href*="calendly"], a[href*="booksy"], a[href*="treatwell"], a[href*="planity"], a[href*="termin"]').length > 0;
}

const PRICE_PATTERN =
  /(\d+[.,]?\d*\s*(€|eur|₽|руб|\$|usd))|((€|\$)\s*\d)|(preis|цена|стоимость|price\s*list|preisliste|прайс)/i;

export function parsePrices(bodyText: string): boolean {
  return PRICE_PATTERN.test(bodyText);
}

export function parseAnalytics(html: string): {
  hasGa4: boolean;
  hasGtm: boolean;
  hasConsentMode: boolean;
} {
  return {
    hasGa4: /gtag\(|googletagmanager\.com\/gtag\/js|G-[A-Z0-9]{6,}/.test(html),
    hasGtm: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]+/.test(html),
    hasConsentMode: /consent.*default|gtag\(\s*['"]consent['"]/i.test(html),
  };
}

export function parseBodyText($: ParsedDocument): string {
  const clone = $("body").clone();
  clone.find("script, style, noscript").remove();
  return clone.text().replace(/\s+/g, " ").trim();
}
