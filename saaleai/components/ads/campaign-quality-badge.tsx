import { useTranslations } from "next-intl";
import { getQualityColor } from "@/lib/ads/campaign-quality";

type CampaignQualityBadgeProps = {
  score: number;
};

const colorStyles = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  yellow: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
} as const;

export function CampaignQualityBadge({ score }: CampaignQualityBadgeProps) {
  const t = useTranslations("quality");
  const color = getQualityColor(score);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${colorStyles[color]}`}
    >
      {t("label")}: {score}/100
    </span>
  );
}
