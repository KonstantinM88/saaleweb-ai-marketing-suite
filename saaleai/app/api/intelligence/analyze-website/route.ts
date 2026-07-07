import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import { extractWebsite } from "@/lib/intelligence/website/extractor";
import { analyzeAndStoreFindings } from "@/lib/intelligence/website/analyzer";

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
    include: { websiteSnapshot: true },
  });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }
  if (!project.website) {
    return NextResponse.json(
      { error: true, message: "Project has no website URL" },
      { status: 400 }
    );
  }
  if (!project.websiteSnapshot) {
    return NextResponse.json(
      { error: true, message: "Run Scan Website first" },
      { status: 409 }
    );
  }

  try {
    // Re-extract for a fresh analysis (also refreshes derived findings)
    const extraction = await extractWebsite(project.website, project);
    const findings = await analyzeAndStoreFindings(project, extraction);
    return NextResponse.json({ findings }, { status: 201 });
  } catch (error) {
    console.error("analyze-website failed:", error);
    const message = error instanceof Error ? error.message : "Website analysis failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
