import React from "react";

interface Props {
  groupBy: string | null;
  setGroupBy: (v: string) => void;
  lists: string[];
  setLists: (v: string[]) => void;
  entities: any[];
  selectedEntity: string;
  setSelectedEntity: (v: string) => void;
}

const listOptions = ["OHCHR23","OHCHR25","UNSR_OPT","DBIO24","DBIO25"];

const Filters: React.FC<Props> = ({
  groupBy,
  setGroupBy,
  lists,
  setLists,
  entities,
  selectedEntity,
  setSelectedEntity,
}) => {
  const handleCheckbox = (list: string) => {
    if (lists.includes(list)) {
      setLists(lists.filter((l) => l !== list));
    } else {
      setLists([...lists, list]);
    }
  };

  return (
    <div>
      <h3>Aggregation</h3>

      <label>
        <input
          type="radio"
          value="Associated banking group"
          checked={groupBy === "Associated banking group"}
          onChange={(e) => setGroupBy(e.target.value)}
        />
        Banks
      </label>

      <label>
        <input
          type="radio"
          value="Fund"
          checked={groupBy === "Fund"}
          onChange={(e) => setGroupBy(e.target.value)}
        />
        Funds
      </label>

      <h3>Lists</h3>
      {listOptions.map((list) => (
        <label key={list}>
          <input
            type="checkbox"
            checked={lists.includes(list)}
            onChange={() => handleCheckbox(list)}
          />
          {list}
        </label>
      ))}

      {entities.length > 0 && (
        <>
          <h3>Select {groupBy}</h3>
          <select
            value={selectedEntity}
            onChange={(e) => setSelectedEntity(e.target.value)}
          >
            <option value="">--Select--</option>
            {entities.map((e: any) => (
              <option key={e[groupBy]} value={e[groupBy]}>
                {e[groupBy]}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
};

export default Filters;