import ClientPlot from "./ClientPlot";

const BubbleChart = ({ data }: { data: any[] }) => {
  return (
    <ClientPlot
        data={[
            {
                x: data.map((d) => d["Fund"]),
                y: data.map((d) => d["Associated banking group"]),
                text: data.map((d) => `${d.name}<br>Market Value: ${d["market value"]}`),
                mode: "markers",
                type: "scatter",
                marker: {
                    size: data.map((d) => d["market value"]),
                    sizemode: "area",
                    sizeref: 2.0 * Math.max(...data.map(d => d["market value"])) / (40**2), // Scale relative to max
                },
            },
        ]}
        layout={{ title: "Bubble Chart" }}
    />
  );
};

export default BubbleChart;