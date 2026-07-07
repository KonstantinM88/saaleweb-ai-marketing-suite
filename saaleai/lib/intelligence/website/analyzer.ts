import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { FindingInput, WebsiteExtraction } from "./types";

type Check = {
  failed: (site: WebsiteExtraction) => boolean;
  finding: FindingInput;
};

const CHECKS: Check[] = [
  {
    failed: (site) => !site.ssl,
    finding: {
      category: "WEBSITE",
      severity: "CRITICAL",
      title: "SSL отсутствует",
      description: "Сайт открывается по HTTP без SSL-сертификата.",
      recommendation:
        "Подключить SSL-сертификат и настроить редирект с http:// на https:// — без этого Google Ads и Chrome помечают сайт как небезопасный.",
    },
  },
  {
    failed: (site) => !site.title,
    finding: {
      category: "SEO",
      severity: "HIGH",
      title: "Title отсутствует",
      description: "На главной странице не найден тег <title>.",
      recommendation:
        "Добавить title вида «Услуга в Городе — Название компании» длиной до 60 символов.",
    },
  },
  {
    failed: (site) => !site.description,
    finding: {
      category: "SEO",
      severity: "HIGH",
      title: "Meta Description отсутствует",
      description: "Meta description на главной странице не найден.",
      recommendation:
        "Добавить description 140–160 символов с услугой, городом и CTA.",
    },
  },
  {
    failed: (site) => site.headings.h1.length === 0,
    finding: {
      category: "SEO",
      severity: "HIGH",
      title: "H1 отсутствует",
      description: "На странице не найден заголовок H1.",
      recommendation: "Добавить один H1 с главной услугой и городом.",
    },
  },
  {
    failed: (site) => site.headings.h1.length > 1,
    finding: {
      category: "SEO",
      severity: "LOW",
      title: "Несколько H1",
      description: "На странице найдено больше одного H1.",
      recommendation: "Оставить один H1, остальные заголовки перевести в H2/H3.",
    },
  },
  {
    failed: (site) => !site.canonical,
    finding: {
      category: "SEO",
      severity: "LOW",
      title: "Canonical отсутствует",
      description: "Тег rel=canonical не найден.",
      recommendation: "Добавить canonical, чтобы избежать дублей страниц в индексе.",
    },
  },
  {
    failed: (site) => !site.robotsTxt,
    finding: {
      category: "SEO",
      severity: "MEDIUM",
      title: "robots.txt отсутствует",
      description: "Файл robots.txt не найден или пуст.",
      recommendation: "Создать robots.txt с указанием sitemap и правил обхода.",
    },
  },
  {
    failed: (site) => !site.sitemapXml,
    finding: {
      category: "SEO",
      severity: "MEDIUM",
      title: "sitemap.xml отсутствует",
      description: "Файл sitemap.xml не найден.",
      recommendation: "Сгенерировать sitemap.xml и указать его в robots.txt и Search Console.",
    },
  },
  {
    failed: (site) => site.hreflangs.length === 0,
    finding: {
      category: "SEO",
      severity: "INFO",
      title: "hreflang отсутствует",
      description: "Теги hreflang не найдены.",
      recommendation:
        "Если сайт мультиязычный — добавить hreflang для каждой языковой версии; для одноязычного сайта это не требуется.",
    },
  },
  {
    failed: (site) => site.schema.types.length === 0,
    finding: {
      category: "SEO",
      severity: "MEDIUM",
      title: "Schema.org отсутствует",
      description: "Разметка Schema.org (JSON-LD) не найдена.",
      recommendation:
        "Добавить JSON-LD LocalBusiness с адресом, телефоном, графиком и ссылками на профили.",
    },
  },
  {
    failed: (site) => !site.schema.hasLocalBusiness,
    finding: {
      category: "LOCAL_SEO",
      severity: "MEDIUM",
      title: "LocalBusiness schema отсутствует",
      description: "Разметка LocalBusiness (или отраслевого подтипа) не найдена.",
      recommendation:
        "Добавить LocalBusiness JSON-LD — это усиливает локальную выдачу и карточку в Google.",
    },
  },
  {
    failed: (site) => site.faq.length === 0 && !site.schema.hasFaqPage,
    finding: {
      category: "CONTENT",
      severity: "MEDIUM",
      title: "FAQ отсутствует",
      description: "Блок FAQ и разметка FAQPage не найдены.",
      recommendation:
        "Добавить FAQ из 5–8 реальных вопросов клиентов + разметку FAQPage.",
    },
  },
  {
    failed: (site) => site.ctaButtons.length === 0,
    finding: {
      category: "CRO",
      severity: "HIGH",
      title: "CTA отсутствует",
      description: "Кнопки с призывом к действию не найдены.",
      recommendation:
        "Добавить заметный CTA в первый экран: «Записаться», «Позвонить», «Получить расчёт».",
    },
  },
  {
    failed: (site) =>
      !site.reviews.hasReviewSection && !site.reviews.hasAggregateRating,
    finding: {
      category: "CRO",
      severity: "MEDIUM",
      title: "Отзывы отсутствуют",
      description: "Блок отзывов и разметка рейтинга не найдены.",
      recommendation:
        "Добавить блок с реальными отзывами и разметку AggregateRating.",
    },
  },
  {
    failed: (site) => !site.hasGoogleMaps,
    finding: {
      category: "LOCAL_SEO",
      severity: "MEDIUM",
      title: "Google Maps отсутствует",
      description: "Карта или ссылка на Google Maps не найдены.",
      recommendation:
        "Встроить карту Google Maps в блок контактов и связать с Google Business Profile.",
    },
  },
  {
    failed: (site) => !site.hasBeforeAfter,
    finding: {
      category: "CONTENT",
      severity: "LOW",
      title: "Before/After отсутствует",
      description: "Блок «до/после» не найден.",
      recommendation:
        "Для визуальных услуг добавить галерею «до/после» — это один из сильнейших факторов доверия.",
    },
  },
  {
    failed: (site) => !site.hasOnlineBooking,
    finding: {
      category: "CRO",
      severity: "MEDIUM",
      title: "Онлайн-запись отсутствует",
      description: "Механизм онлайн-записи не найден.",
      recommendation:
        "Подключить онлайн-запись (виджет или форму с выбором времени) — снижает потерю заявок вне рабочих часов.",
    },
  },
  {
    failed: (site) => !site.hasPrices,
    finding: {
      category: "CONTENT",
      severity: "LOW",
      title: "Цены отсутствуют",
      description: "Цены или прайс-лист на странице не найдены.",
      recommendation:
        "Указать цены «от …» для основных услуг — отсутствие цен повышает долю нецелевых обращений.",
    },
  },
  {
    failed: (site) => site.forms.length === 0,
    finding: {
      category: "CRO",
      severity: "MEDIUM",
      title: "Форма заявки отсутствует",
      description: "На странице не найдено ни одной формы.",
      recommendation:
        "Добавить короткую форму (имя + телефон) рядом с CTA.",
    },
  },
  {
    failed: (site) => site.phones.length === 0,
    finding: {
      category: "CRO",
      severity: "HIGH",
      title: "Телефон не найден на сайте",
      description: "Кликабельный телефон (tel:) или номер в тексте не найдены.",
      recommendation:
        "Добавить телефон в шапку сайта как ссылку tel: — обязательное условие для локального бизнеса.",
    },
  },
  {
    failed: (site) => !site.analytics.hasGa4,
    finding: {
      category: "ANALYTICS",
      severity: "HIGH",
      title: "GA4 не найден",
      description: "Код Google Analytics 4 на странице не обнаружен.",
      recommendation:
        "Установить GA4 (лучше через GTM) до запуска рекламы — без него нельзя оценивать эффективность.",
    },
  },
  {
    failed: (site) => !site.analytics.hasGtm,
    finding: {
      category: "ANALYTICS",
      severity: "MEDIUM",
      title: "GTM не найден",
      description: "Google Tag Manager на странице не обнаружен.",
      recommendation:
        "Установить GTM — события (phone_click, form_submit) настраиваются без программиста.",
    },
  },
  {
    failed: (site) => !site.analytics.hasConsentMode,
    finding: {
      category: "ANALYTICS",
      severity: "MEDIUM",
      title: "Consent Mode не найден",
      description: "Google Consent Mode не обнаружен.",
      recommendation:
        "Для ЕС/Германии настроить Consent Mode v2 и баннер согласия — требование Google для рекламы.",
    },
  },
  {
    failed: (site) => site.images.total > 0 && site.images.withoutAlt > site.images.withAlt,
    finding: {
      category: "SEO",
      severity: "LOW",
      title: "ALT-атрибуты изображений заполнены слабо",
      description: "Больше половины изображений не имеют ALT-текста.",
      recommendation: "Заполнить ALT с услугой и городом для ключевых изображений.",
    },
  },
  {
    failed: (site) => !site.openGraph.title && !site.openGraph.description,
    finding: {
      category: "SEO",
      severity: "LOW",
      title: "OpenGraph отсутствует",
      description: "OG-теги (og:title, og:description) не найдены.",
      recommendation:
        "Добавить OpenGraph и Twitter Cards, чтобы ссылки на сайт красиво выглядели в мессенджерах и соцсетях.",
    },
  },
];

/** Runs all checks against the extraction and returns findings. */
export function analyzeWebsite(site: WebsiteExtraction): FindingInput[] {
  return CHECKS.filter((check) => check.failed(site)).map(
    (check) => check.finding
  );
}

const WEBSITE_CATEGORIES = [
  "SEO",
  "LOCAL_SEO",
  "CRO",
  "ANALYTICS",
  "WEBSITE",
  "CONTENT",
];

/**
 * Regenerates website-derived findings for a project (idempotent):
 * old findings in website categories are replaced with fresh ones.
 */
export async function analyzeAndStoreFindings(
  project: Project,
  site: WebsiteExtraction
) {
  const findings = analyzeWebsite(site);

  await prisma.$transaction([
    prisma.auditFinding.deleteMany({
      where: { projectId: project.id, category: { in: WEBSITE_CATEGORIES } },
    }),
    prisma.auditFinding.createMany({
      data: findings.map((finding) => ({ projectId: project.id, ...finding })),
    }),
  ]);

  return findings;
}
