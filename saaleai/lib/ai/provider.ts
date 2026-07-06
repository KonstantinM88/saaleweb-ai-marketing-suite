/**
 * AI provider abstraction.
 *
 * Currently a placeholder. Later this helper will call the OpenAI API
 * (see OPENAI_API_KEY in .env.example) — only this file needs to change.
 */
export async function generateAIText(prompt: string): Promise<string> {
  return `AI generation placeholder for prompt: ${prompt.slice(0, 500)}...`;
}
