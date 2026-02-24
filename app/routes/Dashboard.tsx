import React, { useEffect, useState } from "react";
import Filters from "../components/Filters";
import BubbleChart from "../components/BubbleChart";
import DataTable from "../components/DataTable";
import {
  fetchInvestments,
  fetchEntities,
  fetchDetails,
} from "../services/api";

const Dashboard = () => {
  const [groupBy, setGroupBy] = useState<string | null>(null);
  const [lists, setLists] = useState<string[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [entities, setEntities] = useState<string[]>([]);
  const [selectedEntity, setSelectedEntity] = useState("");
  const [details, setDetails] = useState<any[]>([]);

  useEffect(() => {
    if (!groupBy) return;

    fetchEntities(groupBy).then(setEntities);
    fetchInvestments(groupBy, lists).then(setData);
  }, [groupBy, lists]);

  useEffect(() => {
    if (!selectedEntity || !groupBy) return;

    fetchDetails(groupBy, selectedEntity, lists).then(setDetails);
  }, [selectedEntity]);

  return (
    <div>
        <Filters
            groupBy={groupBy}
            setGroupBy={setGroupBy}
            lists={lists}
            setLists={setLists}
            entities={entities}
            selectedEntity={selectedEntity}
            setSelectedEntity={setSelectedEntity}
        />
        <div>
            {data.length > 0 && <BubbleChart data={data} />}
        </div>
        <div>
            {details.length > 0 && <DataTable data={details} />}
        </div>
    
    </div>
  );
};

export default Dashboard;