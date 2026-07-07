import type { RenderedPage } from "./types";

/**
 * Page renderer with two modes:
 *
 * 1. Static fetch (default) — fast, no dependencies beyond fetch.
 * 2. JS rendering via Playwright — used when the static HTML looks like
 *    a client-side app (SPA) AND rendering is enabled.
 *
 * JS rendering is OPT-IN via env:
 *   SCANNER_ENABLE_JS_RENDERING="true"
 * and requires a one-time browser install on the host:
 *   npx playwright install chromium
 *
 * Vercel serverless always stays on static fetch, even if the flag is set.
 *
 * Playwright is loaded lazily via dynamic import. If the package or the
 * browser binary is unavailable, the renderer degrades gracefully to the
 * static HTML — the scan never fails because of the renderer.
 */

const USER_AGENT =
  "Mozilla/5.0 (compatible; SaaleAI-Scanner/1.0; +https://saaleweb.de)";

let warnedVercelJsDisabled = false;

function envInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function fetchTimeoutMs(): number {
  return envInt(
    "SCANNER_FETCH_TIMEOUT_MS",
    process.env.VERCEL === "1" ? 5_000 : 15_000
  );
}

function jsRenderingEnabled(): boolean {
  const enabled = process.env.SCANNER_ENABLE_JS_RENDERING === "true";
  if (enabled && process.env.VERCEL === "1") {
    if (!warnedVercelJsDisabled) {
      warnedVercelJsDisabled = true;
      console.warn(
        "SCANNER_ENABLE_JS_RENDERING is ignored on Vercel serverless. " +
          "Use VPS/Docker for Playwright-based rendering."
      );
    }
    return false;
  }

  return enabled;
}

function jsRenderTimeoutMs(): number {
  return envInt("SCANNER_JS_TIMEOUT_MS", 10_000);
}

/**
 * Heuristic SPA detection on static HTML:
 * - almost no visible text, or
 * - an empty framework root container, or
 * - the classic "enable JavaScript" noscript message.
 */
export function looksLikeSpa(html: string): boolean {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (withoutScripts.length < 200) return true;

  if (/<div\s+id=["'](root|app|__next|___gatsby)["'][^>]*>\s*<\/div>/i.test(html)) {
    return true;
  }

  return /<noscript>[^<]*(enable\s+javascript|включите\s+javascript|aktiviere[n]?\s+sie\s+javascript)/i.test(
    html
  );
}

/* ------------------------- lazy playwright browser ------------------------ */

type MinimalBrowser = {
  newPage: () => Promise<{
    setExtraHTTPHeaders: (headers: Record<string, string>) => Promise<void>;
    goto: (
      url: string,
      options: { waitUntil: "networkidle" | "load"; timeout: number }
    ) => Promise<{ status: () => number; url: () => string } | null>;
    content: () => Promise<string>;
    close: () => Promise<void>;
  }>;
  close: () => Promise<void>;
};

let browserPromise: Promise<MinimalBrowser | null> | null = null;
let warnedUnavailable = false;

async function getBrowser(): Promise<MinimalBrowser | null> {
  if (!browserPromise) {
    browserPromise = (async () => {
      try {
        // Runtime require via createRequire: the bundler never tries to
        // resolve playwright at build time — it stays a purely optional
        // runtime dependency.
        const { createRequire } = await import("node:module");
        const requireRuntime = createRequire(process.cwd() + "/");
        const moduleName = "playwright";
        const playwright = requireRuntime(moduleName) as {
          chromium: {
            launch: (options: { headless: boolean }) => Promise<MinimalBrowser>;
          };
        };
        return await playwright.chromium.launch({ headless: true });
      } catch (error) {
        if (!warnedUnavailable) {
          warnedUnavailable = true;
          console.warn(
            "SCANNER_ENABLE_JS_RENDERING is on, but Playwright is unavailable. " +
              "Run `npm install playwright && npx playwright install chromium`. " +
              "Falling back to static HTML.",
            error instanceof Error ? error.message : error
          );
        }
        return null;
      }
    })();
  }
  return browserPromise;
}

async function renderWithBrowser(url: string): Promise<RenderedPage | null> {
  const browser = await getBrowser();
  if (!browser) return null;

  let page: Awaited<ReturnType<MinimalBrowser["newPage"]>> | null = null;
  try {
    page = await browser.newPage();
    await page.setExtraHTTPHeaders({ "User-Agent": USER_AGENT });
    const response = await page.goto(url, {
      waitUntil: "networkidle",
      timeout: jsRenderTimeoutMs(),
    });
    const html = await page.content();
    return {
      html,
      finalUrl: response?.url() ?? url,
      status: response?.status() ?? 200,
      renderedWithJs: true,
    };
  } catch (error) {
    console.warn(
      `JS rendering failed for ${url}:`,
      error instanceof Error ? error.message : error
    );
    return null;
  } finally {
    await page?.close().catch(() => undefined);
  }
}

/* --------------------------------- public --------------------------------- */

/**
 * Fetches a page. Static fetch first; upgrades to Playwright rendering
 * when the HTML looks like an SPA and JS rendering is enabled.
 * Throws only when the static fetch itself fails.
 */
export async function fetchPageHtml(url: string): Promise<RenderedPage> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(fetchTimeoutMs()),
  });

  const html = await response.text();
  const staticResult: RenderedPage = {
    html,
    finalUrl: response.url || url,
    status: response.status,
    renderedWithJs: false,
  };

  if (!response.ok) {
    return staticResult;
  }

  if (jsRenderingEnabled() && looksLikeSpa(html)) {
    const rendered = await renderWithBrowser(staticResult.finalUrl);
    if (rendered) {
      return rendered;
    }
  }

  return staticResult;
}

/** Closes the shared browser (useful for scripts/tests). */
export async function closeRenderer(): Promise<void> {
  if (browserPromise) {
    const browser = await browserPromise;
    await browser?.close().catch(() => undefined);
    browserPromise = null;
  }
}
