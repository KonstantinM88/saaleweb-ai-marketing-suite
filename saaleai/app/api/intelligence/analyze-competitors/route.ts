import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import { scanAllCompetitors } from "@/lib/intelligence/competitors/scanner";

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

  const project = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }

  try {
    const results = await scanAllCompetitors(project);
    if (results.length === 0) {
      return NextResponse.json(
        { error: true, message: "No competitors added yet" },
        { status: 409 }
      );
    }
    return NextResponse.json({ results }, { status: 201 });
  } catch (error) {
    console.error("analyze-competitors failed:", error);
    const message = error instanceof Error ? error.message : "Competitor analysis failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
