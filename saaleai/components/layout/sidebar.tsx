"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const items = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/projects", key: "projects" },
  { href: "/projects/new", key: "newProject" },
] as const;

export function Sidebar() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <aside className="hidden w-56 shrink-0 border-r border-line bg-white md:block">
      <nav className="flex flex-col gap-1 p-4" aria-label="Main">
        {items.map((item) => {
          const active =
            item.href === "/projects"
              ? pathname === "/projects" ||
                (pathname.startsWith("/projects/") && pathname !== "/projects/new")
              : pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-ink-600 hover:bg-surface hover:text-ink-900"
              }`}
            >
              {t(item.key)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
