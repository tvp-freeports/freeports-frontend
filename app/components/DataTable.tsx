import ClientPlot from "./ClientPlot";

interface Props {
  data: any[];
}

const DataTable: React.FC<Props> = ({ data }) => {
  if (!data || data.length === 0) return null;

  const headers = Object.keys(data[0]);

  return (
    <ClientPlot
      data={[
        {
          type: "table",
          header: {
            values: headers,
            align: "left",
          },
          cells: {
            values: headers.map((key) =>
              data.map((row) => row[key])
            ),
            align: "left",
          },
        },
      ]}
      layout={{
        title: "Details Table",
        autosize: true,
      }}
      config={{
        responsive: true,
      }}
      style={{ width: "80%" }}
    />
  );
};

export default DataTable;