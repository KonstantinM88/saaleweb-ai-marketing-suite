import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import {
  apiProjectCreateSchema,
  projectDetailInclude,
  readJsonBody,
  serializeProject,
  validationError,
} from "@/lib/api/external";

export const runtime = "nodejs";

function readLimit(request: Request): number {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 20);
  return Number.isFinite(limit) ? Math.max(1, Math.min(100, limit)) : 20;
}

export async function GET(request: Request) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const projects = await prisma.project.findMany({
    include: projectDetailInclude,
    orderBy: { createdAt: "desc" },
    take: readLimit(request),
  });

  return NextResponse.json({
    projects: projects.map(serializeProject),
  });
}

export async function POST(request: Request) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;

  const parsed = apiProjectCreateSchema.safeParse(json.body);
  if (!parsed.success) return validationError(parsed.error);

  const project = await prisma.project.create({
    data: {
      name: parsed.data.name,
      website: parsed.data.website ?? null,
      industry: parsed.data.industry ?? null,
      city: parsed.data.city,
      country: parsed.data.country,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email ?? null,
      services: parsed.data.services,
      advantages: parsed.data.advantages ?? null,
      budget: parsed.data.budget ?? null,
      language: parsed.data.language,
      marketLanguage: parsed.data.marketLanguage,
    },
    include: projectDetailInclude,
  });

  return NextResponse.json({ project: serializeProject(project) }, { status: 201 });
}
