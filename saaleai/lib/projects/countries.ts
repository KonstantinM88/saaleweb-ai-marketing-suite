export const projectCountries = ["DE", "UA", "PL", "CZ"] as const;

export type ProjectCountry = (typeof projectCountries)[number];

const DEFAULT_COUNTRY: ProjectCountry = "DE";

const countryLabels: Record<ProjectCountry, Record<"ru" | "en" | "de", string>> = {
  DE: { ru: "Германия", en: "Germany", de: "Deutschland" },
  UA: { ru: "Украина", en: "Ukraine", de: "Ukraine" },
  PL: { ru: "Польша", en: "Poland", de: "Polen" },
  CZ: { ru: "Чехия", en: "Czech Republic", de: "Tschechien" },
};

const countryAliases: Record<string, ProjectCountry> = {
  cz: "CZ",
  czech: "CZ",
  czechia: "CZ",
  "czech republic": "CZ",
  tschechien: "CZ",
  чехия: "CZ",
  de: "DE",
  deutschland: "DE",
  germany: "DE",
  германия: "DE",
  pl: "PL",
  poland: "PL",
  polen: "PL",
  polska: "PL",
  польша: "PL",
  ua: "UA",
  ukraine: "UA",
  украина: "UA",
};

export function normalizeProjectCountry(value: unknown): ProjectCountry {
  if (typeof value !== "string") return DEFAULT_COUNTRY;

  const trimmed = value.trim();
  const upper = trimmed.toUpperCase();
  if (projectCountries.includes(upper as ProjectCountry)) {
    return upper as ProjectCountry;
  }

  return countryAliases[trimmed.toLowerCase()] ?? DEFAULT_COUNTRY;
}

export function getProjectCountryLabel(
  value: unknown,
  locale = "ru"
): string {
  const country = normalizeProjectCountry(value);
  const language = locale.toLowerCase().split("-")[0];

  if (language === "de" || language === "en" || language === "ru") {
    return countryLabels[country][language];
  }

  return countryLabels[country].en;
}
