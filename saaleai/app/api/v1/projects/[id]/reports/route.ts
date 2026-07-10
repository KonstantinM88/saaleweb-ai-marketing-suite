import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import {
  generateMarketingReport,
  IntelligenceNotReadyError,
} from "@/lib/ai/generate-report";
import {
  chargeAiCredits,
  getAiCreditAvailability,
  InsufficientAiCreditsError,
} from "@/lib/ai/credits";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function insufficientCreditsResponse(balance: number, required: number) {
  return NextResponse.json(
    {
      error: true,
      code: "INSUFFICIENT_AI_CREDITS",
      message: `Not enough AI credits. Required: ${required}, available: ${balance}.`,
      balance,
      required,
    },
    { status: 402 }
  );
}

export async function GET(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!project) return notFoundResponse("Project not found");

  const reports = await prisma.report.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ reports });
}

export async function POST(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;

  try {
    const availability = await getAiCreditAvailability("report");
    if (!availability.allowed) {
      return insufficientCreditsResponse(
        availability.balance,
        availability.required
      );
    }

    const report = await generateMarketingReport(id);
    if (!report) return notFoundResponse("Project not found");

    const credits = await chargeAiCredits("report", id, {
      reportId: report.id,
    });

    return NextResponse.json({ report, credits }, { status: 201 });
  } catch (error) {
    if (error instanceof InsufficientAiCreditsError) {
      return insufficientCreditsResponse(error.balance, error.required);
    }

    if (error instanceof IntelligenceNotReadyError) {
      return NextResponse.json(
        { error: true, code: "INTELLIGENCE_NOT_READY", message: error.message },
        { status: 409 }
      );
    }

    console.error("api v1 generate report failed:", error);
    const message =
      error instanceof Error ? error.message : "Report generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
