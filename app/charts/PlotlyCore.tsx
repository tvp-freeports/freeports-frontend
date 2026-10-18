// The partial Plotly bundle: only the traces the site draws (the full bundle is ~3 MB).
// Loaded lazily through ./Plot.tsx, so pages without a chart never download it.

import Plotly from "plotly.js/lib/core";
import bar from "plotly.js/lib/bar";
import box from "plotly.js/lib/box";
import heatmap from "plotly.js/lib/heatmap";
import sunburst from "plotly.js/lib/sunburst";
import treemap from "plotly.js/lib/treemap";
import createPlotlyComponent from "react-plotly.js/factory";

Plotly.register([bar, box, heatmap, sunburst, treemap]);

const PlotlyComponent = createPlotlyComponent(Plotly);
export default PlotlyComponent;
