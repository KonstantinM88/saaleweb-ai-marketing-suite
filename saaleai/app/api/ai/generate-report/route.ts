import { NextResponse } from "next/server";
import {
  generateMarketingReport,
  IntelligenceNotReadyError,
} from "@/lib/ai/generate-report";
import {
  chargeAiCredits,
  getAiCreditAvailability,
  InsufficientAiCreditsError,
} from "@/lib/ai/credits";
import { generateRequestSchema } from "@/lib/validations/ads";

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

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: true, message: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = generateRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: true, message: "projectId is required" },
      { status: 400 }
    );
  }

  try {
    const availability = await getAiCreditAvailability("report");

    if (!availability.allowed) {
      return insufficientCreditsResponse(
        availability.balance,
        availability.required
      );
    }

    const report = await generateMarketingReport(parsed.data.projectId);

    if (!report) {
      return NextResponse.json(
        { error: true, message: "Project not found" },
        { status: 400 }
      );
    }

    const credits = await chargeAiCredits("report", parsed.data.projectId, {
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

    console.error("generate-report failed:", error);
    const message =
      error instanceof Error ? error.message : "Report generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
