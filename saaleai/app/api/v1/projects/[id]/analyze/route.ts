import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import { analyzeAndStoreFindings } from "@/lib/intelligence/website/analyzer";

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
    include: { websiteSnapshot: true },
  });
  if (!project) return notFoundResponse("Project not found");
  if (project.website && !project.websiteSnapshot) {
    return NextResponse.json(
      { error: true, code: "SCAN_REQUIRED", message: "Run scan first." },
      { status: 409 }
    );
  }

  try {
    const findings = await analyzeAndStoreFindings(project);
    return NextResponse.json({ findings }, { status: 201 });
  } catch (error) {
    console.error("api v1 analyze failed:", error);
    const message = error instanceof Error ? error.message : "Website analysis failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
