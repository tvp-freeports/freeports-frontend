import { useState } from 'react';

export default function Radio() {
    const [groupByBanks, setgroupByBanks] = useState<Boolean>([]);
  return <>
    <input id="by_bank" type="radio" name="aggregate_by"/><label htmlFor="by_bank">Investment banks</label>
    <input id="by_fund"type="radio" name="aggregate_by"/><label htmlFor="by_fund">Investment funds</label>
  </>
}