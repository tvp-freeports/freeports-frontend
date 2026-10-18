/// <reference types="vitest/config" />
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const isVitest = process.env.VITEST === "true";

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  // Plotly's sources (the partial bundle imports them) expect Node's `global`.
  define: { global: "globalThis" },
  optimizeDeps: {
    include: [
      "plotly.js/lib/core",
      "plotly.js/lib/bar",
      "plotly.js/lib/box",
      "plotly.js/lib/heatmap",
      "plotly.js/lib/sunburst",
      "plotly.js/lib/treemap",
      "react-plotly.js/factory",
    ],
  },
  // The React Router plugin builds the app; Vitest renders components on their own.
  plugins: [tailwindcss(), ...(isVitest ? [] : [reactRouter()]), tsconfigPaths()],
  test: {
    globals: true,
    environment: "jsdom",
    include: ["app/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
