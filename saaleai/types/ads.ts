import type { Ad, AdGroup, AdsCampaign, Keyword } from "@prisma/client";

export type { Ad, AdGroup, AdsCampaign, Keyword };

export type MatchType = "Broad" | "Phrase" | "Exact";

export type AdGroupWithRelations = AdGroup & {
  keywords: Keyword[];
  ads: Ad[];
};

export type CampaignWithRelations = AdsCampaign & {
  adGroups: AdGroupWithRelations[];
};

export type LengthStatus = "ok" | "warning" | "error";

export type CampaignQuality = {
  score: number;
  problems: string[];
  warnings: string[];
};
