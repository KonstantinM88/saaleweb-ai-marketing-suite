import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateGoogleAdsEditorCsv } from "@/lib/csv/google-ads-editor";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const campaignId = searchParams.get("campaignId");

  if (!campaignId) {
    return NextResponse.json(
      { error: "campaignId query parameter is required" },
      { status: 400 }
    );
  }

  const campaign = await prisma.adsCampaign.findUnique({
    where: { id: campaignId },
    include: {
      adGroups: {
        include: { keywords: true, ads: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const csv = generateGoogleAdsEditorCsv(campaign);

  // UTF-8 BOM so Google Ads Editor and Excel read Cyrillic/umlauts correctly
  const body = "\uFEFF" + csv;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="campaign.csv"',
      "Cache-Control": "no-store",
    },
  });
}
