import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { calculateCampaignQualityScore } from "@/lib/ads/campaign-quality";
import { getExportWarningCodes } from "@/lib/ads/export-warnings";
import { AdsCampaignViewer } from "@/components/ads/ads-campaign-viewer";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type CampaignPageProps = {
  params: Promise<{ locale: string; id: string; campaignId: string }>;
};

export default async function CampaignPage({ params }: CampaignPageProps) {
  const { locale, id, campaignId } = await params;
  setRequestLocale(locale);

  const tCommon = await getTranslations("common");
  const tWarnings = await getTranslations("exportWarnings");
  const tAds = await getTranslations("adsViewer");
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const campaign = await prisma.adsCampaign.findUnique({
    where: { id: campaignId },
    include: {
      project: true,
      adGroups: {
        orderBy: { createdAt: "asc" },
        include: { keywords: true, ads: true },
      },
    },
  });

  // Guard: the campaign must belong to the project from the URL
  if (!campaign || campaign.projectId !== id) {
    notFound();
  }

  const quality = calculateCampaignQualityScore(campaign, {
    city: campaign.project.city,
    marketLanguage: campaign.project.marketLanguage,
  });

  const exportWarnings = getExportWarningCodes(quality).map((code) =>
    code === "lowScore"
      ? tWarnings("lowScore", { score: quality.score })
      : tWarnings(code)
  );

  return (
    <div className="grid gap-6">
      <div>
        <Link
          href={`/projects/${id}`}
          className="text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          ← {tCommon("back")}: {campaign.project.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">
          {campaign.name}
        </h1>
        <p className="mt-1 text-xs text-ink-400">
          {tAds("createdAt")}: {dateFormatter.format(campaign.createdAt)}
        </p>
      </div>

      <AdsCampaignViewer
        campaign={campaign}
        quality={quality}
        exportWarnings={exportWarnings}
      />
    </div>
  );
}
