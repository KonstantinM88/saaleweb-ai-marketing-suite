import type { Project } from "@prisma/client";
import { getProjectCountryLabel } from "@/lib/projects/countries";

/**
 * Turns a Project into a structured factual context block for AI prompts.
 *
 * `language`       — the language the REPORT is written in (for the owner).
 * `marketLanguage` — the language of ADS and KEYWORDS (for the customers).
 */
export function buildProjectContext(project: Project): string {
  const country = project.country
    ? getProjectCountryLabel(project.country, project.language)
    : "not provided";

  return `
PROJECT DATA:
Name: ${project.name}
Website: ${project.website ?? "not provided"}
Industry: ${project.industry ?? "not provided"}
City: ${project.city ?? "not provided"}
Country: ${country}
Phone: ${project.phone ?? "not provided"}
Email: ${project.email ?? "not provided"}
Services: ${project.services}
Advantages: ${project.advantages ?? "not provided"}
Budget: ${project.budget ?? "not provided"}
Report Language: ${project.language}
Market Language (ads & keywords): ${project.marketLanguage}

IMPORTANT:
Use this data as factual input.
Do not invent facts that are not present.
But make professional recommendations based on this input.
`.trim();
}
