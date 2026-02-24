import { useEffect, useState } from "react";

type PlotType = typeof import("react-plotly.js");

interface Props {
  data: any;
  layout?: any;
  config?: any;
}

export default function ClientPlot({ data, layout, config }: Props) {
  const [Plot, setPlot] = useState<PlotType | null>(null);

  useEffect(() => {
    import("react-plotly.js").then((mod) => {
      setPlot(() => mod.default);
    });
  }, []);

  if (!Plot) return null;

  return <Plot data={data} layout={layout} config={config} />;
}