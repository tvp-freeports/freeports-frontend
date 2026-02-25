
import { GroupBy, ListInvestee } from "~/types";
import type { Dispatch, SetStateAction } from "react";
import { useState, useEffect } from "react";
import { API_ENDPOINT } from "~/services/api"

type Props = {
  lists: ListInvestee[];
  groupBy: GroupBy;
  detailSelected: string | null;
  setDetailSelected: Dispatch<SetStateAction<string | null>>;
};

export default function SelectDetailInvestments({
  lists,
  groupBy,
  detailSelected,
  setDetailSelected
}: Props) {
    const [detailSelection, setDetailSelection] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        if (groupBy === null || lists.length === 0) return; // nothing to fetch
        const params = new URLSearchParams();
        const field_name = groupBy === GroupBy.Funds ? "Fund" : "Associated banking group";
        params.append("field", field_name);
        lists.forEach((list) => {
            params.append(list, "1");
        });

        fetch(`${API_ENDPOINT}/investments?${params.toString()}`)
        .then((res) => res.json())
        .then((json) => {
            setDetailSelection(json.map((e: any) => e[field_name]));
            setLoading(false);
        })
        .catch((err) => {
            console.error(err);
            setLoading(false);
        });
    }, [groupBy,lists]);
    if (loading) return <p>Loading...</p>;
    if (detailSelection.length === 0) return;
    const select_name = (groupBy === GroupBy.Funds)? "investment fund" : "associated bank group";
    return (
        <fieldset>
        <legend>Select the {select_name}:</legend>
        <select value={detailSelected === null? "": detailSelected} onChange={(e) => setDetailSelected(e.target.value)}>
            {detailSelection.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        </fieldset>
    );
}