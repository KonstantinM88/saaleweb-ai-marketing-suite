import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import { runCompetitorCrawlChunk } from "@/lib/intelligence/competitors/crawl-job";

export const runtime = "nodejs";
export const maxDuration = 10;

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

  const restart =
    typeof body === "object" &&
    body !== null &&
    "restart" in body &&
    (body as { restart?: unknown }).restart === true;

  const project = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }

  try {
    // Resumable chunked crawl across all competitors: each call processes
    // pages within the time budget; the client repeats until done=true.
    const progress = await runCompetitorCrawlChunk(project, restart);
    if (progress.competitorsTotal === 0) {
      return NextResponse.json(
        { error: true, message: "No competitors with a website added yet" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { progress },
      { status: progress.done ? 201 : 202 }
    );
  } catch (error) {
    console.error("analyze-competitors failed:", error);
    const message = error instanceof Error ? error.message : "Competitor analysis failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
