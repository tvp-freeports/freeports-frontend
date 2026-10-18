// Every test gets a page whose backend calls are answered from the recorded HAR — unless
// E2E_API_URL names a live node, or E2E_RECORD=1 records the HAR again from the fake node.

import { test as base, expect } from "@playwright/test";
import path from "node:path";

export const RECORDED_API = "http://localhost:3000";
export const API = process.env.E2E_API_URL ?? RECORDED_API;
// One file per test: a recording context writes its whole HAR when it closes.
function harFor(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return path.join(import.meta.dirname, "fixtures", `${slug}.har`);
}

export const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    if (!process.env.E2E_API_URL) {
      await page.routeFromHAR(harFor(testInfo.titlePath.slice(1).join(" ")), {
        url: `${RECORDED_API}/**`,
        update: process.env.E2E_RECORD === "1",
        updateContent: "embed",
        notFound: "abort",
      });
    }
    await use(page);
  },
});

/** `path` on the site, reading from the backend under test. */
export function site(pathname: string): string {
  const separator = pathname.includes("?") ? "&" : "?";
  return `${pathname}${separator}api=${encodeURIComponent(API)}`;
}

/** No page may scroll sideways, at any width. */
export async function expectNoHorizontalScroll(page: import("@playwright/test").Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

export { expect };
