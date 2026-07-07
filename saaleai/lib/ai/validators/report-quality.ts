export type ReportQuality = {
  score: number;
  problems: string[];
  warnings: string[];
};

const MIN_REPORT_LENGTH = 6000;
const MAX_WEAK_PHRASES = 5;

const PROBLEM_PENALTY = 15;
const WARNING_PENALTY = 5;

/** Required sections: [code, detection patterns] */
const REQUIRED_SECTIONS: [string, RegExp][] = [
  ["missingExecutiveSummary", /executive\s+summary/i],
  ["missingStrategyScore", /strategy\s+score/i],
  ["missingGoogleAdsStrategy", /google\s+ads\s+strategy/i],
  ["missingSeoStrategy", /seo\s+strategy/i],
  ["missingGa4Plan", /ga4\s*\/?\s*gtm|gtm\s*plan/i],
  ["missingLaunchChecklist", /launch\s+checklist/i],
  ["missingCompetitorAnalysis", /competitor\s+analysis|анализ\s+конкурент/i],
  ["missingFindings", /finding|аудит|audit/i],
  ["missingActionPlan", /action\s+plan|план\s+действий/i],
];

/** Weak phrases in ru / de / en. */
const WEAK_PHRASES: RegExp[] = [
  /если\s+есть\s+на\s+сайте/gi,
  /можно\s+предположить/gi,
  /вероятно/gi,
  /возможно(?!сть)/gi,
  /может\s+быть/gi,
  /если\s+услуга\s+представлена/gi,
  /если\s+компания\s+предлагает/gi,
  /vermutlich/gi,
  /wahrscheinlich/gi,
  /möglicherweise/gi,
  /es\s+könnte/gi,
  /\bprobably\b/gi,
  /\bpossibly\b/gi,
  /\bmight\s+be\b/gi,
  /if\s+the\s+website\s+has/gi,
];

function countWeakPhrases(content: string): number {
  return WEAK_PHRASES.reduce(
    (sum, pattern) => sum + (content.match(pattern)?.length ?? 0),
    0
  );
}

/** True when the content contains at least one Markdown table. */
function hasMarkdownTable(content: string): boolean {
  return /\|[^\n]+\|\s*\n\s*\|[\s:|-]+\|/m.test(content);
}

export function validateReportQuality(content: string): ReportQuality {
  const problems: string[] = [];
  const warnings: string[] = [];

  for (const [code, pattern] of REQUIRED_SECTIONS) {
    if (!pattern.test(content)) {
      problems.push(code);
    }
  }

  if (!hasMarkdownTable(content)) {
    warnings.push("noTables");
  }

  if (content.length < MIN_REPORT_LENGTH) {
    warnings.push("tooShort");
  }

  const weakCount = countWeakPhrases(content);
  if (weakCount > MAX_WEAK_PHRASES) {
    problems.push("tooManyWeakPhrases");
  } else if (weakCount > 0) {
    warnings.push("someWeakPhrases");
  }

  const score = Math.max(
    0,
    Math.min(
      100,
      100 - problems.length * PROBLEM_PENALTY - warnings.length * WARNING_PENALTY
    )
  );

  return { score, problems, warnings };
}
