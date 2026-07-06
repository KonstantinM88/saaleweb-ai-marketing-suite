import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";

type ProjectCardProps = {
  project: {
    id: string;
    name: string;
    city: string | null;
    industry: string | null;
    language: string;
    _count: { reports: number; adsCampaigns: number };
  };
};

export function ProjectCard({ project }: ProjectCardProps) {
  const t = useTranslations("projects");

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="flex flex-col gap-3 py-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink-900">{project.name}</h3>
            <p className="mt-0.5 text-xs text-ink-400">
              {[project.industry, project.city].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-700">
            {project.language}
          </span>
        </div>

        <p className="text-xs text-ink-600">
          {project._count.reports} {t("reportsCount")} · {project._count.adsCampaigns}{" "}
          {t("campaignsCount")}
        </p>

        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          {t("openProject")} →
        </Link>
      </CardContent>
    </Card>
  );
}
