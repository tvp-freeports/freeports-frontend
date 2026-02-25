import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import { GroupBy, ListInvestee, mapApiToInvestments } from "~/types";
import type { Investment } from "~/types";
import { API_ENDPOINT } from "~/services/api"

type Props = {
    groupBy: GroupBy | null;
    lists: ListInvestee[];
    detailSelected: string | null;
};


export default function InvestmentsTable({ groupBy, lists, detailSelected }: Props) {
    const [investments, setInvestments] = useState<Investment[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (lists.length === 0) return; // nothing to fetch

        setLoading(true);

        const params = new URLSearchParams();
        params.append("field", "Report date");
        params.append("field", "Investee legal name");
        params.append("field", "Investee");
        params.append("field", "Financial investment");
        params.append("field", "Nominal value/Quantity");
        params.append("field", "Market value (before value adjustments)");
        params.append("field", "Market value in EUR as of June 2025");
        params.append("field", "Fund");
        params.append("field", "Fund group");
        params.append("field", "Management company");
        params.append("field", "Investment manager");
        params.append("field", "Associated banking group");
        lists.forEach((list) => {
            params.append(list, "1");
        });

        fetch(`${API_ENDPOINT}/investments?${params.toString()}`)
        .then((res) => res.json())
        .then((json) => {
            setInvestments(mapApiToInvestments(json));
            setLoading(false);
        })
        .catch((err) => {
            console.error(err);
            setLoading(false);
        });
    }, [lists,groupBy,detailSelected]);

    if (loading) return <p>Loading...</p>;
    if (!investments.length || groupBy === null ) return <p>No investments yet</p>;


    const id_name: string = groupBy === GroupBy.Banks? "Fund" : "Associated banking group";
    const id_col: string[]  = investments.map((i) => groupBy === GroupBy.Banks? i.fund : i.associated_bank);
    const header = [
        id_name,
        "Fund group",
        "Report date",
        "Investee legal name",
        "Investee",
        "Financial instrument",
        "Nominal value/Quantity",
        "Market value in EUR as of June 2025",
        "Market value (before value adjustments)",
        "Management company",
        "Investment manager"
    ]
    const table = [
        id_col,
        investments.map((i) => i.fund_group),
        investments.map((i) => i.report_date),
        investments.map((i) => i.investee_legal_name),
        investments.map((i) => i.investee_name),
        investments.map((i) => i.financial_instrument),
        investments.map((i) => i.nominal_quantity),
        investments.map((i) => i.market_value_corrected),
        investments.map((i) => i.market_value_raw),
        investments.map((i) => i.management_company),
        investments.map((i) => i.investment_manager)
    ];
    return (
        <Plot
            data={[{
                type: "table",
                header: {
                    values: header,
                    align: "left",
                },
                cells: {
                    values: table,
                    align: "left",
                },
            }]}
            layout={{
                title: "Details Table",
                autosize: true,
            }}
            config={{
                responsive: true,
            }}
        />
    );
}