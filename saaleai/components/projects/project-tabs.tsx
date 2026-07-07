"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

type ProjectTabsProps = {
  projectId: string;
};

export function ProjectTabs({ projectId }: ProjectTabsProps) {
  const t = useTranslations("projectTabs");
  const pathname = usePathname();

  const tabs = [
    { key: "overview", href: `/projects/${projectId}`, label: t("overview") },
    {
      key: "intelligence",
      href: `/projects/${projectId}/intelligence`,
      label: t("intelligence"),
    },
  ];

  return (
    <div className="flex gap-1 border-b border-line">
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              active
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-ink-400 hover:text-ink-900"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
