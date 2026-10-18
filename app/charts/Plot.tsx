// Every chart of the site goes through this component: the site's theme applied to Plotly's
// layout, the partial bundle loaded on first use, a fixed height so the page does not jump.

import { lazy, Suspense } from "react";
import type { Config, Data, Layout, PlotMouseEvent } from "plotly.js";
import { useChartTheme } from "./palette";
import type { ChartTheme } from "./palette";
import { t } from "~/i18n";

const PlotlyCore = lazy(() => import("./PlotlyCore"));

export interface PlotProps {
  data: Data[];
  layout?: Partial<Layout>;
  height: number;
  /** What the chart shows, for assistive technology (the table beside it carries the values). */
  label: string;
  onClick?: (event: PlotMouseEvent) => void;
}

export function baseLayout(theme: ChartTheme): Partial<Layout> {
  const axis = {
    color: theme.muted,
    gridcolor: theme.grid,
    linecolor: theme.axis,
    zerolinecolor: theme.axis,
    tickfont: { color: theme.muted, size: 11 },
    title: { font: { color: theme.ink2, size: 12 } },
    automargin: true,
  };
  return {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: "Inter, system-ui, sans-serif", color: theme.ink2, size: 12 },
    margin: { l: 8, r: 16, t: 8, b: 8 },
    hoverlabel: {
      bgcolor: theme.surface,
      bordercolor: theme.axis,
      font: { color: theme.ink, family: "Inter, system-ui, sans-serif", size: 12 },
      align: "left",
    },
    legend: { font: { color: theme.ink2 }, orientation: "h", y: -0.15 },
    xaxis: axis,
    yaxis: axis,
    showlegend: false,
  };
}

const CONFIG: Partial<Config> = {
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d", "toggleSpikelines"],
};

/** Shallow-merges the chart's own axis settings over the theme's, so a chart sets only what it needs. */
function merge(base: Partial<Layout>, own: Partial<Layout> = {}): Partial<Layout> {
  return {
    ...base,
    ...own,
    xaxis: { ...base.xaxis, ...own.xaxis },
    yaxis: { ...base.yaxis, ...own.yaxis },
    margin: { ...base.margin, ...own.margin },
  };
}

export default function Plot({ data, layout, height, label, onClick }: PlotProps) {
  const theme = useChartTheme();
  const fallback = (
    <div style={{ height }} className="grid place-items-center text-sm text-muted">
      {t.state.loading}
    </div>
  );
  return (
    <figure role="img" aria-label={label} style={{ height }} className="w-full">
      <Suspense fallback={fallback}>
        <PlotlyCore
          data={data}
          layout={{ ...merge(baseLayout(theme), layout), height, autosize: true }}
          config={CONFIG}
          useResizeHandler
          style={{ width: "100%", height }}
          onClick={onClick}
        />
      </Suspense>
    </figure>
  );
}
