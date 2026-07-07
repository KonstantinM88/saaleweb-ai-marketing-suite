import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import { runCrawlChunk } from "@/lib/intelligence/website/crawl-job";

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

  const project = await prisma.project.findUnique({ where: { id: parsed.data.projectId } });
  if (!project) {
    return NextResponse.json({ error: true, message: "Project not found" }, { status: 400 });
  }
  if (!project.website) {
    return NextResponse.json(
      { error: true, message: "Project has no website URL" },
      { status: 400 }
    );
  }

  try {
    // Resumable chunked crawl: each call processes pages within the time
    // budget and returns progress; the client repeats until done=true.
    const progress = await runCrawlChunk(project);
    return NextResponse.json({ progress }, { status: progress.done ? 201 : 202 });
  } catch (error) {
    console.error("scan-website failed:", error);
    const message = error instanceof Error ? error.message : "Website scan failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
