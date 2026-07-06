import { useTranslations } from "next-intl";
import type { Ad, AdGroup, AdsCampaign, Keyword } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CsvExportButton } from "@/components/ads/csv-export-button";

type CampaignWithRelations = AdsCampaign & {
  adGroups: (AdGroup & { keywords: Keyword[]; ads: Ad[] })[];
};

type AdsCampaignPreviewProps = {
  campaign: CampaignWithRelations;
};

export function AdsCampaignPreview({ campaign }: AdsCampaignPreviewProps) {
  const t = useTranslations("project");

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>{campaign.name}</CardTitle>
          {campaign.finalUrl && (
            <p className="mt-0.5 text-xs text-ink-400">{campaign.finalUrl}</p>
          )}
        </div>
        <CsvExportButton campaignId={campaign.id} />
      </CardHeader>

      <CardContent className="grid gap-4">
        {campaign.adGroups.map((group) => (
          <div key={group.id} className="rounded-lg border border-line p-4">
            <h4 className="text-sm font-semibold text-ink-900">{group.name}</h4>

            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                  {t("keywords")}
                </p>
                <ul className="grid gap-1">
                  {group.keywords.map((keyword) => (
                    <li key={keyword.id} className="flex items-center gap-2 text-xs">
                      <span className="text-ink-900">{keyword.keyword}</span>
                      <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] uppercase text-ink-600">
                        {keyword.matchType}
                      </span>
                    </li>
                  ))}
                </ul>
                {group.keywords.some((keyword) => keyword.negatives) && (
                  <p className="mt-2 text-[11px] text-ink-400">
                    {t("negativeKeywords")}:{" "}
                    {group.keywords
                      .map((keyword) => keyword.negatives)
                      .filter(Boolean)
                      .join("; ")}
                  </p>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-400">
                  {t("ads")} ({group.ads.length})
                </p>
                <div className="grid gap-2">
                  {group.ads.map((ad) => (
                    <div key={ad.id} className="rounded-md bg-surface p-3">
                      <p className="text-xs font-medium text-brand-700">
                        {ad.headline1} | {ad.headline2} | {ad.headline3}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-600">
                        {ad.description1} {ad.description2}
                      </p>
                      {(ad.path1 || ad.path2) && (
                        <p className="mt-1 text-[10px] text-ink-400">
                          /{[ad.path1, ad.path2].filter(Boolean).join("/")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
