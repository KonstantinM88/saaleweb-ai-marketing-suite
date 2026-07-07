import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateGoogleAds } from "@/lib/ai/generate-google-ads";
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

  const project = await prisma.project.findUnique({
    where: { id: parsed.data.projectId },
  });

  if (!project) {
    return NextResponse.json(
      { error: true, message: "Project not found" },
      { status: 400 }
    );
  }

  try {
    const availability = await getAiCreditAvailability("ads");

    if (!availability.allowed) {
      return insufficientCreditsResponse(
        availability.balance,
        availability.required
      );
    }

    // 1. Generate a typed, Zod-validated structure (no DB writes inside)
    const generated = await generateGoogleAds(project);

    // 2. Persist campaign → ad groups → keywords/ads in one nested create
    const campaign = await prisma.adsCampaign.create({
      data: {
        projectId: project.id,
        name: generated.campaignName,
        language: project.marketLanguage,
        finalUrl: generated.finalUrl,
        displayPath: generated.displayPath,
        adGroups: {
          create: generated.adGroups.map((group) => ({
            name: group.name,
            keywords: {
              create: group.keywords.map((keyword) => ({
                keyword: keyword.keyword,
                matchType: keyword.matchType,
                negatives:
                  keyword.negatives.length > 0
                    ? keyword.negatives.join("; ")
                    : null,
              })),
            },
            ads: {
              create: group.ads.map((ad) => ({
                headline1: ad.headline1,
                headline2: ad.headline2,
                headline3: ad.headline3,
                description1: ad.description1,
                description2: ad.description2,
                path1: ad.path1 || null,
                path2: ad.path2 || null,
                phone: ad.phone || null,
              })),
            },
          })),
        },
      },
      include: {
        adGroups: {
          include: {
            keywords: true,
            ads: true,
          },
        },
      },
    });

    const credits = await chargeAiCredits("ads", project.id, {
      campaignId: campaign.id,
    });

    return NextResponse.json({ campaign, credits }, { status: 201 });
  } catch (error) {
    if (error instanceof InsufficientAiCreditsError) {
      return insufficientCreditsResponse(error.balance, error.required);
    }

    console.error("generate-google-ads failed:", error);
    const message =
      error instanceof Error ? error.message : "Google Ads generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
