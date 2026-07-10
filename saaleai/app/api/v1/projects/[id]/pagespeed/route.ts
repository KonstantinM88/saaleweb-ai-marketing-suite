import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import {
  PageSpeedUnavailableError,
  runPageSpeedAudit,
} from "@/lib/intelligence/performance/pagespeed";

export const runtime = "nodejs";
export const maxDuration = 60;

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
    const { vitals, findings } = await runPageSpeedAudit(project);
    return NextResponse.json({ vitals, findings }, { status: 201 });
  } catch (error) {
    if (error instanceof PageSpeedUnavailableError) {
      return NextResponse.json(
        {
          error: true,
          code: "PAGESPEED_UNAVAILABLE",
          message: error.message,
        },
        { status: 422 }
      );
    }

    console.error("api v1 pagespeed failed:", error);
    const message = error instanceof Error ? error.message : "PageSpeed audit failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
