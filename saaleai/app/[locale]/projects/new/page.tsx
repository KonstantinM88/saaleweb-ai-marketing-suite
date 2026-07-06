import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProjectForm } from "@/components/projects/project-form";

type NewProjectPageProps = {
  params: Promise<{ locale: string }>;
};

export default async function NewProjectPage({ params }: NewProjectPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("projectForm");

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-ink-600">{t("subtitle")}</p>
      </div>
      <ProjectForm />
    </div>
  );
}
