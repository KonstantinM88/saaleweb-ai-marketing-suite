import { setRequestLocale } from "next-intl/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

function HomeContent() {
  const t = useTranslations("home");

  const features = [
    { title: t("featureReportsTitle"), text: t("featureReportsText") },
    { title: t("featureAdsTitle"), text: t("featureAdsText") },
    { title: t("featureCsvTitle"), text: t("featureCsvText") },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <section className="py-10 text-center">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
          SaaleWeb · SaaS
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-600">
          {t("subtitle")}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center rounded-lg bg-brand-600 px-5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            {t("cta")}
          </Link>
          <Link
            href="/projects/new"
            className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-5 text-sm font-medium text-ink-900 transition-colors hover:border-brand-500 hover:text-brand-700"
          >
            {t("ctaSecondary")}
          </Link>
        </div>
      </section>

      <section className="grid gap-4 pb-10 sm:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardContent className="py-5">
              <h2 className="text-sm font-semibold text-ink-900">{feature.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-600">{feature.text}</p>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <HomeContent />;
}
