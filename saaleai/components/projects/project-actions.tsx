"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { deleteProject } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type ProjectActionsProps = {
  projectId: string;
  projectName: string;
};

export function ProjectActions({ projectId, projectName }: ProjectActionsProps) {
  const t = useTranslations("project");
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function handleDelete() {
    const confirmed = window.confirm(t("deleteConfirm", { name: projectName }));
    if (!confirmed) return;

    setError(false);
    startTransition(async () => {
      const result = await deleteProject(projectId, locale);
      // deleteProject redirects on success; a return value means failure
      if (result?.error) {
        setError(true);
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={`/projects/${projectId}/edit`}
        className="inline-flex h-8 items-center rounded-lg border border-line bg-white px-3 text-xs font-medium text-ink-900 transition-colors hover:border-brand-500 hover:text-brand-700"
      >
        {t("edit")}
      </Link>
      <Button
        variant="secondary"
        size="sm"
        onClick={handleDelete}
        disabled={pending}
        className="gap-1.5 text-red-600 hover:border-red-300 hover:text-red-700"
      >
        {pending && <Spinner />}
        {pending ? t("deleting") : t("delete")}
      </Button>
      {error && <p className="text-xs text-red-600">{t("deleteFailed")}</p>}
    </div>
  );
}
