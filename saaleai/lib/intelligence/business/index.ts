import type { Project } from "@prisma/client";
import type { SnapshotView } from "@/lib/intelligence/website/snapshot-view";

export type BusinessIntelligence = {
  mainService: string;
  secondaryServices: string[];
  salesDriver: string;
  profitabilityNote: string;
  mainRisk: string;
  mainAdvantage: string;
  mainDifferentiator: string;
};

const HOT_INTENT_PATTERN =
  /(ремонт|срочн|reparatur|notdienst|repair|emergency|24)/i;

/**
 * Rule-based business conclusions derived from project data and the
 * website snapshot. The AI report reasons on top of these facts.
 */
export function buildBusinessIntelligence(
  project: Project,
  site: SnapshotView | null
): BusinessIntelligence {
  const services = project.services
    .split(/[,;\n]/)
    .map((service) => service.trim())
    .filter(Boolean);

  const mainService = services[0] ?? project.name;
  const secondaryServices = services.slice(1);

  const salesDriver =
    services.find((service) => HOT_INTENT_PATTERN.test(service)) ?? mainService;

  const advantages = project.advantages?.trim();

  const risks: string[] = [];
  if (!project.website) risks.push("нет сайта — некуда вести рекламу");
  if (site && !site.analytics.hasGa4)
    risks.push("нет GA4 — эффективность рекламы нельзя измерить");
  if (site && site.ctaButtons.length === 0)
    risks.push("нет CTA на сайте — трафик будет конвертироваться слабо");
  if (!project.budget) risks.push("бюджет не определён");

  return {
    mainService,
    secondaryServices,
    salesDriver,
    profitabilityNote: project.budget
      ? `Заявленный бюджет: ${project.budget}. Приоритет — услуги с высоким средним чеком и горячим спросом (${salesDriver}).`
      : "Бюджет не указан — рентабельность по услугам оценивается после первых 2–4 недель открутки.",
    mainRisk: risks[0] ?? "Существенных блокирующих рисков по имеющимся данным не выявлено.",
    mainAdvantage:
      advantages && advantages.length > 0
        ? advantages.split(/[,;\n]/)[0].trim()
        : "Преимущества не заполнены — сформулировать до запуска рекламы.",
    mainDifferentiator:
      advantages && advantages.length > 0
        ? `Отстройка через: ${advantages}`
        : "Отличие от конкурентов не сформулировано — это первоочередная задача позиционирования.",
  };
}
