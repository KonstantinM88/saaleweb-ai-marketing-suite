import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateAIText } from "@/lib/ai/provider";
import { googleAdsPrompt } from "@/lib/ai/prompts/google-ads-prompt";
import {
  adsCampaignSchema,
  type AdsCampaignInput,
  HEADLINE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  PATH_MAX_LENGTH,
} from "@/lib/validations/ads";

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
    project.website ? `Сайт: ${project.website}` : null,
    project.industry ? `Отрасль: ${project.industry}` : null,
    project.city ? `Город: ${project.city}` : null,
    project.country ? `Страна: ${project.country}` : null,
    project.phone ? `Телефон: ${project.phone}` : null,
    `Услуги: ${project.services}`,
    project.advantages ? `Преимущества: ${project.advantages}` : null,
    project.budget ? `Бюджет: ${project.budget}` : null,
    `Язык объявлений: ${project.language}`,
  ];

  return lines.filter(Boolean).join("\n");
}

/**
 * Deterministic placeholder used until the real AI provider is connected.
 * Builds a valid campaign structure from the project's own data so the
 * whole pipeline (DB → preview → CSV export) works end to end.
 */
function buildPlaceholderCampaign(project: Project): AdsCampaignInput {
  const city = project.city ?? "";
  const services = project.services
    .split(/[,;\n]/)
    .map((service) => service.trim())
    .filter(Boolean)
    .slice(0, 5);

  const serviceList = services.length > 0 ? services : [project.name];

  const ctas = ["Звоните сейчас!", "Запишитесь онлайн", "Получите расчёт"];
  const language = project.language as AdsCampaignInput["language"];

  return {
    name: truncate(`${project.name} — Search — ${city}`.trim(), 120),
    language,
    finalUrl: project.website ?? "",
    displayPath: project.website
      ? truncate(project.website.replace(/^https?:\/\//, ""), 35)
      : undefined,
    adGroups: serviceList.map((service) => {
      const base = service.toLowerCase();
      const geo = city ? ` ${city.toLowerCase()}` : "";

      return {
        name: truncate(service, 80),
        keywords: [
          { keyword: `${base}${geo}`, matchType: "phrase" as const },
          { keyword: `${base}${geo}`, matchType: "exact" as const },
          {
            keyword: `${base} цена${geo}`,
            matchType: "phrase" as const,
            negatives: "бесплатно, своими руками, вакансии, б/у",
          },
        ],
        ads: ctas.map((cta, index) => ({
          headline1: truncate(service, HEADLINE_MAX_LENGTH),
          headline2: truncate(
            index === 0 ? city || project.name : `${city} · ${project.name}`,
            HEADLINE_MAX_LENGTH
          ),
          headline3: truncate(cta, HEADLINE_MAX_LENGTH),
          description1: truncate(
            `${service} в городе ${city || "вашем"}. ${project.advantages ?? "Профессионально и в срок."}`,
            DESCRIPTION_MAX_LENGTH
          ),
          description2: truncate(
            index === 2
              ? `Оставьте заявку на сайте — ответим в течение часа.`
              : `${cta} Работаем для клиентов из ${city || "вашего города"}.`,
            DESCRIPTION_MAX_LENGTH
          ),
          path1: truncate(slugify(service), PATH_MAX_LENGTH) || undefined,
          path2: city ? truncate(slugify(city), PATH_MAX_LENGTH) || undefined : undefined,
          phone: project.phone ?? undefined,
        })),
      };
    }),
  };
}

function tryParseCampaign(raw: string): AdsCampaignInput | null {
  try {
    const json: unknown = JSON.parse(raw);
    const parsed = adsCampaignSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function generateGoogleAdsStructure(projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });

  if (!project) {
    return null;
  }

  const prompt = [
    googleAdsPrompt.trim(),
    "",
    "Данные проекта:",
    buildProjectContext(project),
  ].join("\n");

  const aiResponse = await generateAIText(prompt);

  // While the AI provider is a placeholder, fall back to a deterministic
  // structure so the campaign → CSV pipeline is fully functional.
  const campaign = tryParseCampaign(aiResponse) ?? buildPlaceholderCampaign(project);

  const created = await prisma.adsCampaign.create({
    data: {
      projectId: project.id,
      name: campaign.name,
      language: campaign.language,
      finalUrl: campaign.finalUrl || null,
      displayPath: campaign.displayPath ?? null,
      adGroups: {
        create: campaign.adGroups.map((group) => ({
          name: group.name,
          keywords: {
            create: group.keywords.map((keyword) => ({
              keyword: keyword.keyword,
              matchType: keyword.matchType,
              negatives: keyword.negatives ?? null,
            })),
          },
          ads: {
            create: group.ads.map((ad) => ({
              headline1: ad.headline1,
              headline2: ad.headline2,
              headline3: ad.headline3,
              description1: ad.description1,
              description2: ad.description2,
              path1: ad.path1 ?? null,
              path2: ad.path2 ?? null,
              phone: ad.phone ?? null,
            })),
          },
        })),
      },
    },
    include: {
      adGroups: {
        include: { keywords: true, ads: true },
      },
    },
  });

  return created;
}
