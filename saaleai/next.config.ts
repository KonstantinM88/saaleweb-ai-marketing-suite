import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Playwright is an optional runtime dependency of the scanner —
  // never bundle it into the server build.
  serverExternalPackages: ["playwright"],
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: {
    root: process.cwd(),
  },
};

export default withNextIntl(nextConfig);
