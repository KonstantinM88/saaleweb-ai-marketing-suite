import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateAIText } from "@/lib/ai/provider";
import { marketingMasterPrompt } from "@/lib/ai/prompts/marketing-master-prompt";

function buildProjectContext(project: Project): string {
  const lines = [
    `Название компании: ${project.name}`,
    project.website ? `Сайт: ${project.website}` : null,
    project.industry ? `Отрасль: ${project.industry}` : null,
    project.city ? `Город: ${project.city}` : null,
    project.country ? `Страна: ${project.country}` : null,
    project.phone ? `Телефон: ${project.phone}` : null,
    project.email ? `Email: ${project.email}` : null,
    `Услуги: ${project.services}`,
    project.advantages ? `Преимущества: ${project.advantages}` : null,
    project.budget ? `Рекламный бюджет: ${project.budget}` : null,
    `Язык проекта: ${project.language}`,
  ];

  return lines.filter(Boolean).join("\n");
}

export async function generateMarketingReport(projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });

  if (!project) {
    return null;
  }

  const prompt = [
    marketingMasterPrompt.trim(),
    "",
    "Данные проекта:",
    buildProjectContext(project),
  ].join("\n");

  const content = await generateAIText(prompt);

  const report = await prisma.report.create({
    data: {
      projectId: project.id,
      type: "marketing",
      title: `Marketing report — ${project.name}`,
      content,
    },
  });

  return report;
}
