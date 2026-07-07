import type { Report } from "@prisma/client";

export type { Report };

export type ReportSummary = Pick<
  Report,
  "id" | "projectId" | "type" | "title" | "content" | "qualityScore" | "createdAt"
>;
