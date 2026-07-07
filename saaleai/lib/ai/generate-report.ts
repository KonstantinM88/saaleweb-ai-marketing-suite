import type { Project, Report } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateAIText } from "@/lib/ai/provider";
import { marketingMasterPrompt } from "@/lib/ai/prompts/marketing-master-prompt";

function buildProjectContext(project: Project): string {
  const lines = [
    `Название компании: ${project.name}`,
    `Сайт: ${project.website ?? "не указан"}`,
    `Отрасль: ${project.industry ?? "не указана"}`,
    `Город: ${project.city ?? "не указан"}`,
    `Страна: ${project.country ?? "не указана"}`,
    `Телефон: ${project.phone ?? "не указан"}`,
    `Email: ${project.email ?? "не указан"}`,
    `Услуги: ${project.services}`,
    `Преимущества: ${project.advantages ?? "не указаны"}`,
    `Рекламный бюджет: ${project.budget ?? "не указан"}`,
    `Язык проекта: ${project.language}`,
  ];

  return lines.join("\n");
}

/**
 * Generates a Markdown marketing report via the AI provider
 * and stores it as a Report row.
 */
export async function generateMarketingReport(
  projectId: string
): Promise<Report | null> {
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
      title: "Marketing Strategy Report",
      content,
    },
  });

  return report;
}
