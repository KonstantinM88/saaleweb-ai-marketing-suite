import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateGoogleAdsEditorCsv } from "@/lib/csv/google-ads-editor";

function toAsciiFilenameSlug(value: string): string {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "campaign"
  );
}

function encodeContentDispositionFilename(value: string): string {
  return encodeURIComponent(value)
    .replace(
      /['()]/g,
      (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
    )
    .replace(/\*/g, "%2A");
}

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
      project: { select: { budget: true } },
      adGroups: {
        include: { keywords: true, ads: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const csv = generateGoogleAdsEditorCsv(campaign, {
    budget: campaign.project?.budget,
  });

  const asciiFilename = `${toAsciiFilenameSlug(campaign.name)}-google-ads-editor.csv`;
  const utf8Filename = `${campaign.name}-google-ads-editor.csv`;
  const encodedUtf8Filename = encodeContentDispositionFilename(utf8Filename);

  // UTF-8 BOM so Google Ads Editor and Excel read Cyrillic/umlauts correctly
  const body = new TextEncoder().encode("\uFEFF" + csv);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodedUtf8Filename}`,
      "Cache-Control": "no-store",
    },
  });
}
