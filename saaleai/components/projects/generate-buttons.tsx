"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type GenerateButtonsProps = {
  projectId: string;
  /** Report/Ads generation is locked until the Intelligence Layer is ready. */
  intelligenceReady: boolean;
  credits: {
    balance: number;
    enforceLimit: boolean;
    costs: {
      report: number;
      ads: number;
    };
  };
};

type Status =
  | { state: "idle" }
  | { state: "success"; kind: "report" | "ads" }
  | {
      state: "error";
      message: string | null;
      code?: string;
      balance?: number;
      required?: number;
    };

export function GenerateButtons({
  projectId,
  intelligenceReady,
  credits,
}: GenerateButtonsProps) {
  const t = useTranslations("project");
  const router = useRouter();
  const [pending, setPending] = useState<"report" | "ads" | null>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Elapsed timer while a generation is running — the visible counter
  // reassures the user that the process has not frozen.
  // (The counter is reset in generate(), not here, to avoid a synchronous
  // setState inside the effect.)
  useEffect(() => {
    if (pending === null) return;
    const interval = setInterval(
      () => setElapsedSeconds((seconds) => seconds + 1),
      1000
    );
    return () => clearInterval(interval);
  }, [pending]);
  const reportBlockedByCredits =
    credits.enforceLimit && credits.balance < credits.costs.report;
  const adsBlockedByCredits =
    credits.enforceLimit && credits.balance < credits.costs.ads;

  async function generate(kind: "report" | "ads") {
    setElapsedSeconds(0);
    setPending(kind);
    setStatus({ state: "idle" });

    const endpoint =
      kind === "report" ? "/api/ai/generate-report" : "/api/ai/generate-google-ads";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        let errorState: Extract<Status, { state: "error" }> = {
          state: "error",
          message: null,
        };
        try {
          const data: unknown = await response.json();
          if (data && typeof data === "object") {
            errorState = {
              state: "error",
              message:
                "message" in data && typeof data.message === "string"
                  ? data.message
                  : null,
              code:
                "code" in data && typeof data.code === "string"
                  ? data.code
                  : undefined,
              balance:
                "balance" in data && typeof data.balance === "number"
                  ? data.balance
                  : undefined,
              required:
                "required" in data && typeof data.required === "number"
                  ? data.required
                  : undefined,
            };
          }
        } catch {
          // response body was not JSON — keep the generic message
        }
        setStatus(errorState);
        return;
      }

      setStatus({ state: "success", kind });
      // Refresh server components so the new report/campaign appears
      // without a full page reload
      router.refresh();
    } catch {
      setStatus({ state: "error", message: null });
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="rounded-lg border border-line bg-white px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-400">
          {t("aiCreditBalance")}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-700">
          <span className="text-lg font-bold text-ink-900">{credits.balance}</span>
          <span>
            {t("reportCost", { cost: credits.costs.report })}
          </span>
          <span>
            {t("adsCost", { cost: credits.costs.ads })}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => generate("report")}
          disabled={pending !== null || !intelligenceReady || reportBlockedByCredits}
          className="gap-2"
        >
          {pending === "report" && <Spinner />}
          {pending === "report" ? t("generatingReport") : t("generateReport")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => generate("ads")}
          disabled={pending !== null || !intelligenceReady || adsBlockedByCredits}
          className="gap-2"
        >
          {pending === "ads" && <Spinner />}
          {pending === "ads" ? t("generatingAds") : t("generateAds")}
        </Button>
        {!intelligenceReady && (
          <p className="text-xs text-ink-400">{t("intelligenceRequired")}</p>
        )}
        {intelligenceReady && reportBlockedByCredits && (
          <p className="text-xs text-red-600">
            {t("insufficientCredits", {
              required: credits.costs.report,
              balance: credits.balance,
            })}
          </p>
        )}
      </div>

      {pending !== null && (
        <div
          className="flex items-center gap-2 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2"
          role="status"
          aria-live="polite"
        >
          <Spinner className="text-brand-700" />
          <p className="text-xs text-brand-700">
            {t("generationProgress", { seconds: elapsedSeconds })}
          </p>
        </div>
      )}

      {status.state === "success" && (
        <p className="text-xs font-medium text-brand-700" role="status">
          {status.kind === "report" ? t("reportSuccess") : t("adsSuccess")}
        </p>
      )}

      {status.state === "error" && (
        <p className="text-xs text-red-600" role="alert">
          {t("generationError")}
          {" "}
          {status.code === "INSUFFICIENT_AI_CREDITS" &&
          typeof status.required === "number" &&
          typeof status.balance === "number"
            ? t("insufficientCredits", {
                required: status.required,
                balance: status.balance,
              })
            : status.message
              ? `— ${status.message}`
              : ""}
        </p>
      )}
    </div>
  );
}
