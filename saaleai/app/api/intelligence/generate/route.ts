import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import { generateIntelligence } from "@/lib/intelligence/generate";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: true, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = generateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: true, message: "projectId is required" }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { id: parsed.data.projectId },
    include: { websiteSnapshot: true, auditFindings: { select: { id: true }, take: 1 } },
  });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }

  // Workflow order: for projects with a website, scan+analyze must run first
  if (project.website && !project.websiteSnapshot) {
    return NextResponse.json(
      { error: true, message: "Run Scan Website first" },
      { status: 409 }
    );
  }
  if (project.website && project.auditFindings.length === 0) {
    return NextResponse.json(
      { error: true, message: "Run Analyze Website first" },
      { status: 409 }
    );
  }

  try {
    const intelligence = await generateIntelligence(project);
    return NextResponse.json({ intelligence }, { status: 201 });
  } catch (error) {
    console.error("generate-intelligence failed:", error);
    const message =
      error instanceof Error ? error.message : "Intelligence generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
