import type { LengthStatus } from "@/types/ads";

export const HEADLINE_LIMIT = 30;
export const DESCRIPTION_LIMIT = 90;

/** How close to the limit (in characters) counts as a warning. */
const WARNING_MARGIN = 3;

export function checkHeadlineLength(value: string): boolean {
  return value.length <= HEADLINE_LIMIT;
}

export function checkDescriptionLength(value: string): boolean {
  return value.length <= DESCRIPTION_LIMIT;
}

function getLengthStatus(value: string, limit: number): LengthStatus {
  if (value.length > limit) return "error";
  if (value.length > limit - WARNING_MARGIN) return "warning";
  return "ok";
}

export function getHeadlineLengthStatus(value: string): LengthStatus {
  return getLengthStatus(value, HEADLINE_LIMIT);
}

export function getDescriptionLengthStatus(value: string): LengthStatus {
  return getLengthStatus(value, DESCRIPTION_LIMIT);
}
