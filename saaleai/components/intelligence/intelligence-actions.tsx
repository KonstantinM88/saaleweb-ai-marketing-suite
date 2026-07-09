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
  hasCompetitorAnalysis: boolean;
  hasGeneratedIntelligence: boolean;
  hasPerformance: boolean;
};

type StepKey = "scan" | "analyze" | "competitors" | "generate" | "pagespeed";

const ENDPOINTS: Record<StepKey, string> = {
  scan: "/api/intelligence/scan-website",
  analyze: "/api/intelligence/analyze-website",
  competitors: "/api/intelligence/analyze-competitors",
  generate: "/api/intelligence/generate",
  pagespeed: "/api/intelligence/pagespeed",
};

/** Safety guard for the chunked-crawl loop. */
const MAX_SCAN_CHUNKS = 100;

type ScanProgress = {
  done: boolean;
  pagesDone: number;
  queued: number;
};

type CompetitorProgress = {
  done: boolean;
  competitorsDone: number;
  competitorsTotal: number;
  currentName: string | null;
  currentPages: number;
  currentQueued: number;
};

function readCompetitorProgress(data: unknown): CompetitorProgress | null {
  if (!data || typeof data !== "object" || !("progress" in data)) return null;
  const progress = (data as { progress: unknown }).progress;
  if (!progress || typeof progress !== "object") return null;
  const record = progress as Record<string, unknown>;
  const current =
    record.current && typeof record.current === "object"
      ? (record.current as Record<string, unknown>)
      : null;
  return {
    done: record.done === true,
    competitorsDone:
      typeof record.competitorsDone === "number" ? record.competitorsDone : 0,
    competitorsTotal:
      typeof record.competitorsTotal === "number" ? record.competitorsTotal : 0,
    currentName:
      current && typeof current.name === "string" ? current.name : null,
    currentPages:
      current && typeof current.pagesDone === "number" ? current.pagesDone : 0,
    currentQueued:
      current && typeof current.queued === "number" ? current.queued : 0,
  };
}

function readScanProgress(data: unknown): ScanProgress | null {
  if (!data || typeof data !== "object" || !("progress" in data)) return null;
  const progress = (data as { progress: unknown }).progress;
  if (!progress || typeof progress !== "object") return null;
  const record = progress as Record<string, unknown>;
  return {
    done: record.done === true,
    pagesDone: typeof record.pagesDone === "number" ? record.pagesDone : 0,
    queued: typeof record.queued === "number" ? record.queued : 0,
  };
}

export function IntelligenceActions({
  projectId,
  hasWebsite,
  hasSnapshot,
  hasFindings,
  hasCompetitors,
  hasCompetitorAnalysis,
  hasGeneratedIntelligence,
  hasPerformance,
}: IntelligenceActionsProps) {
  const t = useTranslations("intelligence");
  const router = useRouter();
  const [pending, setPending] = useState<StepKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<StepKey | null>(null);
  const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null);
  const [competitorProgress, setCompetitorProgress] =
    useState<CompetitorProgress | null>(null);

  async function run(step: StepKey) {
    setPending(step);
    setError(null);
    setDone(null);
    setScanProgress(null);
    setCompetitorProgress(null);

    try {
      // Scan Website is a resumable chunked crawl: the endpoint returns
      // 202 + progress until the queue is drained, then 201 + done.
      // We keep calling it and show live progress between chunks.
      if (step === "scan") {
        for (let chunk = 0; chunk < MAX_SCAN_CHUNKS; chunk += 1) {
          const response = await fetch(ENDPOINTS.scan, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId }),
          });

          if (!response.ok && response.status !== 202) {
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

          const data: unknown = await response.json().catch(() => null);
          const progress = readScanProgress(data);
          setScanProgress(progress);

          if (!progress || progress.done) {
            setDone("scan");
            router.refresh();
            return;
          }
        }

        // MAX_SCAN_CHUNKS reached — extremely large site
        setError(t("scanTooLarge"));
        return;
      }

      // Analyze Competitors is chunked too: restart=true on the first
      // call re-crawls everything, then we keep calling until done.
      if (step === "competitors") {
        for (let chunk = 0; chunk < MAX_SCAN_CHUNKS; chunk += 1) {
          const response = await fetch(ENDPOINTS.competitors, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId, restart: chunk === 0 }),
          });

          if (!response.ok && response.status !== 202) {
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

          const data: unknown = await response.json().catch(() => null);
          const progress = readCompetitorProgress(data);
          setCompetitorProgress(progress);

          if (!progress || progress.done) {
            setDone("competitors");
            router.refresh();
            return;
          }
        }

        setError(t("scanTooLarge"));
        return;
      }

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
            "code" in data &&
            data.code === "PAGESPEED_UNAVAILABLE" &&
            step === "pagespeed"
          ) {
            message = t("pageSpeedUnavailable");
          } else if (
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
      completed: hasCompetitorAnalysis,
      hint: hasCompetitors ? undefined : t("addCompetitorsHint"),
    },
    {
      key: "generate",
      label: t("generateIntelligence"),
      pendingLabel: t("generating"),
      enabled: !hasWebsite || hasFindings,
      completed: hasGeneratedIntelligence,
      hint: !hasWebsite || hasFindings ? undefined : t("analyzeFirstHint"),
    },
    {
      key: "pagespeed",
      label: t("pageSpeed"),
      pendingLabel: t("pageSpeedRunning"),
      enabled: hasWebsite,
      completed: hasPerformance,
      hint: hasWebsite ? undefined : t("noWebsiteHint"),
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

      {pending === "scan" && scanProgress && (
        <p className="text-xs text-brand-700" role="status" aria-live="polite">
          {t("scanProgress", {
            pages: scanProgress.pagesDone,
            queued: scanProgress.queued,
          })}
        </p>
      )}
      {pending === "competitors" && competitorProgress && (
        <p className="text-xs text-brand-700" role="status" aria-live="polite">
          {t("competitorsProgress", {
            done: competitorProgress.competitorsDone,
            total: competitorProgress.competitorsTotal,
            name: competitorProgress.currentName ?? "…",
            pages: competitorProgress.currentPages,
          })}
        </p>
      )}
      {pending === "pagespeed" && (
        <p className="text-xs text-brand-700" role="status">
          {t("pageSpeedHint")}
        </p>
      )}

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
