import type { Project } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { FindingInput } from "@/lib/intelligence/website/types";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue | undefined };

/**
 * PageSpeed Insights / Core Web Vitals audit.
 *
 * Calls the public PSI API (works without a key at low quota;
 * PAGESPEED_API_KEY raises the quota). The response parser is a pure
 * function so it is unit-testable without network access.
 *
 * Results:
 * - findings in the new PERFORMANCE category (owned by this module —
 *   Analyze Website does not touch them);
 * - metrics stored as IntelligenceResult kind "performance" for the UI
 *   and the report context.
 */

const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const PSI_TIMEOUT_MS = 55_000;

export class PageSpeedUnavailableError extends Error {
  status: number;
  details?: string;

  constructor(message: string, status: number, details?: string) {
    super(message);
    this.name = "PageSpeedUnavailableError";
    this.status = status;
    this.details = details;
  }
}

export type CoreWebVitals = {
  performanceScore: number | null;
  lcpMs: number | null;
  cls: number | null;
  inpMs: number | null;
  tbtMs: number | null;
  fcpMs: number | null;
  source: "field" | "lab" | "mixed";
  strategy: "mobile" | "desktop";
  fetchedAt: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parsePageSpeedErrorMessage(body: string): string | null {
  try {
    const parsed: unknown = JSON.parse(body);
    const root = asRecord(parsed);
    const error = asRecord(root.error);
    const message = error.message;
    return typeof message === "string" ? message : null;
  } catch {
    return null;
  }
}

function isDocumentRequestFailure(message: string): boolean {
  return (
    message.includes("FAILED_DOCUMENT_REQUEST") ||
    message.includes("Lighthouse was unable to reliably load the page")
  );
}

/** Pure parser over the raw PSI JSON response. */
export function parsePageSpeedResponse(
  json: unknown,
  strategy: "mobile" | "desktop"
): CoreWebVitals {
  const root = asRecord(json);
  const lighthouse = asRecord(root.lighthouseResult);
  const categories = asRecord(lighthouse.categories);
  const performance = asRecord(categories.performance);
  const audits = asRecord(lighthouse.audits);
  const loadingExperience = asRecord(root.loadingExperience);
  const fieldMetrics = asRecord(loadingExperience.metrics);

  const score = numberOrNull(performance.score);

  // Field data (real users, CrUX) — preferred when present
  const fieldLcp = numberOrNull(
    asRecord(fieldMetrics.LARGEST_CONTENTFUL_PAINT_MS).percentile
  );
  const fieldClsRaw = numberOrNull(
    asRecord(fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE).percentile
  );
  const fieldInp = numberOrNull(
    asRecord(fieldMetrics.INTERACTION_TO_NEXT_PAINT).percentile
  );

  // Lab data (Lighthouse)
  const labLcp = numberOrNull(
    asRecord(audits["largest-contentful-paint"]).numericValue
  );
  const labCls = numberOrNull(
    asRecord(audits["cumulative-layout-shift"]).numericValue
  );
  const labTbt = numberOrNull(
    asRecord(audits["total-blocking-time"]).numericValue
  );
  const labFcp = numberOrNull(
    asRecord(audits["first-contentful-paint"]).numericValue
  );

  const hasField = fieldLcp !== null || fieldClsRaw !== null || fieldInp !== null;
  const hasLab = labLcp !== null || labCls !== null;

  return {
    performanceScore: score === null ? null : Math.round(score * 100),
    lcpMs: fieldLcp ?? labLcp,
    // CrUX CLS percentile arrives multiplied by 100
    cls: fieldClsRaw !== null ? fieldClsRaw / 100 : labCls,
    inpMs: fieldInp,
    tbtMs: labTbt,
    fcpMs: labFcp,
    source: hasField && hasLab ? "mixed" : hasField ? "field" : "lab",
    strategy,
    fetchedAt: new Date().toISOString(),
  };
}

/** Threshold-based findings from Core Web Vitals. Pure and unit-testable. */
export function buildPerformanceFindings(vitals: CoreWebVitals): FindingInput[] {
  const findings: FindingInput[] = [];

  if (vitals.performanceScore !== null) {
    if (vitals.performanceScore < 50) {
      findings.push({
        category: "PERFORMANCE",
        severity: "HIGH",
        title: `PageSpeed Performance: ${vitals.performanceScore}/100 (mobile)`,
        description:
          "Lighthouse-оценка производительности в красной зоне (<50).",
        recommendation:
          "Оптимизировать изображения (WebP, размеры), включить кэширование и сжатие, сократить блокирующие скрипты — медленный сайт удорожает клики и снижает конверсию.",
      });
    } else if (vitals.performanceScore < 90) {
      findings.push({
        category: "PERFORMANCE",
        severity: "MEDIUM",
        title: `PageSpeed Performance: ${vitals.performanceScore}/100 (mobile)`,
        description: "Lighthouse-оценка производительности в жёлтой зоне (50–89).",
        recommendation:
          "Пройтись по рекомендациям Lighthouse: изображения, шрифты, неиспользуемый JS/CSS.",
      });
    }
  }

  if (vitals.lcpMs !== null) {
    if (vitals.lcpMs > 4000) {
      findings.push({
        category: "PERFORMANCE",
        severity: "HIGH",
        title: `LCP ${(vitals.lcpMs / 1000).toFixed(1)} c — плохо`,
        description: `Largest Contentful Paint ${Math.round(vitals.lcpMs)} мс (порог «хорошо» — 2500 мс).`,
        recommendation:
          "Оптимизировать главное изображение первого экрана (размер, preload, WebP/AVIF) и время ответа сервера (TTFB).",
      });
    } else if (vitals.lcpMs > 2500) {
      findings.push({
        category: "PERFORMANCE",
        severity: "MEDIUM",
        title: `LCP ${(vitals.lcpMs / 1000).toFixed(1)} c — требует улучшения`,
        description: `Largest Contentful Paint ${Math.round(vitals.lcpMs)} мс (порог «хорошо» — 2500 мс).`,
        recommendation: "Preload hero-изображения, сжать его и проверить TTFB.",
      });
    }
  }

  if (vitals.cls !== null) {
    if (vitals.cls > 0.25) {
      findings.push({
        category: "PERFORMANCE",
        severity: "HIGH",
        title: `CLS ${vitals.cls.toFixed(2)} — плохо`,
        description: `Cumulative Layout Shift ${vitals.cls.toFixed(2)} (порог «хорошо» — 0.1).`,
        recommendation:
          "Задать размеры изображениям/рекламным блокам, резервировать место под шрифты и виджеты.",
      });
    } else if (vitals.cls > 0.1) {
      findings.push({
        category: "PERFORMANCE",
        severity: "MEDIUM",
        title: `CLS ${vitals.cls.toFixed(2)} — требует улучшения`,
        description: `Cumulative Layout Shift ${vitals.cls.toFixed(2)} (порог «хорошо» — 0.1).`,
        recommendation: "Задать width/height изображениям и контейнерам виджетов.",
      });
    }
  }

  if (vitals.inpMs !== null) {
    if (vitals.inpMs > 500) {
      findings.push({
        category: "PERFORMANCE",
        severity: "HIGH",
        title: `INP ${Math.round(vitals.inpMs)} мс — плохо`,
        description: `Interaction to Next Paint ${Math.round(vitals.inpMs)} мс (порог «хорошо» — 200 мс).`,
        recommendation:
          "Сократить тяжёлый JavaScript на главном потоке, отложить неважные скрипты.",
      });
    } else if (vitals.inpMs > 200) {
      findings.push({
        category: "PERFORMANCE",
        severity: "MEDIUM",
        title: `INP ${Math.round(vitals.inpMs)} мс — требует улучшения`,
        description: `Interaction to Next Paint ${Math.round(vitals.inpMs)} мс (порог «хорошо» — 200 мс).`,
        recommendation: "Разбить длинные задачи JS, отложить сторонние скрипты.",
      });
    }
  } else if (vitals.tbtMs !== null && vitals.tbtMs > 600) {
    // No field INP (low-traffic site) — fall back to lab TBT as a proxy
    findings.push({
      category: "PERFORMANCE",
      severity: "MEDIUM",
      title: `TBT ${Math.round(vitals.tbtMs)} мс — высокая блокировка`,
      description: `Total Blocking Time ${Math.round(vitals.tbtMs)} мс (лабораторная метрика; полевые данные INP недоступны).`,
      recommendation: "Сократить и отложить JavaScript на главном потоке.",
    });
  }

  return findings;
}

/** Fetches PSI for a URL. Throws with a readable message on failure. */
export async function fetchPageSpeed(
  url: string,
  strategy: "mobile" | "desktop" = "mobile"
): Promise<CoreWebVitals> {
  const params = new URLSearchParams({
    url,
    strategy,
    category: "performance",
  });
  const apiKey = process.env.PAGESPEED_API_KEY;
  if (apiKey) params.set("key", apiKey);

  const response = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
    signal: AbortSignal.timeout(PSI_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    const apiMessage = parsePageSpeedErrorMessage(body);
    const details = apiMessage ?? body.slice(0, 300);

    if (response.status === 400 && apiMessage && isDocumentRequestFailure(apiMessage)) {
      throw new PageSpeedUnavailableError(
        "Google PageSpeed could not reliably load this URL. Check that the website is public, reachable from Google, not blocked by robots/firewall, and returns a normal 200 page.",
        response.status,
        details
      );
    }

    throw new Error(
      `PageSpeed API returned HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`
    );
  }

  const json: unknown = await response.json();
  return parsePageSpeedResponse(json, strategy);
}

/**
 * Runs the PSI audit for a project: replaces PERFORMANCE findings and
 * upserts the "performance" IntelligenceResult with the raw metrics.
 */
export async function runPageSpeedAudit(project: Project) {
  if (!project.website) {
    throw new Error("Project has no website URL");
  }

  const vitals = await fetchPageSpeed(project.website, "mobile");
  const findings = buildPerformanceFindings(vitals);

  await prisma.$transaction([
    prisma.auditFinding.deleteMany({
      where: { projectId: project.id, category: "PERFORMANCE" },
    }),
    prisma.auditFinding.createMany({
      data: findings.map((finding) => ({ projectId: project.id, ...finding })),
    }),
    prisma.intelligenceResult.upsert({
      where: {
        projectId_kind: { projectId: project.id, kind: "performance" },
      },
      create: {
        projectId: project.id,
        kind: "performance",
        data: vitals as unknown as JsonObject,
      },
      update: { data: vitals as unknown as JsonObject },
    }),
  ]);

  return { vitals, findings };
}
