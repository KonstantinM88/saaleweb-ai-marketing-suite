import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { ProjectForm } from "@/components/projects/project-form";

// Data comes from the database on every request
export const dynamic = "force-dynamic";

type EditProjectPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function EditProjectPage({ params }: EditProjectPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("projectForm");
  const tCommon = await getTranslations("common");

  const project = await prisma.project.findUnique({ where: { id } });

  if (!project) {
    notFound();
  }

  const formValues = {
    id: project.id,
    name: project.name,
    website: project.website ?? "",
    industry: project.industry ?? "",
    city: project.city ?? "",
    country: project.country ?? "",
    phone: project.phone ?? "",
    email: project.email ?? "",
    services: project.services,
    advantages: project.advantages ?? "",
    budget: project.budget ?? "",
    language: project.language,
    marketLanguage: project.marketLanguage,
  };

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          ← {tCommon("back")}: {project.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">
          {t("editTitle")}
        </h1>
        <p className="mt-1 text-sm text-ink-600">{t("editSubtitle")}</p>
      </div>
      <ProjectForm project={formValues} />
    </div>
  );
}
