// One palette across the site: the dataviz reference instance (validated categorical order,
// light and dark steps chosen separately, not flipped). Colour follows the entity — a list
// keeps its colour whatever else is selected.

import { useSyncExternalStore } from "react";

export type Scheme = "light" | "dark";

const CATEGORICAL: Record<Scheme, string[]> = {
  light: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"],
  dark: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#008300", "#9085e9", "#e66767"],
};

export interface ChartTheme {
  scheme: Scheme;
  surface: string;
  ink: string;
  ink2: string;
  muted: string;
  grid: string;
  axis: string;
  /** Slot 1: the one colour of a single-series chart. */
  primary: string;
  /** What is not emphasised when one item is highlighted. */
  recede: string;
  categorical: string[];
  /** Sequential blue, near-zero first. */
  sequential: string[];
}

export const THEMES: Record<Scheme, ChartTheme> = {
  light: {
    scheme: "light",
    surface: "#fcfcfb",
    ink: "#0b0b0b",
    ink2: "#52514e",
    muted: "#898781",
    grid: "#e1e0d9",
    axis: "#c3c2b7",
    primary: CATEGORICAL.light[0],
    recede: "#c3c2b7",
    categorical: CATEGORICAL.light,
    sequential: ["#f0efec", "#b7d3f6", "#6da7ec", "#2a78d6", "#1c5cab", "#0d366b"],
  },
  dark: {
    scheme: "dark",
    surface: "#1a1a19",
    ink: "#f0efec",
    ink2: "#c3c2b7",
    muted: "#898781",
    grid: "#2c2c2a",
    axis: "#383835",
    primary: CATEGORICAL.dark[0],
    recede: "#4a4a46",
    categorical: CATEGORICAL.dark,
    sequential: ["#383835", "#184f95", "#256abf", "#3987e5", "#6da7ec", "#b7d3f6"],
  },
};

/**
 * The colour of an entity by its position in a stable order (the target lists of the run, the
 * items picked for a comparison). Past eight the colour repeats nothing: callers fold the tail
 * or facet.
 */
export function colorFor(theme: ChartTheme, index: number): string {
  return theme.categorical[index] ?? theme.muted;
}

function currentScheme(): Scheme {
  if (typeof document === "undefined") return "light";
  const forced = document.documentElement.dataset.theme;
  if (forced === "light" || forced === "dark") return forced;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  media?.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => {
    media?.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

export function useChartTheme(): ChartTheme {
  const scheme = useSyncExternalStore(subscribe, currentScheme, () => "light" as Scheme);
  return THEMES[scheme];
}
