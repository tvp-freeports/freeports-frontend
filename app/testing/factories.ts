// Complete view objects for tests, overridable field by field.

import type { FundView, HoldingView } from "~/api/types";

export function fund(overrides: Partial<FundView> = {}): FundView {
  return {
    fund_id: 1,
    name: "FUND ONE",
    report: "R1",
    report_date: "2025-12-31",
    format: "FMT-A",
    management_company: "Manager A",
    investment_managers: [],
    fund_group: "G-EQUITY",
    banking_groups: ["Bank X"],
    sfdr: "Art. 8",
    currency: "EUR",
    total_net_assets: 2_000_000,
    total_net_assets_eur: 2_020_000,
    exposure: 30_000,
    exposure_pct: 0.015,
    exposure_eur: 34_900,
    holdings: 3,
    companies: 3,
    by_list: {},
    ...overrides,
  };
}

export function holding(overrides: Partial<HoldingView> = {}): HoldingView {
  return {
    investment_id: 1,
    report: "R1",
    report_page: 11,
    triggering_text: "ALPHA INC",
    investee: "Alpha",
    lists: ["L1"],
    financial_instrument: "EQUITY",
    nominal_quantity: 100,
    market_value: 10_000,
    currency: "EUR",
    pct_net_assets: 0.005,
    market_value_eur: 10_100,
    maturity: null,
    interest_rate: null,
    ...overrides,
  };
}
