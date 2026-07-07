import { useTranslations } from "next-intl";

type ReportQualityBadgeProps = {
  score: number;
};

function getColor(score: number): "green" | "yellow" | "red" {
  if (score >= 90) return "green";
  if (score >= 70) return "yellow";
  return "red";
}

const colorStyles = {
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  yellow: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
} as const;

export function ReportQualityBadge({ score }: ReportQualityBadgeProps) {
  const t = useTranslations("reports");

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${colorStyles[getColor(score)]}`}
    >
      {t("quality")}: {score}/100
    </span>
  );
}
