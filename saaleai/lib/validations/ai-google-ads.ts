import { z } from "zod";

/**
 * Zod schemas describing the JSON structure the AI must return
 * for a Google Ads campaign. Field names and limits mirror
 * Google Ads Editor requirements.
 */

export const AI_HEADLINE_MAX = 30;
export const AI_DESCRIPTION_MAX = 90;
export const AI_PATH_MAX = 15;

function truncateText(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max).trimEnd();
}

function limitedText(max: number) {
  return z
    .string()
    .trim()
    .min(1)
    .transform((value) => truncateText(value, max))
    .pipe(z.string().min(1).max(max));
}

function optionalLimitedText(max: number) {
  return z
    .string()
    .trim()
    .transform((value) => truncateText(value, max));
}

export const aiMatchTypes = ["Broad", "Phrase", "Exact"] as const;

export const aiKeywordSchema = z.object({
  keyword: z.string().trim().min(1),
  matchType: z.enum(aiMatchTypes),
  negatives: z.array(z.string().trim().min(1)).default([]),
});

export const aiAdSchema = z.object({
  headline1: limitedText(AI_HEADLINE_MAX),
  headline2: limitedText(AI_HEADLINE_MAX),
  headline3: limitedText(AI_HEADLINE_MAX),
  description1: limitedText(AI_DESCRIPTION_MAX),
  description2: limitedText(AI_DESCRIPTION_MAX),
  path1: optionalLimitedText(AI_PATH_MAX).default(""),
  path2: optionalLimitedText(AI_PATH_MAX).default(""),
  phone: z.string().trim().default(""),
});

export const aiAdGroupSchema = z.object({
  name: z.string().trim().min(1),
  keywords: z.array(aiKeywordSchema).min(1),
  ads: z.array(aiAdSchema).min(1),
});

export const aiGoogleAdsCampaignSchema = z.object({
  campaignName: z.string().trim().min(1),
  finalUrl: z.url(),
  displayPath: z.string().trim().min(1),
  adGroups: z.array(aiAdGroupSchema).min(1),
});

export type AiKeyword = z.infer<typeof aiKeywordSchema>;
export type AiAd = z.infer<typeof aiAdSchema>;
export type AiAdGroup = z.infer<typeof aiAdGroupSchema>;
export type AiGoogleAdsCampaign = z.infer<typeof aiGoogleAdsCampaignSchema>;
