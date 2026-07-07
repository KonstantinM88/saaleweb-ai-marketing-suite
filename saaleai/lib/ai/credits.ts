import { prisma } from "@/lib/prisma";

const INITIAL_GRANT_ID = "initial-ai-credit-grant";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
type JsonObject = { [key: string]: JsonValue | undefined };

export type AiCreditOperation = "report" | "ads";

export type AiCreditCosts = Record<AiCreditOperation, number>;

export type AiCreditSummary = {
  balance: number;
  granted: number;
  spent: number;
  costs: AiCreditCosts;
  enforceLimit: boolean;
};

export type AiCreditAvailability = AiCreditSummary & {
  operation: AiCreditOperation;
  required: number;
  allowed: boolean;
};

export class InsufficientAiCreditsError extends Error {
  constructor(
    public readonly balance: number,
    public readonly required: number
  ) {
    super(`Not enough AI credits. Required: ${required}, available: ${balance}.`);
    this.name = "InsufficientAiCreditsError";
  }
}

function readNonNegativeInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function getAiCreditCosts(): AiCreditCosts {
  return {
    report: readNonNegativeInt("AI_CREDITS_REPORT_COST", 5),
    ads: readNonNegativeInt("AI_CREDITS_ADS_COST", 20),
  };
}

export function isAiCreditLimitEnforced(): boolean {
  return process.env.AI_CREDITS_ENFORCE_LIMIT === "true";
}

function getInitialBalance(): number {
  return readNonNegativeInt("AI_CREDITS_INITIAL_BALANCE", 100);
}

async function ensureInitialCreditGrant() {
  const transactionsCount = await prisma.aiCreditTransaction.count();

  if (transactionsCount > 0) return;

  const initialBalance = getInitialBalance();
  if (initialBalance <= 0) return;

  try {
    await prisma.aiCreditTransaction.create({
      data: {
        id: INITIAL_GRANT_ID,
        amount: initialBalance,
        balanceAfter: initialBalance,
        type: "grant",
        reason: "initial_balance",
        metadata: {
          source: "AI_CREDITS_INITIAL_BALANCE",
        },
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return;
    }

    throw error;
  }
}

async function getCurrentBalance() {
  const aggregate = await prisma.aiCreditTransaction.aggregate({
    _sum: { amount: true },
  });

  return aggregate._sum.amount ?? 0;
}

export async function getAiCreditSummary(): Promise<AiCreditSummary> {
  await ensureInitialCreditGrant();

  const [balance, grantedAggregate, spentAggregate] = await Promise.all([
    getCurrentBalance(),
    prisma.aiCreditTransaction.aggregate({
      where: { amount: { gt: 0 } },
      _sum: { amount: true },
    }),
    prisma.aiCreditTransaction.aggregate({
      where: { amount: { lt: 0 } },
      _sum: { amount: true },
    }),
  ]);

  return {
    balance,
    granted: grantedAggregate._sum.amount ?? 0,
    spent: Math.abs(spentAggregate._sum.amount ?? 0),
    costs: getAiCreditCosts(),
    enforceLimit: isAiCreditLimitEnforced(),
  };
}

export async function getAiCreditAvailability(
  operation: AiCreditOperation
): Promise<AiCreditAvailability> {
  const summary = await getAiCreditSummary();
  const required = summary.costs[operation];

  return {
    ...summary,
    operation,
    required,
    allowed: !summary.enforceLimit || summary.balance >= required,
  };
}

export async function chargeAiCredits(
  operation: AiCreditOperation,
  projectId?: string,
  metadata?: JsonObject
): Promise<AiCreditSummary> {
  const costs = getAiCreditCosts();
  const required = costs[operation];
  const enforceLimit = isAiCreditLimitEnforced();

  if (required <= 0) {
    return getAiCreditSummary();
  }

  await ensureInitialCreditGrant();

  const balanceAfter = await prisma.$transaction(async (tx) => {
    const aggregate = await tx.aiCreditTransaction.aggregate({
      _sum: { amount: true },
    });
    const balance = aggregate._sum.amount ?? 0;

    if (enforceLimit && balance < required) {
      throw new InsufficientAiCreditsError(balance, required);
    }

    const nextBalance = balance - required;

    await tx.aiCreditTransaction.create({
      data: {
        amount: -required,
        balanceAfter: nextBalance,
        type: "usage",
        reason: operation === "report" ? "marketing_report" : "google_ads_campaign",
        projectId,
        metadata,
      },
    });

    return nextBalance;
  });

  const summary = await getAiCreditSummary();
  return {
    ...summary,
    balance: balanceAfter,
    spent: summary.spent,
  };
}
