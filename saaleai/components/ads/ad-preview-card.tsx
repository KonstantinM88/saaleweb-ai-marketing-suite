import { useTranslations } from "next-intl";
import type { Ad, LengthStatus } from "@/types/ads";
import {
  HEADLINE_LIMIT,
  DESCRIPTION_LIMIT,
  getHeadlineLengthStatus,
  getDescriptionLengthStatus,
} from "@/lib/ads/google-ads-limits";

type AdPreviewCardProps = {
  ad: Ad;
  /** Display URL shown in the preview, e.g. "example.com/remont" */
  displayUrl: string;
};

const statusStyles: Record<LengthStatus, string> = {
  ok: "text-ink-400",
  warning: "text-amber-600",
  error: "text-red-600 font-semibold",
};

function LengthCheck({
  label,
  value,
  limit,
  status,
}: {
  label: string;
  value: string;
  limit: number;
  status: LengthStatus;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 text-[11px] ${statusStyles[status]}`}>
      <span>{label}</span>
      <span className="font-mono">
        {value.length}/{limit}
        {status === "error" ? " ERROR" : ""}
      </span>
    </div>
  );
}

export function AdPreviewCard({ ad, displayUrl }: AdPreviewCardProps) {
  const t = useTranslations("adsViewer");

  const headlines = [ad.headline1, ad.headline2, ad.headline3];
  const hasError =
    headlines.some((headline) => getHeadlineLengthStatus(headline) === "error") ||
    [ad.description1, ad.description2].some(
      (description) => getDescriptionLengthStatus(description) === "error"
    );

  return (
    <div
      className={`rounded-lg border bg-white p-4 ${
        hasError ? "border-red-300" : "border-line"
      }`}
    >
      {/* Google Search preview */}
      <div className="rounded-md bg-surface p-3">
        <p className="text-[11px] text-ink-600">
          <span className="font-semibold text-ink-900">{t("adLabel")}</span>
          {" · "}
          <span>{displayUrl}</span>
        </p>
        <p className="mt-1 text-[15px] leading-snug text-[#1a0dab]">
          {headlines.filter(Boolean).join(" | ")}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-600">
          {ad.description1} {ad.description2}
        </p>
        {ad.phone && <p className="mt-1 text-[11px] text-ink-400">{ad.phone}</p>}
      </div>

      {/* Technical limit checks */}
      <div className="mt-3 grid gap-1 border-t border-line pt-3">
        {headlines.map((headline, index) => (
          <LengthCheck
            key={`h${index + 1}`}
            label={`Headline ${index + 1}`}
            value={headline}
            limit={HEADLINE_LIMIT}
            status={getHeadlineLengthStatus(headline)}
          />
        ))}
        <LengthCheck
          label="Description 1"
          value={ad.description1}
          limit={DESCRIPTION_LIMIT}
          status={getDescriptionLengthStatus(ad.description1)}
        />
        <LengthCheck
          label="Description 2"
          value={ad.description2}
          limit={DESCRIPTION_LIMIT}
          status={getDescriptionLengthStatus(ad.description2)}
        />
      </div>
    </div>
  );
}
