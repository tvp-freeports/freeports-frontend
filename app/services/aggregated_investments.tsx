import { useEffect, useState } from "react";
import { useLoaderData } from "react-router";
import { GroupBy, ListInvestee, mapApiToAggregated } from "~/types";
import type { AggregatedInvestments} from "~/types";
import { API_ENDPOINT } from "~/services/api"
import type { Route } from "./+types/aggregated_investments";



export async function clientLoader({params}: Route.ClientLoaderArgs) {
    const urlparams = new URLSearchParams();
    urlparams.append("group_by", "Associated banking group");
    urlparams.append("group_by", "Fund");
    const res = await fetch(`${API_ENDPOINT}/investments?${urlparams.toString()}`);
    const agg_invest = mapApiToAggregated(await res.json());
    return agg_invest
}

export function HydrateFallback() {
  return <div>Loading...</div>;
}


export default function AggregatedInvestments({loaderData}: Route.ComponentProps ) {
  return (loaderData.map((a: AggregatedInvestments) => (
    <div>
      fund: {a.fund}
      bank: {a.associated_bank}
      market value: {a.tot_market_value_corrected}
      raw market value: {a.tot_market_value_raw}
    </div>
  )))
}