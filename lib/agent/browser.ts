import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { isAllowedUrl } from "./safety";

export type Viewport = "desktop" | "mobile";
export type Network = "fast" | "slow-3g";

const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const MOBILE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
};

const SLOW_3G = { offline: false, latency: 400, downloadThroughput: (500 * 1024) / 8, uploadThroughput: (500 * 1024) / 8 };

export async function launchBrowser(headful: boolean): Promise<Browser> {
  try {
    return await chromium.launch({ headless: !headful });
  } catch (err) {
    const message = (err as Error).message;
    if (/Executable doesn't exist|browserType.launch/i.test(message)) {
      throw new Error("Chromium is not installed for Playwright. Run: npx playwright install chromium");
    }
    throw err;
  }
}

/**
 * One isolated context per ghost. Top-level navigations to origins outside the
 * allowlist are aborted; downloads, geolocation and notifications are off.
 */
export async function ghostContext(
  browser: Browser,
  opts: { viewport: Viewport; network: Network; allowedOrigins: readonly string[] },
): Promise<BrowserContext> {
  const context = await browser.newContext({
    ...(opts.viewport === "mobile" ? MOBILE : DESKTOP),
    acceptDownloads: false,
    permissions: [],
    locale: "en-US",
    timezoneId: "UTC",
    serviceWorkers: "block",
  });
  await context.route("**/*", (route) => {
    const req = route.request();
    if (req.isNavigationRequest() && req.frame() === req.frame().page().mainFrame() && !isAllowedUrl(req.url(), opts.allowedOrigins)) {
      return route.abort("blockedbyclient");
    }
    return route.continue();
  });
  return context;
}

/** Opens the ghost's page, throttled to slow 3G when asked (Chromium CDP). */
export async function ghostPage(context: BrowserContext, network: Network): Promise<Page> {
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  if (network === "slow-3g") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", SLOW_3G);
  }
  return page;
}
