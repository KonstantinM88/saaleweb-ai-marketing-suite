import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import { generateIntelligence } from "@/lib/intelligence/generate";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      websiteSnapshot: true,
      auditFindings: { select: { id: true }, take: 1 },
    },
  });
  if (!project) return notFoundResponse("Project not found");

  if (project.website && !project.websiteSnapshot) {
    return NextResponse.json(
      { error: true, code: "SCAN_REQUIRED", message: "Run scan first." },
      { status: 409 }
    );
  }
  if (project.website && project.auditFindings.length === 0) {
    return NextResponse.json(
      { error: true, code: "ANALYZE_REQUIRED", message: "Run analyze first." },
      { status: 409 }
    );
  }

  try {
    const intelligence = await generateIntelligence(project);
    return NextResponse.json({ intelligence }, { status: 201 });
  } catch (error) {
    console.error("api v1 generate intelligence failed:", error);
    const message =
      error instanceof Error ? error.message : "Intelligence generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
