import type { Competitor, Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { extractWebsite } from "@/lib/intelligence/website/extractor";
import type { WebsiteExtraction } from "@/lib/intelligence/website/types";
import { deriveCompetitorSummary } from "./analyzer";

/**
 * Scans one competitor website (reusing the website extractor) and
 * upserts its CompetitorSnapshot. Competitors without a website are skipped.
 */
export async function scanCompetitor(
  competitor: Competitor,
  project: Project
): Promise<{ ok: boolean; error?: string }> {
  if (!competitor.website) {
    return { ok: false, error: "no website" };
  }

  let extraction: WebsiteExtraction;
  try {
    extraction = await extractWebsite(competitor.website, project);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "scan failed",
    };
  }

  const summary = deriveCompetitorSummary(extraction);

  const data = {
    title: summary.title,
    description: summary.description,
    services: summary.services,
    cta: summary.cta,
    reviews: summary.reviews,
    rating: summary.rating,
    faq: summary.faq,
    schema: summary.schemaTypes,
    phones: summary.phones,
    emails: summary.emails,
    socialLinks: summary.socialLinks,
    advantages: summary.advantages,
    disadvantages: summary.disadvantages,
  };

  await prisma.competitorSnapshot.upsert({
    where: { competitorId: competitor.id },
    create: { competitorId: competitor.id, ...data },
    update: data,
  });

  return { ok: true };
}

/** Scans all competitors of a project sequentially. */
export async function scanAllCompetitors(project: Project) {
  const competitors = await prisma.competitor.findMany({
    where: { projectId: project.id },
  });

  const results: { competitorId: string; name: string; ok: boolean; error?: string }[] = [];

  for (const competitor of competitors) {
    const result = await scanCompetitor(competitor, project);
    results.push({ competitorId: competitor.id, name: competitor.name, ...result });
  }

  return results;
}
