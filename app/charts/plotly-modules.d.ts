// plotly.js ships no types for its partial-bundle modules; they are the same Plotly object.
declare module "plotly.js/lib/core" {
  import Plotly from "plotly.js";
  const core: typeof Plotly & { register(modules: unknown[]): void };
  export default core;
}
declare module "plotly.js/lib/*" {
  const traceModule: unknown;
  export default traceModule;
}
declare module "react-plotly.js/factory" {
  import type { ComponentType } from "react";
  import type { PlotParams } from "react-plotly.js";
  export default function createPlotlyComponent(plotly: unknown): ComponentType<PlotParams>;
}
