import type { Config } from "@react-router/dev/config";

// A static site (docs/README.md § Hard constraints): SPA mode, all code runs in the browser.
// BASE_PATH serves the build under a prefix, e.g. `/freeports-frontend/` on GitHub Pages.
export default {
  ssr: false,
  basename: process.env.BASE_PATH ?? "/",
} satisfies Config;
