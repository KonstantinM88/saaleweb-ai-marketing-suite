import { z } from "zod";
import { projectCountries } from "@/lib/projects/countries";

export const projectLanguages = ["ru", "de", "en"] as const;

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  website: z
    .union([z.url(), z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  industry: z.string().trim().optional(),
  city: z.string().trim().min(1, "City is required"),
  country: z.enum(projectCountries),
  phone: z.string().trim().optional(),
  email: z
    .union([z.email(), z.literal("")])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
  services: z.string().trim().min(1, "Services are required"),
  advantages: z.string().trim().optional(),
  budget: z.string().trim().optional(),
  language: z.enum(projectLanguages),
  marketLanguage: z.enum(projectLanguages),
});

export type ProjectInput = z.infer<typeof projectSchema>;
