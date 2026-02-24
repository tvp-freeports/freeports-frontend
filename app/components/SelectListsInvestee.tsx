
import { ListInvestee } from "~/types";
import type { Dispatch, SetStateAction } from "react";

type SelectListInvesteeProps = {
  lists: ListInvestee[];
  setLists: Dispatch<SetStateAction<ListInvestee[]>>;
};

export default function SelectListsInvestee({
  lists,
  setLists,
}: SelectListInvesteeProps) {
  const handleChange = (value: ListInvestee, checked: boolean) => {
    setLists((prev) =>
      checked ? [...prev, value] : prev.filter((item) => item !== value)
    );
  };

  return (
    <fieldset>
      <legend>Select investments in lists:</legend>
      {Object.values(ListInvestee).map((value) => (
        <label key={value}>
          <input
            type="checkbox"
            name="lists"
            value={value}
            checked={lists.includes(value)}
            onChange={(e) => handleChange(value, e.target.checked)}
          />
          {value}
        </label>
      ))}
    </fieldset>
  );
}