import { z } from "zod";

export const HEADLINE_MAX_LENGTH = 30;
export const DESCRIPTION_MAX_LENGTH = 90;
export const PATH_MAX_LENGTH = 15;

export const matchTypes = ["exact", "phrase", "broad"] as const;

export const keywordSchema = z.object({
  keyword: z.string().trim().min(1),
  matchType: z.enum(matchTypes),
  negatives: z.string().trim().optional(),
});

export const adSchema = z.object({
  headline1: z.string().trim().min(1).max(HEADLINE_MAX_LENGTH),
  headline2: z.string().trim().min(1).max(HEADLINE_MAX_LENGTH),
  headline3: z.string().trim().min(1).max(HEADLINE_MAX_LENGTH),
  description1: z.string().trim().min(1).max(DESCRIPTION_MAX_LENGTH),
  description2: z.string().trim().min(1).max(DESCRIPTION_MAX_LENGTH),
  path1: z.string().trim().max(PATH_MAX_LENGTH).optional(),
  path2: z.string().trim().max(PATH_MAX_LENGTH).optional(),
  phone: z.string().trim().optional(),
});

export const adGroupSchema = z.object({
  name: z.string().trim().min(1),
  keywords: z.array(keywordSchema).min(1),
  ads: z.array(adSchema).min(3, "At least 3 ads per ad group are required"),
});

export const adsCampaignSchema = z.object({
  name: z.string().trim().min(1),
  language: z.enum(["ru", "de", "en"]),
  finalUrl: z.union([z.url(), z.literal("")]).optional(),
  displayPath: z.string().trim().optional(),
  adGroups: z.array(adGroupSchema).min(1),
});

export type KeywordInput = z.infer<typeof keywordSchema>;
export type AdInput = z.infer<typeof adSchema>;
export type AdGroupInput = z.infer<typeof adGroupSchema>;
export type AdsCampaignInput = z.infer<typeof adsCampaignSchema>;

export const generateRequestSchema = z.object({
  projectId: z.string().min(1, "projectId is required"),
});
