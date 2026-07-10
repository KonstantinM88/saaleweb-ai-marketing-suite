import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateStrategyScore } from "@/lib/intelligence/generate";
import { normalizeProjectCountry, projectCountries } from "@/lib/projects/countries";
import { projectLanguages } from "@/lib/validations/project";

const optionalText = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  });

const optionalUrl = z
  .union([z.url(), z.literal(""), z.null()])
  .optional()
  .transform((value) => (typeof value === "string" && value ? value : undefined));

const optionalEmail = z
  .union([z.email(), z.literal(""), z.null()])
  .optional()
  .transform((value) => (typeof value === "string" && value ? value : undefined));

function languageWithDefault(defaultValue: (typeof projectLanguages)[number]) {
  return z.preprocess(
    (value) => (typeof value === "string" ? value.toLowerCase() : defaultValue),
    z.enum(projectLanguages)
  );
}

export const apiProjectCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  website: optionalUrl,
  industry: optionalText,
  city: z.string().trim().min(1, "City is required"),
  country: z.preprocess(
    (value) => normalizeProjectCountry(value),
    z.enum(projectCountries)
  ),
  phone: optionalText,
  email: optionalEmail,
  services: z.string().trim().min(1, "Services are required"),
  advantages: optionalText,
  budget: optionalText,
  language: languageWithDefault("ru"),
  marketLanguage: languageWithDefault("de"),
});

export const apiCompetitorCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  website: optionalUrl,
  city: optionalText,
  notes: optionalText,
});

export type ApiProjectCreateInput = z.infer<typeof apiProjectCreateSchema>;

export const projectDetailInclude = {
  websiteSnapshot: true,
  auditFindings: { orderBy: { createdAt: "asc" } },
  competitors: {
    include: { snapshot: true, crawlJob: true },
    orderBy: { createdAt: "asc" },
  },
  intelligence: { orderBy: { createdAt: "asc" } },
  crawledPages: { orderBy: { url: "asc" } },
  crawlJob: true,
  reports: { orderBy: { createdAt: "desc" }, take: 20 },
  adsCampaigns: {
    include: {
      adGroups: {
        include: {
          keywords: true,
          ads: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  },
  _count: {
    select: {
      reports: true,
      adsCampaigns: true,
      competitors: true,
      auditFindings: true,
      crawledPages: true,
    },
  },
} as const;

type ProjectLike = {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  services: string;
  advantages: string | null;
  budget: string | null;
  language: string;
  marketLanguage: string;
  createdAt: Date;
  updatedAt: Date;
  websiteSnapshot?: unknown;
  auditFindings?: { severity: string }[];
  intelligence?: { kind: string }[];
  crawlJob?: { status: string; pagesDone: number; pagesFailed: number } | null;
  _count?: {
    reports: number;
    adsCampaigns: number;
    competitors: number;
    auditFindings: number;
    crawledPages: number;
  };
  [key: string]: unknown;
};

export async function readJsonBody(request: Request) {
  try {
    return { ok: true as const, body: await request.json() };
  } catch {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: true, code: "INVALID_JSON", message: "Invalid JSON body." },
        { status: 400 }
      ),
    };
  }
}

export async function readOptionalJsonBody(request: Request) {
  const text = await request.text();
  if (!text.trim()) return { ok: true as const, body: {} };

  try {
    return { ok: true as const, body: JSON.parse(text) as unknown };
  } catch {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: true, code: "INVALID_JSON", message: "Invalid JSON body." },
        { status: 400 }
      ),
    };
  }
}

export function validationError(error: z.ZodError) {
  return NextResponse.json(
    {
      error: true,
      code: "VALIDATION_ERROR",
      message: "Invalid request body.",
      fieldErrors: error.flatten().fieldErrors,
    },
    { status: 400 }
  );
}

export function notFoundResponse(message = "Resource not found") {
  return NextResponse.json(
    { error: true, code: "NOT_FOUND", message },
    { status: 404 }
  );
}

export function serializeProject(project: ProjectLike) {
  const auditFindings = Array.isArray(project.auditFindings)
    ? project.auditFindings
    : [];
  const intelligence = Array.isArray(project.intelligence)
    ? project.intelligence
    : [];
  const intelligenceKinds = intelligence.map((result) => result.kind);

  return {
    ...project,
    strategyScore:
      auditFindings.length > 0 ? calculateStrategyScore(auditFindings) : null,
    workflow: {
      hasWebsiteSnapshot: Boolean(project.websiteSnapshot),
      hasAuditFindings: auditFindings.length > 0,
      intelligenceKinds,
      hasPerformance: intelligenceKinds.includes("performance"),
      crawlJob: project.crawlJob
        ? {
            status: project.crawlJob.status,
            pagesDone: project.crawlJob.pagesDone,
            pagesFailed: project.crawlJob.pagesFailed,
          }
        : null,
    },
    counts:
      project._count ??
      {
        reports: 0,
        adsCampaigns: 0,
        competitors: 0,
        auditFindings: auditFindings.length,
        crawledPages: 0,
      },
  };
}
