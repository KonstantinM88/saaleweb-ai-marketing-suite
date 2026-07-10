import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import { runCrawlChunk } from "@/lib/intelligence/website/crawl-job";

export const runtime = "nodejs";
export const maxDuration = 10;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return notFoundResponse("Project not found");
  if (!project.website) {
    return NextResponse.json(
      { error: true, code: "PROJECT_HAS_NO_WEBSITE", message: "Project has no website URL." },
      { status: 400 }
    );
  }

  try {
    const progress = await runCrawlChunk(project);
    return NextResponse.json(
      { progress },
      { status: progress.done ? 201 : 202 }
    );
  } catch (error) {
    console.error("api v1 scan failed:", error);
    const message = error instanceof Error ? error.message : "Website scan failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
