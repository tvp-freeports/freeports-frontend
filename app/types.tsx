
export interface Investment {
    report_date: string
    investee_legal_name: string,
    investee_name: string,
    financial_instrument: FinancialInstrument,
    nominal_quantity: number,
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
export function mapApiToInvestments(data: any): Investment[] {
  return data.map((item: any) => ({
    report_date: item["Report date"],
    investee_legal_name: item["Investee legal name"],
    investee_name: item["Investee"],
    financial_instrument: item["Financial instrument"] === "EQUITY"? FinancialInstrument.Equity : FinancialInstrument.Bond,
    nominal_quantity: Number(item["Nominal value/Quantity"]),
    market_value_corrected: Number(item["Market value in EUR as of June 2025"]),
    market_value_raw: Number(item["Market value (before value adjustments)"]),
    fund: item["Fund"],
    fund_group: item["Fund group"],
    management_company: item["Management company"],
    investment_manager: item["Investment manager"],
    associated_bank: item["Associated banking group"]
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
  Equity = "Equity",
  Bond = "Bond"
}