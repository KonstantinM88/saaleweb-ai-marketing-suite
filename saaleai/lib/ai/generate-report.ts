import type { Report } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { openai, generateAIText } from "@/lib/ai/provider";
import { marketingMasterPrompt } from "@/lib/ai/prompts/marketing-master-prompt";
import { buildProjectContext } from "@/lib/ai/context/project-context";
import { validateReportQuality } from "@/lib/ai/validators/report-quality";

const IMPROVEMENT_THRESHOLD = 85;

function buildImprovementPrompt(
  originalPrompt: string,
  report: string,
  problems: string[],
  warnings: string[]
): string {
  const issues = [...problems, ...warnings].join("\n- ");

  return [
    originalPrompt,
    "",
    "Ниже — сгенерированный отчёт, который не прошёл проверку качества.",
    "",
    "Улучши отчёт. Проблемы:",
    `- ${issues}`,
    "",
    "Сделай отчёт более конкретным, глубоким и практическим.",
    "Не сокращай. Сохрани и дополни все 15 разделов структуры.",
    "",
    "ТЕКУЩИЙ ОТЧЁТ:",
    report,
  ].join("\n");
}

/**
 * Generates a Markdown marketing report, validates its quality and,
 * if the quality score is below the threshold, asks the AI to improve
 * it once. The final version and its quality score are stored.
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
    buildProjectContext(project),
  ].join("\n");

  let content = await generateAIText(prompt);
  let quality = validateReportQuality(content);

  // One automatic improvement pass. Skipped in fallback mode (no API key),
  // where a second call would return the same placeholder text.
  if (quality.score < IMPROVEMENT_THRESHOLD && openai) {
    const improved = await generateAIText(
      buildImprovementPrompt(prompt, content, quality.problems, quality.warnings)
    );

    const improvedQuality = validateReportQuality(improved);

    // Keep the better version
    if (improvedQuality.score >= quality.score) {
      content = improved;
      quality = improvedQuality;
    }
  }

  const report = await prisma.report.create({
    data: {
      projectId: project.id,
      type: "marketing",
      title: "Marketing Strategy Report",
      content,
      qualityScore: quality.score,
    },
  });

  return report;
}
