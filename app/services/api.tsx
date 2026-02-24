
export const API_ENDPOINT: string = "http://127.0.0.1:3000"

export const fetchInvestments = async (
  groupBy: string | null,
  lists: string[]
) => {
  if (!groupBy) return [];

  const params = new URLSearchParams();
//   params.append("group_by", groupBy);
    params.append("group_by","Associated banking group");
    params.append("group_by","Fund");

  lists.forEach((l) => params.append(l, "1"));

  const res = await fetch(
    `${API_ENDPOINT}/investments?${params.toString()}`
  );
  return res.json();
};

export const fetchEntities = async (type: string) => {
    const api_type = type=="Associated banking group"?"banks":"funds";
    const res = await fetch(`${API_ENDPOINT}/${api_type}`);
    return res.json();
};

export const fetchDetails = async (
  type: string,
  name: string,
  lists: string[]
) => {
    const params = new URLSearchParams();
    params.append(type === "banks" ? "Associated banking group" : "Fund", name);
    lists.forEach((l) => params.append(l, "1"));
    if (type === "banks") {
        params.append("field","Fund");
        params.append("field","Fund group");
    } else {
        params.append("field","Associated banking group");
    }
    params.append("field","Market value in EUR as of June 2025");
    params.append("field","Market value (before value adjustments)");
    params.append("field","Investee")
    const res = await fetch(
        `${API_ENDPOINT}/investments?${params.toString()}`
    );
    return res.json();
};


function mapApiToAggregated(data: any): AggregatedInvestments[] {
  return data.map((item: any) => ({
    tot_market_value_corrected: item["Total market value corrected"],
    tot_market_value_raw: item["Total market value raw"],
    fund: item["Fund"],
    associated_bank: item["Associated bank"],
  }));
}