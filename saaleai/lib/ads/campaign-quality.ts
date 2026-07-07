import type { CampaignQuality, CampaignWithRelations } from "@/types/ads";
import {
  checkHeadlineLength,
  checkDescriptionLength,
} from "@/lib/ads/google-ads-limits";

/**
 * Problems and warnings are returned as stable string codes so the UI
 * can translate them via next-intl (see the `quality` section in messages).
 */

const MIN_KEYWORDS_PER_GROUP = 5;
const MIN_ADS_PER_GROUP = 2;

const PROBLEM_PENALTY = 20;
const WARNING_PENALTY = 7;

/** Simple multilingual CTA heuristic for ru / de / en ad copy. */
const CTA_PATTERN =
  /(!|звоните|закажите|запишитесь|получите|оставьте заявку|узнайте|jetzt|anrufen|buchen|anfordern|sichern|kontaktieren|call|book|get a|order|request|contact|sign up)/i;

type QualityOptions = {
  /** Project city — if set, ads are expected to mention it. */
  city?: string | null;
  /** Project market language — keywords are expected to match it. */
  marketLanguage?: string | null;
};

const CYRILLIC = /[а-яё]/i;
const LATIN = /[a-z]/i;

function keywordScript(keyword: string): "cyrillic" | "latin" | "none" {
  if (CYRILLIC.test(keyword)) return "cyrillic";
  if (LATIN.test(keyword)) return "latin";
  return "none";
}

export function calculateCampaignQualityScore(
  campaign: CampaignWithRelations,
  options: QualityOptions = {}
): CampaignQuality {
  const problems: string[] = [];
  const warnings: string[] = [];

  // 1. At least one ad group
  if (campaign.adGroups.length === 0) {
    problems.push("noAdGroups");
  }

  // 2. At least 5 keywords in every group
  if (
    campaign.adGroups.some(
      (group) => group.keywords.length < MIN_KEYWORDS_PER_GROUP
    )
  ) {
    warnings.push("fewKeywords");
  }

  // 3. At least 2 ads in every group
  if (campaign.adGroups.some((group) => group.ads.length < MIN_ADS_PER_GROUP)) {
    problems.push("fewAds");
  }

  const allAds = campaign.adGroups.flatMap((group) => group.ads);

  // 4. Headline limit
  if (
    allAds.some(
      (ad) =>
        !checkHeadlineLength(ad.headline1) ||
        !checkHeadlineLength(ad.headline2) ||
        !checkHeadlineLength(ad.headline3)
    )
  ) {
    problems.push("headlineTooLong");
  }

  // 5. Description limit
  if (
    allAds.some(
      (ad) =>
        !checkDescriptionLength(ad.description1) ||
        !checkDescriptionLength(ad.description2)
    )
  ) {
    problems.push("descriptionTooLong");
  }

  // 6. Final URL present
  if (!campaign.finalUrl) {
    problems.push("noFinalUrl");
  }

  // 7. City mentioned in ads when the project has one
  const city = options.city?.trim();
  if (city && allAds.length > 0) {
    const cityLower = city.toLowerCase();
    const mentionsCity = allAds.some((ad) =>
      [ad.headline1, ad.headline2, ad.headline3, ad.description1, ad.description2]
        .join(" ")
        .toLowerCase()
        .includes(cityLower)
    );
    if (!mentionsCity) {
      warnings.push("noCity");
    }
  }

  // 8. Keywords match the market language / no mixed languages in a group
  const marketLanguage = options.marketLanguage?.trim().toLowerCase();
  if (marketLanguage) {
    let hasWrongLanguage = false;
    let hasMixedGroup = false;

    for (const group of campaign.adGroups) {
      const scripts = new Set(
        group.keywords
          .map((keyword) => keywordScript(keyword.keyword))
          .filter((script) => script !== "none")
      );

      if (scripts.size > 1) {
        hasMixedGroup = true;
      }

      if (
        (marketLanguage === "de" || marketLanguage === "en") &&
        scripts.has("cyrillic")
      ) {
        hasWrongLanguage = true;
      }

      if (marketLanguage === "ru" && scripts.has("latin") && !scripts.has("cyrillic")) {
        hasWrongLanguage = true;
      }
    }

    if (hasWrongLanguage) {
      warnings.push("wrongMarketLanguage");
    }
    if (hasMixedGroup) {
      warnings.push("mixedLanguages");
    }
  }

  // 9. CTA present in descriptions
  if (
    allAds.length > 0 &&
    !allAds.some(
      (ad) => CTA_PATTERN.test(ad.description1) || CTA_PATTERN.test(ad.description2)
    )
  ) {
    warnings.push("noCta");
  }

  const score = Math.max(
    0,
    Math.min(
      100,
      100 - problems.length * PROBLEM_PENALTY - warnings.length * WARNING_PENALTY
    )
  );

  return { score, problems, warnings };
}

export function getQualityColor(score: number): "green" | "yellow" | "red" {
  if (score >= 90) return "green";
  if (score >= 70) return "yellow";
  return "red";
}
