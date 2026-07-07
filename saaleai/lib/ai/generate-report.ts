import type { Report } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { openai, generateAIText } from "@/lib/ai/provider";
import { marketingMasterPrompt } from "@/lib/ai/prompts/marketing-master-prompt";
import { buildProjectContext } from "@/lib/ai/context/project-context";
import {
  buildWebsiteContext,
  buildFindingsContext,
  buildCompetitorsContext,
  buildIntelligenceContext,
} from "@/lib/ai/context/intelligence-context";
import { validateReportQuality } from "@/lib/ai/validators/report-quality";
import { readSnapshot, type SnapshotView } from "@/lib/intelligence/website/snapshot-view";
import { isIntelligenceReady } from "@/lib/intelligence/generate";
import { buildBusinessIntelligence } from "@/lib/intelligence/business";
import { buildSeoIntelligence } from "@/lib/intelligence/seo";
import { buildCroIntelligence } from "@/lib/intelligence/cro";
import { buildAnalyticsIntelligence } from "@/lib/intelligence/analytics";

const IMPROVEMENT_THRESHOLD = 85;

export class IntelligenceNotReadyError extends Error {
  constructor() {
    super(
      "Intelligence Layer is not ready. Run: Scan Website → Analyze Website → Generate Intelligence first."
    );
    this.name = "IntelligenceNotReadyError";
  }
}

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
    "Не сокращай. Сохрани и дополни все разделы структуры.",
    "",
    "ТЕКУЩИЙ ОТЧЁТ:",
    report,
  ].join("\n");
}

/**
 * The report generator does NOT analyze the website itself.
 * It combines the stored Intelligence Layer results:
 * WebsiteSnapshot + AuditFindings + Competitor snapshots +
 * Business/SEO/CRO/Analytics intelligence — and asks the AI
 * to synthesize the final report from them.
 */
export async function generateMarketingReport(
  projectId: string
): Promise<Report | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      websiteSnapshot: true,
      auditFindings: { orderBy: { createdAt: "asc" } },
      competitors: { include: { snapshot: true } },
    },
  });

  if (!project) {
    return null;
  }

  if (!(await isIntelligenceReady(project.id))) {
    throw new IntelligenceNotReadyError();
  }

  const site: SnapshotView | null = project.websiteSnapshot
    ? readSnapshot(project.websiteSnapshot)
    : null;

  // Deterministic re-read of the stored intelligence layer
  const intelligence = {
    business: buildBusinessIntelligence(project, site),
    seo: buildSeoIntelligence(project, site),
    cro: buildCroIntelligence(site),
    analytics: buildAnalyticsIntelligence(site),
  };

  const prompt = [
    marketingMasterPrompt.trim(),
    "",
    buildProjectContext(project),
    "",
    buildWebsiteContext(site),
    "",
    buildFindingsContext(project.auditFindings),
    "",
    buildCompetitorsContext(site, project.competitors),
    "",
    buildIntelligenceContext(intelligence),
  ].join("\n");

  let content = await generateAIText(prompt);
  let quality = validateReportQuality(content);

  // One automatic improvement pass. Skipped in fallback mode (no API key).
  if (quality.score < IMPROVEMENT_THRESHOLD && openai) {
    const improved = await generateAIText(
      buildImprovementPrompt(prompt, content, quality.problems, quality.warnings)
    );

    const improvedQuality = validateReportQuality(improved);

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
