import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiKey } from "@/lib/api/auth";
import { notFoundResponse } from "@/lib/api/external";
import { generateGoogleAds } from "@/lib/ai/generate-google-ads";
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

export async function POST(request: Request, context: RouteContext) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return notFoundResponse("Project not found");

  try {
    const availability = await getAiCreditAvailability("ads");
    if (!availability.allowed) {
      return insufficientCreditsResponse(
        availability.balance,
        availability.required
      );
    }

    const generated = await generateGoogleAds(project);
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

    console.error("api v1 generate google ads failed:", error);
    const message =
      error instanceof Error ? error.message : "Google Ads generation failed";
    return NextResponse.json({ error: true, message }, { status: 500 });
  }
}
