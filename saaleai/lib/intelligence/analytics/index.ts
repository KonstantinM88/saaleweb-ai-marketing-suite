import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";

export type AnalyticsIntelligence = {
  ga4: "present" | "missing";
  gtm: "present" | "missing";
  consentMode: "present" | "missing";
  trackableEvents: {
    event: string;
    possible: boolean;
    note: string;
  }[];
  recommendations: string[];
};

export function buildAnalyticsIntelligence(
  site: SnapshotView | null
): AnalyticsIntelligence {
  if (!site) {
    return {
      ga4: "missing",
      gtm: "missing",
      consentMode: "missing",
      trackableEvents: [],
      recommendations: ["Сайт не просканирован — выполнить Scan Website."],
    };
  }

  const social = site.socialLinks;

  const trackableEvents = [
    {
      event: "phone_click",
      possible: site.phones.length > 0,
      note: site.phones.length > 0 ? "tel:-ссылки найдены" : "телефон на сайте не найден",
    },
    {
      event: "email_click",
      possible: site.emails.length > 0,
      note: site.emails.length > 0 ? "mailto:-ссылки найдены" : "email не найден",
    },
    {
      event: "whatsapp_click",
      possible: (social.whatsapp?.length ?? 0) > 0,
      note: (social.whatsapp?.length ?? 0) > 0 ? "ссылка найдена" : "WhatsApp не подключён",
    },
    {
      event: "telegram_click",
      possible: (social.telegram?.length ?? 0) > 0,
      note: (social.telegram?.length ?? 0) > 0 ? "ссылка найдена" : "Telegram не подключён",
    },
    {
      event: "form_submit",
      possible: site.forms.length > 0,
      note: site.forms.length > 0 ? `форм: ${site.forms.length}` : "форм нет",
    },
    {
      event: "booking_start / booking_complete",
      possible: site.hasOnlineBooking,
      note: site.hasOnlineBooking ? "онлайн-запись найдена" : "онлайн-записи нет",
    },
    {
      event: "cta_click",
      possible: site.ctaButtons.length > 0,
      note: site.ctaButtons.length > 0 ? `CTA: ${site.ctaButtons.length}` : "CTA нет",
    },
    {
      event: "map_click",
      possible: site.hasGoogleMaps,
      note: site.hasGoogleMaps ? "карта найдена" : "карты нет",
    },
    {
      event: "scroll_50 / scroll_90",
      possible: true,
      note: "настраивается в GTM для любой страницы",
    },
  ];

  const recommendations: string[] = [];
  if (!site.analytics.hasGa4) recommendations.push("Установить GA4 до запуска рекламы.");
  if (!site.analytics.hasGtm) recommendations.push("Установить GTM и вести все события через него.");
  if (!site.analytics.hasConsentMode)
    recommendations.push("Настроить Consent Mode v2 (обязательно для ЕС).");
  for (const event of trackableEvents) {
    if (!event.possible && !event.event.startsWith("scroll")) {
      recommendations.push(`Событие ${event.event} невозможно: ${event.note}.`);
    }
  }

  return {
    ga4: site.analytics.hasGa4 ? "present" : "missing",
    gtm: site.analytics.hasGtm ? "present" : "missing",
    consentMode: site.analytics.hasConsentMode ? "present" : "missing",
    trackableEvents,
    recommendations,
  };
}
