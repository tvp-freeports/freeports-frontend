import type { Route } from "./+types/dashboard";
import React, { useState} from "react";
import Header from "../components/header";
import SelectGroupBy from "../components/SelectGroupBy"
import SelectListsInvestee from "../components/SelectListsInvestee"
import SelectDetailInvestments from "../components/SelectDetailInvestments"
import type {
  Investment,
  ListInvestee,
  GroupBy
} from "../types";


const AggregateInvestmentsChart = React.lazy(() => import('../components/AggregateInvestmentsChart'));
const InvestmentsTable = React.lazy(() => import('../components/InvestmentsTable'));

export function meta({}: Route.MetaArgs) {
  return [
    { title: "portlight" },
    { name: "description", content: "Welcome Portlight data visualization app!" },
  ];
}



export default function Home() {
  const [groupBy, setGroupBy] = useState<GroupBy | null>(null);
  const [lists, setLists] = useState<ListInvestee[]>([]);
  const [detailSelected, setDetailSelected] = useState<string | null>(null);
  

  return <>
    <Header/>
    <SelectGroupBy groupBy={groupBy} setGroupBy={setGroupBy} />
    <SelectListsInvestee lists={lists} setLists={setLists}/>
    <AggregateInvestmentsChart groupBy={groupBy} lists={lists} />
    <SelectDetailInvestments lists={lists} groupBy={groupBy} detailSelected={detailSelected} setDetailSelected={setDetailSelected} />
    <InvestmentsTable lists={lists} groupBy={groupBy} detailSelected={detailSelected} />
  </>;
}
