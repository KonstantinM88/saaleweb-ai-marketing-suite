import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import "../globals.css";

export const metadata: Metadata = {
  title: "SaaleAI Marketing Suite",
  description:
    "AI-generated marketing strategies, SEO audits and Google Ads structures for local businesses.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>
          <Header />
          <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-7xl">
            <Sidebar />
            <main className="min-w-0 flex-1 px-6 py-8">{children}</main>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
