import { useTranslations, useFormatter } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CampaignWithRelations, CampaignQuality } from "@/types/ads";
import { Card, CardContent } from "@/components/ui/card";
import { CampaignQualityBadge } from "@/components/ads/campaign-quality-badge";
import { CsvExportButton } from "@/components/ads/csv-export-button";

type AdsCampaignPreviewProps = {
  campaign: CampaignWithRelations;
  quality: CampaignQuality;
  /** Already-translated warnings for the CSV export button. */
  exportWarnings: string[];
  /** Link to the full campaign page. */
  href: string;
};

export function AdsCampaignPreview({
  campaign,
  quality,
  exportWarnings,
  href,
}: AdsCampaignPreviewProps) {
  const t = useTranslations("adsViewer");
  const tProjects = useTranslations("projects");
  const format = useFormatter();

  const keywordCount = campaign.adGroups.reduce(
    (sum, group) => sum + group.keywords.length,
    0
  );
  const adCount = campaign.adGroups.reduce(
    (sum, group) => sum + group.ads.length,
    0
  );

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-ink-900">
            {campaign.name}
          </h3>
          {campaign.finalUrl && (
            <p className="mt-0.5 truncate text-xs text-ink-400">{campaign.finalUrl}</p>
          )}
          <p className="mt-1.5 text-xs text-ink-600">
            {campaign.adGroups.length} {t("adGroupsShort")} · {keywordCount}{" "}
            {t("keywordsShort")} · {adCount} {t("adsShort")}
          </p>
          <p className="mt-1 text-[11px] text-ink-400">
            {t("createdAt")}:{" "}
            {format.dateTime(new Date(campaign.createdAt), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CampaignQualityBadge score={quality.score} />
          <CsvExportButton campaignId={campaign.id} warnings={exportWarnings} />
          <Link
            href={href}
            className="inline-flex h-8 items-center rounded-lg bg-brand-600 px-3 text-xs font-medium text-white transition-colors hover:bg-brand-700"
          >
            {tProjects("openProject")} →
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
