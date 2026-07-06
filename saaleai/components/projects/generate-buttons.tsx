"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type GenerateButtonsProps = {
  projectId: string;
};

export function GenerateButtons({ projectId }: GenerateButtonsProps) {
  const t = useTranslations("project");
  const router = useRouter();
  const [pending, setPending] = useState<"report" | "ads" | null>(null);
  const [error, setError] = useState(false);

  async function generate(kind: "report" | "ads") {
    setPending(kind);
    setError(false);

    const endpoint =
      kind === "report" ? "/api/ai/generate-report" : "/api/ai/generate-google-ads";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }

      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => generate("report")} disabled={pending !== null}>
        {pending === "report" ? t("generatingReport") : t("generateReport")}
      </Button>
      <Button
        variant="secondary"
        onClick={() => generate("ads")}
        disabled={pending !== null}
      >
        {pending === "ads" ? t("generatingAds") : t("generateAds")}
      </Button>
      {error && <p className="text-xs text-red-600">{t("generationError")}</p>}
    </div>
  );
}
