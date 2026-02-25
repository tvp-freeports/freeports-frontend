import type { Route } from "./+types/home";
import React, { useState} from "react";
import Header from "../components/header";
import Radio from "../components/radio";
import CheckBoxes from "../components/checkboxes";
import Dropdown from "../components/dropdown";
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



export default function Home({
    loaderData,
    actionData,
    params,
    matches,
  }: Route.ComponentProps ) {
  const [groupBy, setGroupBy] = useState<GroupBy | null>(null);
  const [lists, setLists] = useState<ListInvestee[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [detailSelected, setDetailSelected] = useState<string | null>(null);
  

  return <>
    <Header/>
    <SelectGroupBy groupBy={groupBy} setGroupBy={setGroupBy} />
    <SelectListsInvestee lists={lists} setLists={setLists}/>
    <AggregateInvestmentsChart groupBy={groupBy} lists={lists} />
    <SelectDetailInvestments lists={lists} groupBy={groupBy} detailSelected={detailSelected} setDetailSelected={setDetailSelected} />
    <InvestmentsTable lists={lists} groupBy={groupBy} detailSelected={detailSelected} />
    {/* <DetailedTable groupBy={groupBy} lists={lists} /> */}
    {/* <Radio />
    <CheckBoxes />
    <Dropdown /> */}
  </>;
}
