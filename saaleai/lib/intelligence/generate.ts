import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readSnapshot, type SnapshotView } from "@/lib/intelligence/website/snapshot-view";
import { buildBusinessIntelligence } from "@/lib/intelligence/business";
import { buildSeoIntelligence } from "@/lib/intelligence/seo";
import { buildCroIntelligence } from "@/lib/intelligence/cro";
import { buildAnalyticsIntelligence } from "@/lib/intelligence/analytics";

export const INTELLIGENCE_KINDS = [
  "business",
  "seo",
  "cro",
  "analytics",
] as const;

export type IntelligenceKind = (typeof INTELLIGENCE_KINDS)[number];

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue | undefined };

const SEVERITY_PENALTY: Record<string, number> = {
  CRITICAL: 15,
  HIGH: 10,
  MEDIUM: 5,
  LOW: 2,
  INFO: 0,
};

/** Project-level Strategy Score derived from audit findings. */
export function calculateStrategyScore(
  findings: { severity: string }[]
): number {
  const penalty = findings.reduce(
    (sum, finding) => sum + (SEVERITY_PENALTY[finding.severity] ?? 0),
    0
  );
  return Math.max(0, Math.min(100, 100 - penalty));
}

async function upsertResult(
  projectId: string,
  kind: IntelligenceKind,
  data: JsonObject
) {
  return prisma.intelligenceResult.upsert({
    where: { projectId_kind: { projectId, kind } },
    create: { projectId, kind, data },
    update: { data },
  });
}

/**
 * Builds and stores all intelligence kinds for a project.
 * Requires findings to exist (Analyze Website step) but tolerates
 * a missing website snapshot (projects without a website).
 */
export async function generateIntelligence(project: Project) {
  const snapshotRow = await prisma.websiteSnapshot.findUnique({
    where: { projectId: project.id },
  });

  const site: SnapshotView | null = snapshotRow
    ? readSnapshot(snapshotRow)
    : null;

  const business = buildBusinessIntelligence(project, site);
  const seo = buildSeoIntelligence(project, site);
  const cro = buildCroIntelligence(site);
  const analytics = buildAnalyticsIntelligence(site);

  await Promise.all([
    upsertResult(project.id, "business", business as unknown as JsonObject),
    upsertResult(project.id, "seo", seo as unknown as JsonObject),
    upsertResult(project.id, "cro", cro as unknown as JsonObject),
    upsertResult(project.id, "analytics", analytics as unknown as JsonObject),
  ]);

  return { business, seo, cro, analytics };
}

/** True when all intelligence kinds exist for the project. */
export async function isIntelligenceReady(projectId: string): Promise<boolean> {
  const count = await prisma.intelligenceResult.count({
    where: { projectId, kind: { in: [...INTELLIGENCE_KINDS] } },
  });
  return count >= INTELLIGENCE_KINDS.length;
}
