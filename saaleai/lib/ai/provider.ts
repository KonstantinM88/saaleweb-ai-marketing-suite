import OpenAI from "openai";

/**
 * AI provider.
 *
 * Works in two modes:
 * - OPENAI_API_KEY is set  → real generation via OpenAI Responses API;
 * - OPENAI_API_KEY missing → fallback mode, the app keeps working.
 */

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  console.warn(
    "OPENAI_API_KEY is not set. AI generation will use fallback mode."
  );
}

export const openai = apiKey ? new OpenAI({ apiKey }) : null;

function getModel(): string {
  return process.env.OPENAI_MODEL || "gpt-4.1-mini";
}

export async function generateAIText(prompt: string): Promise<string> {
  if (!openai) {
    return `AI fallback mode. OPENAI_API_KEY is missing.\n\nPrompt preview:\n${prompt.slice(0, 1000)}`;
  }

  const response = await openai.responses.create({
    model: getModel(),
    input: prompt,
    temperature: 0.4,
  });

  return response.output_text ?? "";
}

/**
 * Some models wrap JSON in a Markdown fence despite instructions.
 * Strip it defensively before parsing.
 */
function extractJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : trimmed;
}

/**
 * Asks the model for a JSON-only answer and parses it.
 *
 * @param prompt   Full prompt. Must instruct the model to answer with JSON only.
 * @param fallback Called when the OpenAI API is unavailable (no key) so the
 *                 app can keep working with deterministic mock data.
 */
export async function generateAIJson<T>(
  prompt: string,
  fallback?: () => T
): Promise<T> {
  if (!openai) {
    if (fallback) {
      return fallback();
    }
    throw new Error(
      "OpenAI API is unavailable (OPENAI_API_KEY is missing) and no fallback was provided."
    );
  }

  const response = await openai.responses.create({
    model: getModel(),
    input: prompt,
    temperature: 0.4,
  });

  const raw = response.output_text ?? "";

  try {
    return JSON.parse(extractJson(raw)) as T;
  } catch {
    throw new Error(
      `AI returned invalid JSON. First 300 characters of the response:\n${raw.slice(0, 300)}`
    );
  }
}
