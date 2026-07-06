import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function Header() {
  const t = useTranslations("common");
  const locale = useLocale();

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-white/90 px-6 backdrop-blur">
      <Link href="/" className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
          S
        </span>
        <span className="text-sm font-semibold tracking-tight text-ink-900">
          {t("appName")}
        </span>
      </Link>

      <nav aria-label="Language" className="flex items-center gap-1">
        {routing.locales.map((code) => (
          <Link
            key={code}
            href="/"
            locale={code}
            className={`rounded-md px-2 py-1 text-xs font-medium uppercase transition-colors ${
              code === locale
                ? "bg-brand-50 text-brand-700"
                : "text-ink-400 hover:text-ink-900"
            }`}
          >
            {code}
          </Link>
        ))}
      </nav>
    </header>
  );
}
