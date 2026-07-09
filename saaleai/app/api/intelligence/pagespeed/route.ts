import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRequestSchema } from "@/lib/validations/ads";
import {
  PageSpeedUnavailableError,
  runPageSpeedAudit,
} from "@/lib/intelligence/performance/pagespeed";

export const runtime = "nodejs";
// PSI often takes 15–40 seconds — give this route the maximum budget
export const maxDuration = 60;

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

  try {
    const { vitals, findings } = await runPageSpeedAudit(project);
    return NextResponse.json({ vitals, findings }, { status: 201 });
  } catch (error) {
    if (error instanceof PageSpeedUnavailableError) {
      console.warn("pagespeed unavailable:", error.details ?? error.message);
      return NextResponse.json(
        {
          error: true,
          code: "PAGESPEED_UNAVAILABLE",
          message: error.message,
        },
        { status: 422 }
      );
    }

    console.error("pagespeed failed:", error);
    const message =
      error instanceof Error ? error.message : "PageSpeed audit failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
