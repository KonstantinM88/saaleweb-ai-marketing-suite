import type { Ad, AdGroup, AdsCampaign, Keyword } from "@prisma/client";

export type CampaignWithRelations = AdsCampaign & {
  adGroups: (AdGroup & {
    keywords: Keyword[];
    ads: Ad[];
  })[];
};

export const GOOGLE_ADS_CSV_COLUMNS = [
  "Campaign Name",
  "Ad Group Name",
  "Keyword",
  "Match Type",
  "Negative Keywords",
  "Headline 1",
  "Headline 2",
  "Headline 3",
  "Description 1",
  "Description 2",
  "Path 1",
  "Path 2",
  "Final URL",
  "Display Path",
] as const;

/** RFC 4180 escaping: wrap in quotes when needed, double inner quotes. */
function escapeCsvValue(value: string | null | undefined): string {
  const text = value ?? "";
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsvRow(values: (string | null | undefined)[]): string {
  return values.map(escapeCsvValue).join(",");
}

/**
 * Flattens a campaign into Google Ads Editor CSV rows.
 * Each row combines one keyword with one ad inside the same ad group.
 */
export function generateGoogleAdsEditorCsv(
  campaign: CampaignWithRelations
): string {
  const rows: string[] = [toCsvRow([...GOOGLE_ADS_CSV_COLUMNS])];

  for (const group of campaign.adGroups) {
    const keywords = group.keywords.length > 0 ? group.keywords : [null];
    const ads = group.ads.length > 0 ? group.ads : [null];

    for (const keyword of keywords) {
      for (const ad of ads) {
        rows.push(
          toCsvRow([
            campaign.name,
            group.name,
            keyword?.keyword,
            keyword?.matchType,
            keyword?.negatives,
            ad?.headline1,
            ad?.headline2,
            ad?.headline3,
            ad?.description1,
            ad?.description2,
            ad?.path1,
            ad?.path2,
            campaign.finalUrl,
            campaign.displayPath,
          ])
        );
      }
    }
  }

  return rows.join("\r\n");
}
