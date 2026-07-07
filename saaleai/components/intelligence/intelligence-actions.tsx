"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type IntelligenceActionsProps = {
  projectId: string;
  hasWebsite: boolean;
  hasSnapshot: boolean;
  hasFindings: boolean;
  hasCompetitors: boolean;
};

type StepKey = "scan" | "analyze" | "competitors" | "generate";

const ENDPOINTS: Record<StepKey, string> = {
  scan: "/api/intelligence/scan-website",
  analyze: "/api/intelligence/analyze-website",
  competitors: "/api/intelligence/analyze-competitors",
  generate: "/api/intelligence/generate",
};

export function IntelligenceActions({
  projectId,
  hasWebsite,
  hasSnapshot,
  hasFindings,
  hasCompetitors,
}: IntelligenceActionsProps) {
  const t = useTranslations("intelligence");
  const router = useRouter();
  const [pending, setPending] = useState<StepKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<StepKey | null>(null);

  async function run(step: StepKey) {
    setPending(step);
    setError(null);
    setDone(null);

    try {
      const response = await fetch(ENDPOINTS[step], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        let message: string | null = null;
        try {
          const data: unknown = await response.json();
          if (
            data &&
            typeof data === "object" &&
            "message" in data &&
            typeof data.message === "string"
          ) {
            message = data.message;
          }
        } catch {
          // non-JSON error body
        }
        setError(message ?? t("stepFailed"));
        return;
      }

      setDone(step);
      router.refresh();
    } catch {
      setError(t("stepFailed"));
    } finally {
      setPending(null);
    }
  }

  const steps: {
    key: StepKey;
    label: string;
    pendingLabel: string;
    enabled: boolean;
    completed: boolean;
    hint?: string;
  }[] = [
    {
      key: "scan",
      label: t("scanWebsite"),
      pendingLabel: t("scanning"),
      enabled: hasWebsite,
      completed: hasSnapshot,
      hint: hasWebsite ? undefined : t("noWebsiteHint"),
    },
    {
      key: "analyze",
      label: t("analyzeWebsite"),
      pendingLabel: t("analyzing"),
      enabled: hasSnapshot,
      completed: hasFindings,
      hint: hasSnapshot ? undefined : t("scanFirstHint"),
    },
    {
      key: "competitors",
      label: t("analyzeCompetitors"),
      pendingLabel: t("analyzingCompetitors"),
      enabled: hasCompetitors,
      completed: false,
      hint: hasCompetitors ? undefined : t("addCompetitorsHint"),
    },
    {
      key: "generate",
      label: t("generateIntelligence"),
      pendingLabel: t("generating"),
      enabled: !hasWebsite || hasFindings,
      completed: false,
      hint: !hasWebsite || hasFindings ? undefined : t("analyzeFirstHint"),
    },
  ];

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((step, index) => (
          <div key={step.key} className="flex items-center gap-2">
            <Button
              variant={step.completed ? "secondary" : "primary"}
              size="sm"
              onClick={() => run(step.key)}
              disabled={pending !== null || !step.enabled}
              title={step.hint}
              className="gap-1.5"
            >
              {pending === step.key && <Spinner />}
              {step.completed ? "✓ " : ""}
              {pending === step.key ? step.pendingLabel : step.label}
            </Button>
            {index < steps.length - 1 && (
              <span className="text-ink-400">→</span>
            )}
          </div>
        ))}
      </div>

      {done && (
        <p className="text-xs font-medium text-brand-700" role="status">
          {t("stepDone")}
        </p>
      )}
      {error && (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
