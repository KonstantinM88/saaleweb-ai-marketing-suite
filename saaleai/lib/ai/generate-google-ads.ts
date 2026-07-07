import type { Project } from "@prisma/client";
import { generateAIJson } from "@/lib/ai/provider";
import { googleAdsPrompt } from "@/lib/ai/prompts/google-ads-prompt";
import {
  aiGoogleAdsCampaignSchema,
  type AiGoogleAdsCampaign,
  type AiAd,
  AI_HEADLINE_MAX,
  AI_DESCRIPTION_MAX,
} from "@/lib/validations/ai-google-ads";

/* ---------------------------------- utils --------------------------------- */

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max).trimEnd();
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function buildProjectContext(project: Project): string {
  const lines = [
    `Компания: ${project.name}`,
    project.website ? `Сайт: ${project.website}` : "Сайт: отсутствует",
    project.industry ? `Отрасль: ${project.industry}` : null,
    project.city ? `Город: ${project.city}` : null,
    project.country ? `Страна: ${project.country}` : null,
    project.phone ? `Телефон: ${project.phone}` : "Телефон: отсутствует",
    `Услуги: ${project.services}`,
    project.advantages ? `Преимущества: ${project.advantages}` : null,
    project.budget ? `Бюджет: ${project.budget}` : null,
    `Язык объявлений: ${project.language}`,
  ];

  return lines.filter(Boolean).join("\n");
}

/* ------------------------- deterministic fallback ------------------------- */

type FallbackTexts = {
  keywordModifiers: string[];
  genericServices: string[];
  ctas: [string, string, string];
  descriptionAngles: (service: string, city: string, project: Project) => [string, string, string];
  negatives: string[];
};

const fallbackTexts: Record<string, FallbackTexts> = {
  ru: {
    keywordModifiers: ["цена", "заказать", "недорого", "срочно", "рядом", "отзывы", "мастер", "стоимость"],
    genericServices: ["консультация", "диагностика", "обслуживание", "ремонт"],
    ctas: ["Звоните сейчас!", "Запишитесь онлайн", "Получите расчёт"],
    descriptionAngles: (service, city, project) => [
      `${service} в ${city || "вашем городе"} — сегодня. ${truncate(project.advantages ?? "Быстро и профессионально.", 40)}`,
      `Гарантия на все работы. ${service} от опытных мастеров в ${city || "вашем городе"}.`,
      `Честные цены на ${service.toLowerCase()}. Оставьте заявку — ответим в течение часа.`,
    ],
    negatives: ["бесплатно", "своими руками", "вакансии", "б/у"],
  },
  de: {
    keywordModifiers: ["preis", "kosten", "günstig", "in der nähe", "termin", "bewertung", "notdienst", "angebot"],
    genericServices: ["Beratung", "Diagnose", "Wartung", "Service"],
    ctas: ["Jetzt anrufen!", "Termin online buchen", "Angebot anfordern"],
    descriptionAngles: (service, city, project) => [
      `${service} in ${city || "Ihrer Stadt"} — noch heute. ${truncate(project.advantages ?? "Schnell und professionell.", 35)}`,
      `Garantie auf alle Arbeiten. ${service} vom Meisterbetrieb in ${city || "Ihrer Stadt"}.`,
      `Faire Preise für ${service}. Jetzt anfragen — Antwort innerhalb einer Stunde.`,
    ],
    negatives: ["kostenlos", "selber machen", "jobs", "gebraucht"],
  },
  en: {
    keywordModifiers: ["price", "cost", "affordable", "near me", "book", "reviews", "same day", "quote"],
    genericServices: ["consultation", "diagnostics", "maintenance", "service"],
    ctas: ["Call now!", "Book online", "Get a quote"],
    descriptionAngles: (service, city, project) => [
      `${service} in ${city || "your city"} — same day. ${truncate(project.advantages ?? "Fast and professional.", 40)}`,
      `Warranty on all work. ${service} by experienced specialists in ${city || "your city"}.`,
      `Fair prices for ${service.toLowerCase()}. Request a quote — we reply within an hour.`,
    ],
    negatives: ["free", "diy", "jobs", "used"],
  },
};

function buildFallbackCampaign(project: Project): AiGoogleAdsCampaign {
  const language = project.language in fallbackTexts ? project.language : "ru";
  const texts = fallbackTexts[language];
  const city = project.city ?? "";
  const cityLower = city.toLowerCase();

  const services = project.services
    .split(/[,;\n]/)
    .map((service) => service.trim())
    .filter(Boolean);

  // Guarantee at least 4 ad groups
  const groupNames = [...services];
  for (const generic of texts.genericServices) {
    if (groupNames.length >= 4) break;
    const candidate = services.length > 0 ? `${services[0]} — ${generic}` : generic;
    if (!groupNames.includes(candidate)) groupNames.push(candidate);
  }
  if (groupNames.length === 0) groupNames.push(project.name);

  return {
    campaignName: truncate(`${project.name} — Search — ${city}`.trim(), 120),
    finalUrl: project.website ?? "https://example.com",
    displayPath: language === "ru" ? "remont" : "service",
    adGroups: groupNames.map((groupName) => {
      const base = groupName.toLowerCase();
      const geo = cityLower ? ` ${cityLower}` : "";

      // Guarantee at least 10 keywords per group
      const keywords: AiGoogleAdsCampaign["adGroups"][number]["keywords"] = [
        { keyword: base, matchType: "Broad", negatives: texts.negatives },
        { keyword: `${base}${geo}`, matchType: "Phrase", negatives: [] },
        { keyword: `${base}${geo}`, matchType: "Exact", negatives: [] },
      ];
      for (const modifier of texts.keywordModifiers) {
        keywords.push({
          keyword: `${base} ${modifier}${geo}`.trim(),
          matchType: "Phrase",
          negatives: [],
        });
        if (keywords.length >= 11) break;
      }

      const angles = texts.descriptionAngles(groupName, city, project);

      const ads: AiAd[] = texts.ctas.map((cta, index) => ({
        headline1: truncate(groupName, AI_HEADLINE_MAX),
        headline2: truncate(
          index === 0 ? city || project.name : `${city} · ${project.name}`,
          AI_HEADLINE_MAX
        ),
        headline3: truncate(cta, AI_HEADLINE_MAX),
        description1: truncate(angles[index], AI_DESCRIPTION_MAX),
        description2: truncate(
          `${cta} ${project.phone ?? ""}`.trim(),
          AI_DESCRIPTION_MAX
        ),
        path1: truncate(slugify(groupName), 15),
        path2: city ? truncate(slugify(city), 15) : "",
        phone: project.phone ?? "",
      }));

      return { name: truncate(groupName, 80), keywords, ads };
    }),
  };
}

/* --------------------------------- public --------------------------------- */

/**
 * Generates a Google Ads campaign structure for a project via the AI provider,
 * validates it with Zod and returns a typed object.
 *
 * Pure generation: this function does NOT touch the database.
 * Persisting is the responsibility of the API route.
 */
export async function generateGoogleAds(
  project: Project
): Promise<AiGoogleAdsCampaign> {
  const prompt = [
    googleAdsPrompt.trim(),
    "",
    "Данные проекта:",
    buildProjectContext(project),
  ].join("\n");

  const raw = await generateAIJson<unknown>(prompt, () =>
    buildFallbackCampaign(project)
  );

  const parsed = aiGoogleAdsCampaignSchema.safeParse(raw);

  if (!parsed.success) {
    throw new Error(
      `AI response failed validation: ${parsed.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`
    );
  }

  return parsed.data;
}
