import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import { GroupBy, ListInvestee, mapApiToAggregated } from "~/types";
import type { AggregatedInvestments } from "~/types";
import { API_ENDPOINT } from "~/services/api"

type Props = {
  groupBy: GroupBy | null;
  lists: ListInvestee[];
};

export default function AggregatedInvestmentsChart({ groupBy, lists }: Props) {
    const [agg_invest, setAggInvest] = useState<AggregatedInvestments[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!groupBy || lists.length === 0) return; // nothing to fetch

        setLoading(true);

        const params = new URLSearchParams();
        params.append("group_by", "Associated banking group");
        params.append("group_by", "Fund");
        lists.forEach((list) => {
            params.append(list, "1");
        });

        fetch(`${API_ENDPOINT}/investments?${params.toString()}`)
        .then((res) => res.json())
        .then((json) => {
            setAggInvest(mapApiToAggregated(json));
            setLoading(false);
        })
        .catch((err) => {
            console.error(err);
            setLoading(false);
        });
    }, [groupBy, lists]);

    if (loading) return <p>Loading...</p>;
    if (!agg_invest.length) return <p>No agg_invest yet</p>;

    // Example: plot total corrected market value per fund
    const x = agg_invest.map((d) => d.fund);
    const y = agg_invest.map((d) => d.associated_bank);
    const mv = agg_invest.map((d) => d.tot_market_value_corrected);


    return (
        <Plot
            data={[{
                x,
                y,
                mode: "markers",
                type: "scatter",
                text: mv.map((v) => `Market Value: ${v}€`),
                marker: {
                    size: mv,
                    sizemode: "area",
                    sizeref: 2.0 * Math.max(...mv) / (40**2), // Scale relative to max
                }
            }]}
            layout={{
                title: "Aggregated Investments",
                xaxis: { title: "Investment fund" },
                yaxis: { title: "Banking group" },
            }}
            style={{ width: "50%", height: "400px" }}
        />
    );
}