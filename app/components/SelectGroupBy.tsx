
import { GroupBy } from "~/types";
import type { Dispatch, SetStateAction} from "react";

type SelectGroupByProps = {
  groupBy: GroupBy | null;
  setGroupBy: Dispatch<SetStateAction<GroupBy | null>>;
};

export default function SelectGroupBy({
  groupBy,
  setGroupBy,
}: SelectGroupByProps) {
  return (
    <fieldset>
      <legend>Group investments by</legend>
      <label>
        <input
          type="radio"
          name="group_by"
          value={GroupBy.Banks}
          checked={groupBy === GroupBy.Banks}
          onChange={() => setGroupBy(GroupBy.Banks)}
        />
        Associated banks
      </label>
      <label>
        <input
          type="radio"
          name="group_by"
          value={GroupBy.Funds}
          checked={groupBy === GroupBy.Funds}
          onChange={() => setGroupBy(GroupBy.Funds)}
        />
        Investment funds
      </label>
    </fieldset>
  );
}