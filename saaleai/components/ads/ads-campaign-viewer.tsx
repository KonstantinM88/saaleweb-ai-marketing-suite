import { useTranslations } from "next-intl";
import type { CampaignWithRelations, CampaignQuality } from "@/types/ads";
import { KeywordTable } from "@/components/ads/keyword-table";
import { AdPreviewCard } from "@/components/ads/ad-preview-card";
import { CampaignQualityBadge } from "@/components/ads/campaign-quality-badge";
import { CsvExportButton } from "@/components/ads/csv-export-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AdsCampaignViewerProps = {
  campaign: CampaignWithRelations;
  quality: CampaignQuality;
  /** Already-translated export warnings for the CSV button. */
  exportWarnings: string[];
};

export function AdsCampaignViewer({
  campaign,
  quality,
  exportWarnings,
}: AdsCampaignViewerProps) {
  const t = useTranslations("adsViewer");
  const tQuality = useTranslations("quality");

  const displayUrl = [
    campaign.finalUrl?.replace(/^https?:\/\//, "").replace(/\/.*$/, "") ??
      "example.com",
    campaign.displayPath,
  ]
    .filter(Boolean)
    .join("/");

  return (
    <div className="grid gap-6">
      {/* Campaign header */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{campaign.name}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <CampaignQualityBadge score={quality.score} />
            <CsvExportButton campaignId={campaign.id} warnings={exportWarnings} />
          </div>
        </CardHeader>
        <CardContent className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("finalUrl")}
            </p>
            <p className="mt-0.5 break-all text-sm text-ink-900">
              {campaign.finalUrl || "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("displayPath")}
            </p>
            <p className="mt-0.5 text-sm text-ink-900">{campaign.displayPath || "—"}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">
              {t("adGroupsCount")}
            </p>
            <p className="mt-0.5 text-sm text-ink-900">{campaign.adGroups.length}</p>
          </div>
        </CardContent>
      </Card>

      {/* Quality details */}
      {(quality.problems.length > 0 || quality.warnings.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>{tQuality("detailsTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1.5">
            {quality.problems.map((code) => (
              <p key={code} className="text-xs text-red-600">
                ✕ {tQuality(`problems.${code}`)}
              </p>
            ))}
            {quality.warnings.map((code) => (
              <p key={code} className="text-xs text-amber-600">
                ⚠ {tQuality(`warnings.${code}`)}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Ad groups */}
      {campaign.adGroups.map((group) => (
        <Card key={group.id}>
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{group.name}</CardTitle>
            <p className="text-xs text-ink-400">
              {group.keywords.length} {t("keywordsShort")} · {group.ads.length}{" "}
              {t("adsShort")}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                {t("keywords")}
              </p>
              <KeywordTable keywords={group.keywords} />
            </div>
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                {t("ads")}
              </p>
              <div className="grid gap-3 lg:grid-cols-2">
                {group.ads.map((ad) => (
                  <AdPreviewCard key={ad.id} ad={ad} displayUrl={displayUrl} />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
