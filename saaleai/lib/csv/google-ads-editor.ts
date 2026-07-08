import type { Ad, AdGroup, AdsCampaign, Keyword } from "@prisma/client";

export type CampaignWithRelations = AdsCampaign & {
  adGroups: (AdGroup & {
    keywords: Keyword[];
    ads: Ad[];
  })[];
};

/**
 * Google Ads Editor import CSV.
 *
 * The Editor expects ENTITY ROWS in one table: it detects the row type by
 * which columns are filled (campaign row, ad group row, keyword row,
 * negative keyword row, responsive search ad row). Column names below match
 * the Editor's import vocabulary.
 *
 * Key decisions:
 * - The campaign is exported PAUSED so nothing can spend money before a
 *   human review; ad groups/keywords/ads are Enabled — enabling the
 *   campaign in the Editor activates everything at once.
 * - All ads of a group are merged into ONE Responsive Search Ad with up to
 *   15 unique headlines and 4 unique descriptions — this is Google's
 *   recommended RSA structure (one strong RSA per group), and 3-headline
 *   RSAs would import but perform poorly.
 * - Negative keywords are exported at AD GROUP level as
 *   "Negative Phrase". Negatives marked `cautious:` are NOT exported —
 *   by design they require a human decision (they are visible in the UI
 *   and the report).
 * - Budget: a daily value parsed from the project budget (monthly / 30)
 *   or a 10.00 fallback — the Editor refuses to create a campaign
 *   without a budget. Adjust before posting.
 */

export const RSA_MAX_HEADLINES = 15;
export const RSA_MAX_DESCRIPTIONS = 4;
const DEFAULT_DAILY_BUDGET = "10.00";
const DEFAULT_MAX_CPC = "1.00";

export const GOOGLE_ADS_EDITOR_COLUMNS = [
  "Campaign",
  "Campaign Type",
  "Networks",
  "Budget",
  "Bid Strategy Type",
  "Languages",
  "Campaign Status",
  "Ad Group",
  "Default Max. CPC",
  "Ad Group Status",
  "Keyword",
  "Criterion Type",
  "Ad type",
  ...Array.from({ length: RSA_MAX_HEADLINES }, (_, i) => `Headline ${i + 1}`),
  ...Array.from(
    { length: RSA_MAX_DESCRIPTIONS },
    (_, i) => `Description ${i + 1}`
  ),
  "Path 1",
  "Path 2",
  "Final URL",
  "Status",
] as const;

type ColumnName = (typeof GOOGLE_ADS_EDITOR_COLUMNS)[number];
type Row = Partial<Record<ColumnName, string>>;

/** RFC 4180 escaping: wrap in quotes when needed, double inner quotes. */
function escapeCsvValue(value: string | null | undefined): string {
  const text = value ?? "";
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function toCsvLine(row: Row): string {
  return GOOGLE_ADS_EDITOR_COLUMNS.map((column) =>
    escapeCsvValue(row[column])
  ).join(",");
}

/** "Broad" | "Phrase" | "Exact" (defensive normalization). */
function normalizeMatchType(matchType: string): "Broad" | "Phrase" | "Exact" {
  const value = matchType.trim().toLowerCase();
  if (value === "exact") return "Exact";
  if (value === "phrase") return "Phrase";
  return "Broad";
}

/**
 * Keyword text for the Editor: plain text, match type comes from the
 * Criterion Type column. Strips [brackets] / "quotes" / +modifiers that
 * the AI might have added into the keyword itself.
 */
function normalizeKeywordText(keyword: string): string {
  return keyword
    .replace(/^[\s"[+]+/, "")
    .replace(/["\]\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses a daily budget from the free-form project budget string.
 * Treats the first number as a MONTHLY amount and divides by 30.
 */
export function parseDailyBudget(budget: string | null | undefined): string {
  if (!budget) return DEFAULT_DAILY_BUDGET;
  const match = budget.replace(/\s/g, "").match(/\d[\d.,]*/);
  if (!match) return DEFAULT_DAILY_BUDGET;

  // Handle European formats: "1.200,50" / "1,200.50" / "1200,50" / "500"
  const raw = match[0];
  const lastSeparator = Math.max(raw.lastIndexOf("."), raw.lastIndexOf(","));
  const fractionLength = lastSeparator >= 0 ? raw.length - lastSeparator - 1 : 0;
  const monthly =
    lastSeparator >= 0 && fractionLength > 0 && fractionLength <= 2
      ? Number(
          `${raw.slice(0, lastSeparator).replace(/[.,]/g, "")}.${raw.slice(lastSeparator + 1)}`
        )
      : Number(raw.replace(/[.,]/g, ""));

  if (!Number.isFinite(monthly) || monthly <= 0) return DEFAULT_DAILY_BUDGET;
  const daily = Math.max(1, monthly / 30);
  return daily.toFixed(2);
}

/** Unique, order-preserving, non-empty values capped at `limit`. */
function uniqueCapped(values: (string | null | undefined)[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const value = raw?.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
    if (result.length >= limit) break;
  }
  return result;
}

/**
 * Group-level negative keywords: union of per-keyword `negatives`
 * ("; "-joined), EXCLUDING `cautious:`-prefixed ones.
 */
export function collectGroupNegatives(keywords: Keyword[]): string[] {
  const negatives = keywords.flatMap((keyword) =>
    (keyword.negatives ?? "")
      .split(";")
      .map((value) => value.trim())
      .filter(Boolean)
  );

  return uniqueCapped(
    negatives.filter((value) => !/^cautious:/i.test(value)),
    100
  ).map(normalizeKeywordText);
}

export function generateGoogleAdsEditorCsv(
  campaign: CampaignWithRelations,
  options: { budget?: string | null } = {}
): string {
  const lines: string[] = [
    GOOGLE_ADS_EDITOR_COLUMNS.map((column) => escapeCsvValue(column)).join(","),
  ];

  // 1. Campaign row — paused until a human enables it
  lines.push(
    toCsvLine({
      Campaign: campaign.name,
      "Campaign Type": "Search",
      Networks: "Google search",
      Budget: parseDailyBudget(options.budget),
      "Bid Strategy Type": "Manual CPC",
      Languages: campaign.language,
      "Campaign Status": "Paused",
    })
  );

  for (const group of campaign.adGroups) {
    // 2. Ad group row
    lines.push(
      toCsvLine({
        Campaign: campaign.name,
        "Ad Group": group.name,
        "Default Max. CPC": DEFAULT_MAX_CPC,
        "Ad Group Status": "Enabled",
      })
    );

    // 3. Keyword rows
    for (const keyword of group.keywords) {
      const text = normalizeKeywordText(keyword.keyword);
      if (!text) continue;
      lines.push(
        toCsvLine({
          Campaign: campaign.name,
          "Ad Group": group.name,
          Keyword: text,
          "Criterion Type": normalizeMatchType(keyword.matchType),
          Status: "Enabled",
        })
      );
    }

    // 4. Ad-group-level negative keywords (cautious: excluded by design)
    for (const negative of collectGroupNegatives(group.keywords)) {
      lines.push(
        toCsvLine({
          Campaign: campaign.name,
          "Ad Group": group.name,
          Keyword: negative,
          "Criterion Type": "Negative Phrase",
        })
      );
    }

    // 5. One aggregated Responsive Search Ad per group
    const headlines = uniqueCapped(
      group.ads.flatMap((ad) => [ad.headline1, ad.headline2, ad.headline3]),
      RSA_MAX_HEADLINES
    );
    const descriptions = uniqueCapped(
      group.ads.flatMap((ad) => [ad.description1, ad.description2]),
      RSA_MAX_DESCRIPTIONS
    );
    const firstAd = group.ads[0];

    if (headlines.length >= 3 && descriptions.length >= 2) {
      const row: Row = {
        Campaign: campaign.name,
        "Ad Group": group.name,
        "Ad type": "Responsive search ad",
        "Path 1": firstAd?.path1 ?? undefined,
        "Path 2": firstAd?.path2 ?? undefined,
        "Final URL": campaign.finalUrl ?? undefined,
        Status: "Enabled",
      };
      headlines.forEach((headline, index) => {
        row[`Headline ${index + 1}` as ColumnName] = headline;
      });
      descriptions.forEach((description, index) => {
        row[`Description ${index + 1}` as ColumnName] = description;
      });
      lines.push(toCsvLine(row));
    }
  }

  return lines.join("\r\n");
}
