
export interface Investment {
  investee_legal_name: string,
  investee_name: string,
  investee_matched_name: string,
  financial_instrument: FinancialInstrument,
  market_value_corrected: number,
  market_value_raw: number,
  fund: string,
  fund_group: string,
  management_company: string,
  investment_manager: string,
  associated_bank: string
}

export interface AggregatedInvestments {
  tot_market_value_corrected: number,
  tot_market_value_raw: number,
  fund: string,
  associated_bank: string
}

export function mapApiToAggregated(data: any): AggregatedInvestments[] {
    return data.map((item: any) => ({
        tot_market_value_corrected: item["market value"],
        tot_market_value_raw: item["raw market value"],
        fund: item["Fund"],
        associated_bank: item["Associated banking group"],
    }));
}


export enum ListInvestee {
  OHCHR23 = "OHCHR23",
  OHCHR25 = "OHCHR25",
  UNSR_OPT = "UNSR_OPT",
  DBIO24 = "DBIO24",
  DBIO25 = "DBIO25"
}

export enum GroupBy {
  Banks,
  Funds
}

export enum FinancialInstrument {
  Equity,
  Bond
}