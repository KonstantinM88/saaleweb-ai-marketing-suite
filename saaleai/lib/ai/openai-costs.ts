type CostStatus = "ready" | "missing_key" | "error";

type OpenAICostAmount = {
  value?: unknown;
  currency?: unknown;
};

type OpenAICostResult = {
  amount?: OpenAICostAmount;
};

type OpenAICostBucket = {
  start_time?: unknown;
  results?: OpenAICostResult[];
};

type OpenAICostsResponse = {
  data?: OpenAICostBucket[];
};

export type OpenAICostSummary = {
  status: CostStatus;
  currency: string;
  monthToDate: number | null;
  last7Days: number | null;
  today: number | null;
  monthlyBudget: number | null;
  estimatedRemaining: number | null;
  lastUpdatedAt: string | null;
  error: string | null;
};

function readPositiveNumber(name: string): number | null {
  const raw = process.env[name];
  if (!raw) return null;

  const value = Number.parseFloat(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function readPositiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function readCsv(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function utcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
}

function unixSeconds(date: Date) {
  return Math.floor(date.getTime() / 1000);
}

function sumBucket(bucket: OpenAICostBucket) {
  return (bucket.results ?? []).reduce((sum, result) => {
    const value = result.amount?.value;
    return typeof value === "number" && Number.isFinite(value)
      ? sum + value
      : sum;
  }, 0);
}

function readCurrency(buckets: OpenAICostBucket[]) {
  for (const bucket of buckets) {
    for (const result of bucket.results ?? []) {
      const currency = result.amount?.currency;
      if (typeof currency === "string" && currency.length > 0) {
        return currency.toLowerCase();
      }
    }
  }

  return "usd";
}

function emptySummary(status: CostStatus, error: string | null): OpenAICostSummary {
  const monthlyBudget = readPositiveNumber("OPENAI_MONTHLY_BUDGET_USD");

  return {
    status,
    currency: "usd",
    monthToDate: null,
    last7Days: null,
    today: null,
    monthlyBudget,
    estimatedRemaining: null,
    lastUpdatedAt: null,
    error,
  };
}

export async function getOpenAICostSummary(): Promise<OpenAICostSummary> {
  const adminKey = process.env.OPENAI_ADMIN_KEY;
  if (!adminKey) {
    return emptySummary("missing_key", null);
  }

  const now = new Date();
  const monthStart = utcDate(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const todayStart = utcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const last7DaysStart = utcDate(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - 6
  );
  const queryStart =
    monthStart.getTime() < last7DaysStart.getTime() ? monthStart : last7DaysStart;
  const bucketLimit = Math.min(
    Math.ceil((now.getTime() - queryStart.getTime()) / 86_400_000) + 1,
    180
  );

  const params = new URLSearchParams({
    start_time: String(unixSeconds(queryStart)),
    end_time: String(unixSeconds(now)),
    bucket_width: "1d",
    limit: String(bucketLimit),
  });

  for (const projectId of readCsv("OPENAI_COST_PROJECT_IDS")) {
    params.append("project_ids", projectId);
  }

  try {
    const response = await fetch(
      `https://api.openai.com/v1/organization/costs?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${adminKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(
          readPositiveInteger("OPENAI_COSTS_TIMEOUT_MS", 4_000)
        ),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return emptySummary("error", `OpenAI Costs API returned ${response.status}`);
    }

    const data = (await response.json()) as OpenAICostsResponse;
    const buckets = data.data ?? [];
    const monthlyBudget = readPositiveNumber("OPENAI_MONTHLY_BUDGET_USD");
    const currency = readCurrency(buckets);

    const monthToDate = buckets.reduce((sum, bucket) => {
      return typeof bucket.start_time === "number" &&
        bucket.start_time >= unixSeconds(monthStart)
        ? sum + sumBucket(bucket)
        : sum;
    }, 0);

    const last7Days = buckets.reduce((sum, bucket) => {
      return typeof bucket.start_time === "number" &&
        bucket.start_time >= unixSeconds(last7DaysStart)
        ? sum + sumBucket(bucket)
        : sum;
    }, 0);

    const today = buckets.reduce((sum, bucket) => {
      return typeof bucket.start_time === "number" &&
        bucket.start_time >= unixSeconds(todayStart)
        ? sum + sumBucket(bucket)
        : sum;
    }, 0);

    return {
      status: "ready",
      currency,
      monthToDate,
      last7Days,
      today,
      monthlyBudget,
      estimatedRemaining:
        currency === "usd" && monthlyBudget !== null
          ? monthlyBudget - monthToDate
          : null,
      lastUpdatedAt: now.toISOString(),
      error: null,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "OpenAI Costs API request failed";
    return emptySummary("error", message);
  }
}
