import { useTranslations } from "next-intl";
import { ProjectCard } from "@/components/projects/project-card";

type ProjectListProps = {
  projects: {
    id: string;
    name: string;
    city: string | null;
    industry: string | null;
    language: string;
    _count: { reports: number; adsCampaigns: number };
  }[];
};

export function ProjectList({ projects }: ProjectListProps) {
  const t = useTranslations("projects");

  if (projects.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-white px-5 py-10 text-center text-sm text-ink-400">
        {t("empty")}
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
