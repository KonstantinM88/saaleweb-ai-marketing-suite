import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse, readOptionalJsonBody } from "@/lib/api/external";
import { runCompetitorCrawlChunk } from "@/lib/intelligence/competitors/crawl-job";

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

  const json = await readOptionalJsonBody(request);
  if (!json.ok) return json.response;

  const restart =
    typeof json.body === "object" &&
    json.body !== null &&
    "restart" in json.body &&
    (json.body as { restart?: unknown }).restart === true;

  try {
    const progress = await runCompetitorCrawlChunk(project, restart);
    if (progress.competitorsTotal === 0) {
      return NextResponse.json(
        {
          error: true,
          code: "NO_COMPETITORS",
          message: "No competitors with a website added yet.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { progress },
      { status: progress.done ? 201 : 202 }
    );
  } catch (error) {
    console.error("api v1 analyze competitors failed:", error);
    const message =
      error instanceof Error ? error.message : "Competitor analysis failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
