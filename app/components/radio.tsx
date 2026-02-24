import { useState } from 'react';
import { GroupBy } from '~/types';

export default function Radio() {
    const [groupByBanks, setgroupByBanks] = useState<Boolean>([]);
  return <>
    <label><input type="radio" name="group_by" value="${GroupBy.Banks}"  />Associated banks</label>
    <label><input type="radio" name="group_by" value="${GroupBy.Funds}"  />Investment funds</label>
  </>
}