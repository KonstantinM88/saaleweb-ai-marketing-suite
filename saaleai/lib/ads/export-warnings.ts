import type { CampaignQuality } from "@/types/ads";

export type ExportWarningCode = "lowScore" | "limitsExceeded" | "noFinalUrl";

const LOW_SCORE_THRESHOLD = 80;

/**
 * Returns warning codes to show before CSV export.
 * The UI translates them (see `exportWarnings` in messages).
 * Export must still be allowed — these are warnings, not blockers.
 */
export function getExportWarningCodes(
  quality: CampaignQuality
): ExportWarningCode[] {
  const codes: ExportWarningCode[] = [];

  if (quality.score < LOW_SCORE_THRESHOLD) {
    codes.push("lowScore");
  }

  if (
    quality.problems.includes("headlineTooLong") ||
    quality.problems.includes("descriptionTooLong")
  ) {
    codes.push("limitsExceeded");
  }

  if (quality.problems.includes("noFinalUrl")) {
    codes.push("noFinalUrl");
  }

  return codes;
}
