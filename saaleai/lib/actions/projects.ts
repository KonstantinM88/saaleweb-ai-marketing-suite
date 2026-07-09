"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { projectSchema } from "@/lib/validations/project";
import { normalizeProjectCountry } from "@/lib/projects/countries";

export type ProjectFormValues = {
  name: string;
  website: string;
  industry: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  services: string;
  advantages: string;
  budget: string;
  language: string;
  marketLanguage: string;
};

export type ProjectFormState = {
  error: string | null;
  fieldErrors: Record<string, string[]> | null;
  values: ProjectFormValues;
};

export async function createProject(
  _prevState: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  const raw: ProjectFormValues = {
    name: String(formData.get("name") ?? ""),
    website: String(formData.get("website") ?? ""),
    industry: String(formData.get("industry") ?? ""),
    city: String(formData.get("city") ?? ""),
    country: normalizeProjectCountry(formData.get("country")),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    services: String(formData.get("services") ?? ""),
    advantages: String(formData.get("advantages") ?? ""),
    budget: String(formData.get("budget") ?? ""),
    language: String(formData.get("language") ?? "ru"),
    marketLanguage: String(formData.get("marketLanguage") ?? "de"),
  };

  const parsed = projectSchema.safeParse(raw);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      error: "validation",
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
      values: raw,
    };
  }

  const locale = String(formData.get("locale") ?? "ru");

  const project = await prisma.project.create({
    data: {
      name: parsed.data.name,
      website: parsed.data.website ?? null,
      industry: parsed.data.industry || null,
      city: parsed.data.city,
      country: parsed.data.country,
      phone: parsed.data.phone || null,
      email: parsed.data.email ?? null,
      services: parsed.data.services,
      advantages: parsed.data.advantages || null,
      budget: parsed.data.budget || null,
      language: parsed.data.language,
      marketLanguage: parsed.data.marketLanguage,
    },
  });

  revalidatePath(`/${locale}/projects`);
  redirect(`/${locale}/projects/${project.id}`);
}

export async function updateProject(
  projectId: string,
  _prevState: ProjectFormState,
  formData: FormData
): Promise<ProjectFormState> {
  const raw: ProjectFormValues = {
    name: String(formData.get("name") ?? ""),
    website: String(formData.get("website") ?? ""),
    industry: String(formData.get("industry") ?? ""),
    city: String(formData.get("city") ?? ""),
    country: normalizeProjectCountry(formData.get("country")),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    services: String(formData.get("services") ?? ""),
    advantages: String(formData.get("advantages") ?? ""),
    budget: String(formData.get("budget") ?? ""),
    language: String(formData.get("language") ?? "ru"),
    marketLanguage: String(formData.get("marketLanguage") ?? "de"),
  };

  const parsed = projectSchema.safeParse(raw);

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      error: "validation",
      fieldErrors: flattened.fieldErrors as Record<string, string[]>,
      values: raw,
    };
  }

  const existing = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!existing) {
    return { error: "notFound", fieldErrors: null, values: raw };
  }

  const locale = String(formData.get("locale") ?? "ru");

  await prisma.project.update({
    where: { id: projectId },
    data: {
      name: parsed.data.name,
      website: parsed.data.website ?? null,
      industry: parsed.data.industry || null,
      city: parsed.data.city,
      country: parsed.data.country,
      phone: parsed.data.phone || null,
      email: parsed.data.email ?? null,
      services: parsed.data.services,
      advantages: parsed.data.advantages || null,
      budget: parsed.data.budget || null,
      language: parsed.data.language,
      marketLanguage: parsed.data.marketLanguage,
    },
  });

  revalidatePath(`/${locale}/projects`);
  revalidatePath(`/${locale}/projects/${projectId}`);
  redirect(`/${locale}/projects/${projectId}`);
}

export async function deleteProject(
  projectId: string,
  locale: string
): Promise<{ error: string | null }> {
  const existing = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!existing) {
    return { error: "notFound" };
  }

  // All relations (reports, campaigns, snapshots, findings, competitors,
  // crawled pages, intelligence) are removed via onDelete: Cascade
  await prisma.project.delete({ where: { id: projectId } });

  revalidatePath(`/${locale}/projects`);
  redirect(`/${locale}/projects`);
}
