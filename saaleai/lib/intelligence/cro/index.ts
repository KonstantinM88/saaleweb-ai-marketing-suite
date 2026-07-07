import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";

export type CroCheck = {
  element: string;
  status: "present" | "missing";
  note: string;
};

export type CroIntelligence = {
  checks: CroCheck[];
  presentCount: number;
  missingCount: number;
};

export function buildCroIntelligence(site: SnapshotView | null): CroIntelligence {
  if (!site) {
    return { checks: [], presentCount: 0, missingCount: 0 };
  }

  const heroPresent = site.headings.h1.length > 0;
  const social = site.socialLinks;

  const checks: CroCheck[] = [
    {
      element: "Hero (H1)",
      status: heroPresent ? "present" : "missing",
      note: heroPresent
        ? `H1: «${site.headings.h1[0]}»`
        : "Первый экран без H1 — добавить оффер с услугой и городом.",
    },
    {
      element: "CTA",
      status: site.ctaButtons.length > 0 ? "present" : "missing",
      note:
        site.ctaButtons.length > 0
          ? `Найдено CTA: ${site.ctaButtons.slice(0, 3).join(" · ")}`
          : "Призыв к действию не найден.",
    },
    {
      element: "Отзывы",
      status:
        site.reviews.hasReviewSection || site.reviews.hasAggregateRating
          ? "present"
          : "missing",
      note: site.reviews.ratingValue
        ? `Рейтинг ${site.reviews.ratingValue}${site.reviews.reviewCount ? ` (${site.reviews.reviewCount} отзывов)` : ""}`
        : "Блок отзывов не найден.",
    },
    {
      element: "Доверие (Schema/рейтинг)",
      status: site.reviews.hasAggregateRating ? "present" : "missing",
      note: site.reviews.hasAggregateRating
        ? "AggregateRating найден."
        : "Разметка рейтинга отсутствует.",
    },
    {
      element: "До/После",
      status: site.hasBeforeAfter ? "present" : "missing",
      note: site.hasBeforeAfter ? "Блок найден." : "Блок «до/после» не найден.",
    },
    {
      element: "Онлайн-запись",
      status: site.hasOnlineBooking ? "present" : "missing",
      note: site.hasOnlineBooking
        ? "Онлайн-запись найдена."
        : "Онлайн-запись не найдена.",
    },
    {
      element: "WhatsApp",
      status: (social.whatsapp?.length ?? 0) > 0 ? "present" : "missing",
      note:
        (social.whatsapp?.length ?? 0) > 0
          ? "Ссылка на WhatsApp найдена."
          : "WhatsApp не подключён.",
    },
    {
      element: "Telegram",
      status: (social.telegram?.length ?? 0) > 0 ? "present" : "missing",
      note:
        (social.telegram?.length ?? 0) > 0
          ? "Ссылка на Telegram найдена."
          : "Telegram не подключён.",
    },
    {
      element: "Google Maps",
      status: site.hasGoogleMaps ? "present" : "missing",
      note: site.hasGoogleMaps ? "Карта найдена." : "Карта не найдена.",
    },
    {
      element: "Форма",
      status: site.forms.length > 0 ? "present" : "missing",
      note:
        site.forms.length > 0
          ? `Форм на странице: ${site.forms.length}`
          : "Форма заявки не найдена.",
    },
    {
      element: "Контакты (телефон)",
      status: site.phones.length > 0 ? "present" : "missing",
      note:
        site.phones.length > 0
          ? `Телефон: ${site.phones[0]}`
          : "Телефон на сайте не найден.",
    },
  ];

  const presentCount = checks.filter((check) => check.status === "present").length;

  return {
    checks,
    presentCount,
    missingCount: checks.length - presentCount,
  };
}
