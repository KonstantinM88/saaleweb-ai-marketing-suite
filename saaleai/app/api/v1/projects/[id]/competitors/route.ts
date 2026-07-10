import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import {
  apiCompetitorCreateSchema,
  notFoundResponse,
  readJsonBody,
  validationError,
} from "@/lib/api/external";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!project) return notFoundResponse("Project not found");

  const competitors = await prisma.competitor.findMany({
    where: { projectId: id },
    include: { snapshot: true, crawlJob: true },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ competitors });
}

export async function POST(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!project) return notFoundResponse("Project not found");

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;

  const parsed = apiCompetitorCreateSchema.safeParse(json.body);
  if (!parsed.success) return validationError(parsed.error);

  const competitor = await prisma.competitor.create({
    data: {
      projectId: id,
      name: parsed.data.name,
      website: parsed.data.website ?? null,
      city: parsed.data.city ?? null,
      notes: parsed.data.notes ?? null,
    },
    include: { snapshot: true, crawlJob: true },
  });

  return NextResponse.json({ competitor }, { status: 201 });
}
